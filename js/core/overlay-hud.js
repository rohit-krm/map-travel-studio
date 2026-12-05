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

  function drawTranslucentCompass(c, w, h) {
    c.save();
    c.font = '700 11px "Noto Sans Devanagari", "Inter", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';

    const labels = [
      { text: '▲ उत्तर (N)', x: w / 2, y: 15 },
      { text: '▼ दक्षिण (S)', x: w / 2, y: h - 15 },
      { text: 'पूर्व (E) ▶', x: w - 34, y: h / 2 },
      { text: '◀ पश्चिम (W)', x: 38, y: h / 2 }
    ];

    labels.forEach((item) => {
      c.shadowColor = 'rgba(0, 0, 0, 0.78)';
      c.shadowBlur = 4;
      c.fillStyle = 'rgba(248, 250, 252, 0.42)';
      c.fillText(item.text, item.x, item.y);
    });

    c.restore();
  }

  function drawJourneyClockPill(c, w, formattedTime, nightFactor) {
    if (!formattedTime) return;
    const isNight = nightFactor >= 0.45;
    const icon = isNight ? '🌙' : nightFactor > 0.12 ? '🌅' : '☀️';
    const label = `${icon} ${formattedTime}`;

    c.save();
    c.font = '700 11.5px "Inter", sans-serif';
    const textW = c.measureText(label).width;
    const boxW = textW + 20;
    const boxH = 26;
    const x = 12;
    const y = 30;

    c.fillStyle = 'rgba(9, 13, 22, 0.76)';
    roundRect(c, x, y, boxW, boxH, 9);
    c.fill();

    c.strokeStyle = isNight ? 'rgba(253, 224, 71, 0.35)' : 'rgba(0, 229, 255, 0.32)';
    c.lineWidth = 1.2;
    c.stroke();

    c.fillStyle = '#f8fafc';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, x + boxW / 2, y + boxH / 2 + 0.5);
    c.restore();
  }

  function formatWatermarkStamp(mode) {
    if (!mode || mode === 'off') return '';
    const now = new Date();
    const day = String(now.getDate()).padStart(2, '0');
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const dateStr = `${day} ${monthNames[now.getMonth()]} ${now.getFullYear()}`;
    if (mode === 'date') return dateStr;

    const timeStr = now.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `${dateStr} • ${timeStr}`;
  }

  function drawBottomLeftWatermark(c, w, h, state) {
    if (!state) return;
    const wmMode = state.watermarkMode || 'off';
    const customTxt = (state.watermarkText || '').trim();
    if (wmMode === 'off' && !customTxt) return;

    const stamp = formatWatermarkStamp(wmMode);
    const parts = [customTxt, stamp].filter(Boolean);
    if (!parts.length) return;

    const fullText = parts.join('  |  ');

    c.save();
    c.font = '600 10.5px "Noto Sans Devanagari", "Inter", sans-serif';
    const textW = c.measureText(fullText).width;
    const padX = 8;
    const boxW = Math.min(w - 24, textW + padX * 2);
    const boxH = 21;
    const x = 10;
    const y = h - boxH - 10;

    c.fillStyle = 'rgba(9, 13, 22, 0.58)';
    roundRect(c, x, y, boxW, boxH, 6);
    c.fill();

    c.strokeStyle = 'rgba(255, 255, 255, 0.16)';
    c.lineWidth = 1;
    c.stroke();

    c.fillStyle = 'rgba(248, 250, 252, 0.85)';
    c.textAlign = 'left';
    c.textBaseline = 'middle';
    c.fillText(fullText, x + padX, y + boxH / 2 + 0.5, boxW - padX * 2);
    c.restore();
  }

  function drawTeardropPhotoPin(c, tipX, tipY, pinColor, photoImg) {
    const r = 21;
    const centerY = tipY - 34;

    c.save();
    c.shadowColor = 'rgba(0, 0, 0, 0.55)';
    c.shadowBlur = 10;
    c.shadowOffsetY = 3;

    c.beginPath();
    c.arc(tipX, centerY, r, Math.PI * 0.82, Math.PI * 0.18, false);
    c.quadraticCurveTo(tipX + 7, tipY - 12, tipX, tipY);
    c.quadraticCurveTo(
      tipX - 7,
      tipY - 12,
      tipX - r * Math.cos(Math.PI * 0.18),
      centerY + r * Math.sin(Math.PI * 0.18)
    );
    c.closePath();
    c.fillStyle = pinColor;
    c.fill();

    c.shadowBlur = 0;
    c.lineWidth = 2.2;
    c.strokeStyle = '#ffffff';
    c.stroke();

    const innerR = r - 3.5;
    c.save();
    c.beginPath();
    c.arc(tipX, centerY, innerR, 0, Math.PI * 2);
    c.clip();

    const iw = photoImg.naturalWidth || photoImg.width;
    const ih = photoImg.naturalHeight || photoImg.height;
    const scale = Math.max((innerR * 2) / iw, (innerR * 2) / ih);
    const drawW = iw * scale;
    const drawH = ih * scale;
    c.drawImage(photoImg, tipX - drawW / 2, centerY - drawH / 2, drawW, drawH);
    c.restore();

    c.restore();
  }

  function drawEndpointBadge(c, x, y, label, pinColor, isStart, canvasW, canvasH, photoImg) {
    if (!label) return;
    if (y < -60 || y > canvasH + 60 || x < -100 || x > canvasW + 100) return;

    c.save();

    c.beginPath();
    c.arc(x, y, 6.5, 0, Math.PI * 2);
    c.fillStyle = pinColor;
    c.fill();
    c.lineWidth = 2.2;
    c.strokeStyle = '#ffffff';
    c.stroke();

    let badgeOffsetAbove = 12;
    if (!isStart && photoImg) {
      drawTeardropPhotoPin(c, x, y - 4, pinColor, photoImg);
      badgeOffsetAbove = 64;
    }

    c.font = '800 15px "Noto Sans Devanagari", "Inter", sans-serif';
    const textW = c.measureText(label).width;
    const boxW = Math.min(canvasW - 24, textW + 24);
    const boxH = 30;
    const margin = 12;

    const boxX = Math.max(margin, Math.min(canvasW - boxW - margin, x - boxW / 2));
    const boxY = isStart ? y + 12 : y - boxH - badgeOffsetAbove;

    c.fillStyle = 'rgba(9, 13, 22, 0.88)';
    roundRect(c, boxX, boxY, boxW, boxH, 9);
    c.fill();

    c.lineWidth = 1.5;
    c.strokeStyle = pinColor;
    c.stroke();

    c.fillStyle = '#ffffff';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(label, boxX + boxW / 2, boxY + boxH / 2 + 1, boxW - 12);
    c.restore();
  }

  function drawStopMarker(c, x, y, name, side, passed, isPopped, canvasW, canvasH, isTrain) {
    c.save();

    const flagX = x + side * 8;
    const flagY = y - 15;

    c.strokeStyle = '#f8fafc';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(flagX, y + 3);
    c.lineTo(flagX, flagY);
    c.stroke();

    c.fillStyle = passed || isPopped ? '#22c55e' : isTrain ? '#38bdf8' : '#f59e0b';
    c.beginPath();
    c.moveTo(flagX, flagY);
    c.lineTo(flagX + side * 11, flagY + 4);
    c.lineTo(flagX, flagY + 8);
    c.closePath();
    c.fill();

    const fontSize = isPopped ? 13.5 : 12.5;
    c.font = `800 ${fontSize}px "Noto Sans Devanagari", "Inter", sans-serif`;
    const checkPrefix = passed || isPopped ? '✓ ' : '';
    const displayText = `${checkPrefix}${name}`;
    const textW = c.measureText(displayText).width;
    const boxW = Math.min(canvasW - 24, textW + 18);
    const boxH = isPopped ? 26 : 23;
    const margin = 12;

    const anchorX = flagX + side * (boxW * 0.32);
    const boxX = Math.max(margin, Math.min(canvasW - boxW - margin, anchorX - boxW / 2));
    const boxY = flagY - boxH - 4;

    if (boxY < -35 || boxY > canvasH + 35) {
      c.restore();
      return;
    }

    if (isPopped) {
      c.shadowColor = 'rgba(34, 197, 94, 0.85)';
      c.shadowBlur = 12;
    }

    c.fillStyle = isPopped
      ? 'rgba(5, 150, 105, 0.96)'
      : passed
      ? 'rgba(6, 78, 59, 0.92)'
      : 'rgba(15, 23, 42, 0.88)';
    roundRect(c, boxX, boxY, boxW, boxH, 7);
    c.fill();

    c.shadowBlur = 0;
    c.lineWidth = isPopped ? 1.8 : 1.2;
    c.strokeStyle = isPopped ? '#ffffff' : passed ? '#22c55e' : 'rgba(255,255,255,0.3)';
    c.stroke();

    c.fillStyle = isPopped ? '#ffffff' : passed ? '#86efac' : '#f8fafc';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(displayText, boxX + boxW / 2, boxY + boxH / 2 + 1, boxW - 10);

    c.restore();
  }

  // Used by exporter.js to burn the exact top-right telemetry pill into exported MP4 frames
  function drawTelemetryHudOnExport(c, canvasW, telemetry) {
    const { speedKmh = 0, coveredKm = 0, totalKm = 0, travelFrac = 0 } = telemetry || {};
    const pct = Math.max(0, Math.min(1, travelFrac));

    const scale = Math.max(1, canvasW / 380);
    const boxW = 180 * scale;
    const boxH = 44 * scale;
    const margin = 12 * scale;
    const x = canvasW - boxW - margin;
    const y = margin + 12 * scale;

    c.save();
    c.fillStyle = 'rgba(9, 13, 22, 0.78)';
    roundRect(c, x, y, boxW, boxH, 12 * scale);
    c.fill();

    c.strokeStyle = 'rgba(255, 255, 255, 0.18)';
    c.lineWidth = 1.2 * scale;
    c.stroke();

    const speedStr = String(Math.round(speedKmh));
    c.fillStyle = '#00e5ff';
    c.font = `800 ${18 * scale}px Inter, sans-serif`;
    c.textAlign = 'left';
    c.textBaseline = 'alphabetic';
    const speedX = x + 12 * scale;
    const rowY = y + 23 * scale;
    c.fillText(speedStr, speedX, rowY);

    const numW = c.measureText(speedStr).width;
    c.fillStyle = '#94a3b8';
    c.font = `700 ${9.5 * scale}px Inter, sans-serif`;
    c.fillText(' KM/H', speedX + numW, rowY);

    c.fillStyle = '#22c55e';
    c.font = `800 ${12 * scale}px Inter, sans-serif`;
    c.textAlign = 'right';
    c.fillText(`${Math.round(coveredKm)} / ${Math.round(totalKm)} km`, x + boxW - 12 * scale, rowY);

    const trackX = x + 12 * scale;
    const trackY = y + 32 * scale;
    const trackW = boxW - 24 * scale;
    const trackH = 4.5 * scale;

    c.fillStyle = 'rgba(255, 255, 255, 0.16)';
    roundRect(c, trackX, trackY, trackW, trackH, trackH / 2);
    c.fill();

    const fillW = trackW * pct;
    if (fillW > 0) {
      const grad = c.createLinearGradient(trackX, 0, trackX + trackW, 0);
      grad.addColorStop(0, '#00e5ff');
      grad.addColorStop(1, '#22c55e');
      c.fillStyle = grad;
      roundRect(c, trackX, trackY, fillW, trackH, trackH / 2);
      c.fill();
    }

    const dotX = trackX + fillW;
    const dotY = trackY + trackH / 2;
    c.beginPath();
    c.arc(dotX, dotY, 4.2 * scale, 0, Math.PI * 2);
    c.fillStyle = '#ffffff';
    c.fill();
    c.lineWidth = 1.8 * scale;
    c.strokeStyle = '#22c55e';
    c.stroke();

    c.restore();
  }

  function renderOverlay(ctx, map, params) {
    const {
      w,
      h,
      state,
      lighting,
      computedStops,
      travelFrac,
      camZoom,
      highlightedStopIdx,
      destinationPhotoImg,
      vehicleLngLat,
      screenAngleRad,
      steerAngle,
      wheelPhase,
      isMoving,
      isBraking,
      camPitch,
      activeEngine
    } = params;

    ctx.clearRect(0, 0, w, h);

    const nightFactor = lighting ? lighting.nightFactor : 0;
    const goldenFactor = lighting ? lighting.goldenFactor : 0;

    // Smooth dusk golden warm wash
    if (goldenFactor > 0.02) {
      ctx.fillStyle = `rgba(245, 158, 11, ${(goldenFactor * 0.14).toFixed(3)})`;
      ctx.fillRect(0, 0, w, h);
    }

    // Smooth blue-hour / night atmospheric vignette
    if (nightFactor > 0.02) {
      const vig = ctx.createRadialGradient(w / 2, h / 2, w * 0.24, w / 2, h / 2, Math.max(w, h) * 0.78);
      vig.addColorStop(0, `rgba(2, 6, 23, ${(nightFactor * 0.12).toFixed(3)})`);
      vig.addColorStop(1, `rgba(2, 6, 23, ${(nightFactor * 0.48).toFixed(3)})`);
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);
    }

    drawTranslucentCompass(ctx, w, h);

    if (state.showLiveClock !== false && lighting && lighting.formattedTime) {
      drawJourneyClockPill(ctx, w, lighting.formattedTime, nightFactor);
    }

    // Intermediate Stops (Road & Train)
    if (state.studioType !== 'flight' && camZoom >= 9.5 && Array.isArray(computedStops)) {
      const isTrain = state.studioType === 'train';
      computedStops.forEach((stop, idx) => {
        const screenPt = map.project(stop.coord);
        if (screenPt.x < -90 || screenPt.x > w + 90 || screenPt.y < -90 || screenPt.y > h + 90) return;

        const passed = travelFrac >= stop.fraction - 0.005;
        const isPopped = idx === highlightedStopIdx;
        drawStopMarker(ctx, screenPt.x, screenPt.y, stop.name, stop.side, passed, isPopped, w, h, isTrain);
      });
    }

    // Start & Destination Pins
    const startPt = map.project(state.routeCoords[0]);
    const endPt = map.project(state.routeCoords[state.routeCoords.length - 1]);

    drawEndpointBadge(ctx, startPt.x, startPt.y, state.start.displayLabel, '#22c55e', true, w, h, null);
    drawEndpointBadge(
      ctx,
      endPt.x,
      endPt.y,
      state.end.displayLabel,
      '#ef4444',
      false,
      w,
      h,
      destinationPhotoImg
    );

    // Delegate Vehicle / Train / Plane Sprite Drawing to Active Studio Engine
    const vPt = map.project(vehicleLngLat);
    const drawX = Number.isFinite(vPt.x) ? vPt.x : w / 2;
    const drawY = Number.isFinite(vPt.y) ? vPt.y : h / 2;

    if (activeEngine && typeof activeEngine.drawVehicle === 'function') {
      ctx.save();
      ctx.translate(drawX, drawY);
      ctx.rotate(screenAngleRad);

      activeEngine.drawVehicle(ctx, {
        state,
        phase: wheelPhase,
        isMoving,
        isBraking,
        nightFactor,
        isNight: nightFactor >= 0.45,
        steerAngle,
        pitch: camPitch,
        headingRad: screenAngleRad,
        travelFrac,
        altitude: Math.sin(travelFrac * Math.PI)
      });

      ctx.restore();
    }

    drawBottomLeftWatermark(ctx, w, h, state);
  }

  window.OverlayHUD = {
    renderOverlay,
    drawTelemetryHudOnExport
  };
})();
