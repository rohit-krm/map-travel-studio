(function () {
  function parseTimeToMinutes(hhmmStr, fallbackMin) {
    if (!hhmmStr || typeof hhmmStr !== 'string') return fallbackMin;
    const parts = hhmmStr.split(':');
    if (parts.length < 2) return fallbackMin;
    const h = parseInt(parts[0], 10);
    const m = parseInt(parts[1], 10);
    if (!Number.isFinite(h) || !Number.isFinite(m)) return fallbackMin;
    return ((h % 24) + 24) % 24 * 60 + Math.max(0, Math.min(59, m));
  }

  function formatMinutes12h(totalMinutes) {
    const wrapped = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
    const h24 = Math.floor(wrapped / 60);
    const mins = wrapped % 60;
    const period = h24 >= 12 ? 'PM' : 'AM';
    const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
    return `${String(h12).padStart(2, '0')}:${String(mins).padStart(2, '0')} ${period}`;
  }

  function smoothstep(edge0, edge1, x) {
    const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
    return t * t * (3 - 2 * t);
  }

  // Computes nightFactor (0.0 = full daylight, 1.0 = full night) and goldenHourFactor (0.0 - 1.0)
  function computeClockNightFactor(minutesOfDay) {
    const m = ((minutesOfDay % 1440) + 1440) % 1440;

    // Dawn transition: 05:15 AM (315) -> 06:15 AM (375)
    const dawnStart = 5 * 60 + 15;
    const dawnEnd = 6 * 60 + 15;

    // Dusk transition: 05:45 PM (1065) -> 06:30 PM (1110)
    const duskStart = 17 * 60 + 45;
    const duskEnd = 18 * 60 + 30;

    if (m < dawnStart || m >= duskEnd) {
      return { nightFactor: 1.0, goldenFactor: 0.0 };
    }
    if (m >= dawnEnd && m < duskStart) {
      return { nightFactor: 0.0, goldenFactor: 0.0 };
    }
    if (m >= dawnStart && m < dawnEnd) {
      const nf = 1.0 - smoothstep(dawnStart, dawnEnd, m);
      const gf = Math.sin(nf * Math.PI);
      return { nightFactor: nf, goldenFactor: gf };
    }
    // Dusk window
    const nf = smoothstep(duskStart, duskEnd, m);
    const gf = Math.sin(nf * Math.PI);
    return { nightFactor: nf, goldenFactor: gf };
  }

  // Evaluates proportional journey clock & sky lighting state for any travelFrac (0..1)
  function evaluate(state, travelFrac) {
    const startMin = parseTimeToMinutes(state.journeyStartTime, 5 * 60 + 30);
    let endMin = parseTimeToMinutes(state.journeyEndTime, 7 * 60 + 45);

    // Handle overnight journeys (e.g., 10:30 PM -> 02:15 AM)
    if (endMin < startMin) {
      endMin += 1440;
    }

    const clampedFrac = Math.max(0, Math.min(1, travelFrac));
    const currentMin = startMin + (endMin - startMin) * clampedFrac;
    const formattedTime = formatMinutes12h(currentMin);

    const mode = state.themeMode || 'auto';
    if (mode === 'day') {
      return {
        formattedTime,
        currentMinutes: currentMin % 1440,
        nightFactor: 0.0,
        goldenFactor: 0.0,
        isNightVisual: false
      };
    }

    if (mode === 'night') {
      return {
        formattedTime,
        currentMinutes: currentMin % 1440,
        nightFactor: 1.0,
        goldenFactor: 0.0,
        isNightVisual: true
      };
    }

    const { nightFactor, goldenFactor } = computeClockNightFactor(currentMin);
    return {
      formattedTime,
      currentMinutes: currentMin % 1440,
      nightFactor,
      goldenFactor,
      isNightVisual: nightFactor >= 0.45
    };
  }

  window.LightingClock = {
    evaluate,
    formatMinutes12h
  };
})();
