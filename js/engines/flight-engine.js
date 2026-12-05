(function () {
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function setupLayers(map, state, nightFactor) {
    const nf = nightFactor || 0;

    // 1. Planned Great-Circle Flight Corridor (Dashed Sky Track)
    map.addLayer({
      id: 'flight-corridor-dashed',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#38bdf8',
        'line-width': 2.6,
        'line-dasharray': [3, 3],
        'line-opacity': lerp(0.55, 0.72, nf)
      }
    });

    // 2. Active Contrail / Luminous Flight Arc Glow
    map.addLayer({
      id: 'covered-route-glow',
      type: 'line',
      source: 'active-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': state.pathColor || '#00e5ff',
        'line-width': lerp(10, 14, nf),
        'line-opacity': lerp(0.42, 0.65, nf),
        'line-blur': 4
      }
    });

    // 3. Crisp Core Flight Arc
    map.addLayer({
      id: 'covered-route-main',
      type: 'line',
      source: 'active-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#e0f2fe',
        'line-width': 3.8,
        'line-opacity': 0.98
      }
    });
  }

  function updateLighting(map, state, nightFactor) {
    const nf = Math.max(0, Math.min(1, nightFactor));
    if (map.getLayer('flight-corridor-dashed')) {
      map.setPaintProperty('flight-corridor-dashed', 'line-opacity', lerp(0.55, 0.72, nf));
    }
    if (map.getLayer('covered-route-glow')) {
      map.setPaintProperty('covered-route-glow', 'line-width', lerp(10, 14, nf));
      map.setPaintProperty('covered-route-glow', 'line-opacity', lerp(0.42, 0.65, nf));
    }
  }

  function updateStyle(map, state) {
    if (map.getLayer('covered-route-glow')) {
      map.setPaintProperty('covered-route-glow', 'line-color', state.pathColor || '#00e5ff');
    }
  }

  // Commercial Jetliner with Altitude Parabolic Scaling + Dynamic Ground Shadow
  function drawVehicle(c, opts) {
    const { altitude = 0.5, steerAngle = 0, phase = 0, nightFactor = 0 } = opts;
    const scale = 1 + altitude * 0.48;
    const shadowOffsetX = 18 + altitude * 54;
    const shadowOffsetY = 18 + altitude * 54;
    const shadowAlpha = Math.max(0.12, 0.36 - altitude * 0.2) * (1 - nightFactor * 0.45);

    // 1. Dynamic Ground Shadow Projected onto Earth Surface
    c.save();
    c.translate(shadowOffsetX, shadowOffsetY);
    c.scale(0.84, 0.84);
    c.fillStyle = `rgba(0, 0, 0, ${shadowAlpha.toFixed(3)})`;
    c.beginPath();
    c.moveTo(0, -24);
    c.lineTo(28, 7);
    c.lineTo(28, 11);
    c.lineTo(0, 3);
    c.lineTo(-28, 11);
    c.lineTo(-28, 7);
    c.closePath();
    c.fill();
    c.restore();

    // 2. Elevated Aircraft Body
    c.save();
    c.scale(scale, scale);
    c.rotate(steerAngle * 0.35);

    // Dual Jet Engine Exhaust Contrails
    const trailGrad = c.createLinearGradient(0, 6, 0, 44);
    trailGrad.addColorStop(0, 'rgba(224, 242, 254, 0.65)');
    trailGrad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    c.fillStyle = trailGrad;
    c.fillRect(-13.5, 6, 3, 36);
    c.fillRect(10.5, 6, 3, 36);

    // Swept Main Wings
    c.fillStyle = '#e2e8f0';
    c.beginPath();
    c.moveTo(0, -11);
    c.lineTo(31, 7);
    c.lineTo(31, 11);
    c.lineTo(0, 3);
    c.lineTo(-31, 11);
    c.lineTo(-31, 7);
    c.closePath();
    c.fill();
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 1;
    c.stroke();

    // Under-wing Twin Jet Turbines
    c.fillStyle = '#334155';
    roundRect(c, -14.5, -2, 4.4, 8.5, 1.6);
    c.fill();
    roundRect(c, 10.1, -2, 4.4, 8.5, 1.6);
    c.fill();

    // Horizontal Tail Stabilizers
    c.fillStyle = '#cbd5e1';
    c.beginPath();
    c.moveTo(0, 15);
    c.lineTo(11.5, 24);
    c.lineTo(0, 21);
    c.lineTo(-11.5, 24);
    c.closePath();
    c.fill();

    // Fuselage Body
    c.fillStyle = '#ffffff';
    roundRect(c, -4.2, -26, 8.4, 51, 4.2);
    c.fill();
    c.strokeStyle = '#64748b';
    c.lineWidth = 1;
    c.stroke();

    // Cockpit Windshield
    c.fillStyle = '#0284c7';
    roundRect(c, -2.5, -22, 5, 4.6, 1.8);
    c.fill();

    // Wingtip Navigation Strobe Lights (Red Port / Green Starboard)
    const strobePulse = 0.65 + 0.35 * Math.sin(phase * 10);
    c.save();
    c.shadowColor = '#ef4444';
    c.shadowBlur = nightFactor > 0.3 ? 10 : 0;
    c.fillStyle = `rgba(239, 68, 68, ${strobePulse})`;
    c.beginPath();
    c.arc(-30.5, 8.8, 1.7, 0, Math.PI * 2);
    c.fill();

    c.shadowColor = '#22c55e';
    c.fillStyle = `rgba(34, 197, 94, ${strobePulse})`;
    c.beginPath();
    c.arc(30.5, 8.8, 1.7, 0, Math.PI * 2);
    c.fill();
    c.restore();

    c.restore();
  }

  window.FlightEngine = {
    setupLayers,
    updateLighting,
    updateStyle,
    drawVehicle
  };
})();
