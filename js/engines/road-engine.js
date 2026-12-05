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

  function lerpHexColor(hexA, hexB, t) {
    const cA = parseInt(hexA.slice(1), 16);
    const cB = parseInt(hexB.slice(1), 16);
    const r = Math.round(lerp((cA >> 16) & 255, (cB >> 16) & 255, t));
    const g = Math.round(lerp((cA >> 8) & 255, (cB >> 8) & 255, t));
    const b = Math.round(lerp(cA & 255, cB & 255, t));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  function translateWorldVertical(c, headingRad, zPixels) {
    if (!zPixels) return;
    c.translate(-zPixels * Math.sin(headingRad), -zPixels * Math.cos(headingRad));
  }

  function drawBrakeGlow(c, leftX, rightX, rearY, width, isBraking) {
    if (!isBraking) return;
    c.save();
    c.shadowColor = '#ff1e1e';
    c.shadowBlur = 16;
    c.fillStyle = '#ff2a2a';
    c.fillRect(leftX, rearY, width, 3.4);
    c.fillRect(rightX, rearY, width, 3.4);

    const rearGlow = c.createRadialGradient(0, rearY + 6, 1, 0, rearY + 6, 22);
    rearGlow.addColorStop(0, 'rgba(239, 68, 68, 0.78)');
    rearGlow.addColorStop(1, 'rgba(239, 68, 68, 0)');
    c.fillStyle = rearGlow;
    c.beginPath();
    c.arc(0, rearY + 6, 22, 0, Math.PI * 2);
    c.fill();
    c.restore();
  }

  function setupLayers(map, state, nightFactor) {
    const nf = nightFactor || 0;

    map.addLayer({
      id: 'night-streetlights-glow',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'butt' },
      paint: {
        'line-color': '#fbbf24',
        'line-width': 18,
        'line-dasharray': [0.25, 2.8],
        'line-blur': 4,
        'line-opacity': nf * 0.75
      }
    });

    map.addLayer({
      id: 'night-streetlights-bulbs',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#fef08a',
        'line-width': 14,
        'line-dasharray': [0.08, 2.97],
        'line-opacity': nf * 0.94
      }
    });

    map.addLayer({
      id: 'road-shoulder-layer',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': lerpHexColor('#e2e8f0', '#64748b', nf),
        'line-width': 13,
        'line-opacity': 0.85
      }
    });

    map.addLayer({
      id: 'road-tarmac-layer',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': lerpHexColor(state.borderColor || '#1e293b', '#090d16', nf),
        'line-width': 10,
        'line-opacity': 0.96
      }
    });

    map.addLayer({
      id: 'road-center-dashes',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'butt' },
      paint: {
        'line-color': lerpHexColor('#f8fafc', '#fde047', nf),
        'line-width': 1.6,
        'line-dasharray': [2.5, 2.5],
        'line-opacity': 0.8
      }
    });

    map.addLayer({
      id: 'covered-route-glow',
      type: 'line',
      source: 'active-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': state.pathColor || '#22c55e',
        'line-width': lerp(12, 16, nf),
        'line-opacity': lerp(0.35, 0.58, nf),
        'line-blur': 4
      }
    });

    map.addLayer({
      id: 'covered-route-main',
      type: 'line',
      source: 'active-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': state.pathColor || '#22c55e',
        'line-width': 7.5,
        'line-opacity': 0.98
      }
    });
  }

  function updateLighting(map, state, nightFactor) {
    const nf = Math.max(0, Math.min(1, nightFactor));
    if (map.getLayer('night-streetlights-glow')) {
      map.setPaintProperty('night-streetlights-glow', 'line-opacity', nf * 0.75);
    }
    if (map.getLayer('night-streetlights-bulbs')) {
      map.setPaintProperty('night-streetlights-bulbs', 'line-opacity', nf * 0.94);
    }
    if (map.getLayer('road-shoulder-layer')) {
      map.setPaintProperty('road-shoulder-layer', 'line-color', lerpHexColor('#e2e8f0', '#64748b', nf));
    }
    if (map.getLayer('road-tarmac-layer')) {
      map.setPaintProperty(
        'road-tarmac-layer',
        'line-color',
        lerpHexColor(state.borderColor || '#1e293b', '#090d16', nf)
      );
    }
    if (map.getLayer('road-center-dashes')) {
      map.setPaintProperty('road-center-dashes', 'line-color', lerpHexColor('#f8fafc', '#fde047', nf));
    }
    if (map.getLayer('covered-route-glow')) {
      map.setPaintProperty('covered-route-glow', 'line-width', lerp(12, 16, nf));
      map.setPaintProperty('covered-route-glow', 'line-opacity', lerp(0.35, 0.58, nf));
    }
  }

  function updateStyle(map, state) {
    if (map.getLayer('covered-route-main')) {
      map.setPaintProperty('covered-route-main', 'line-color', state.pathColor || '#22c55e');
    }
    if (map.getLayer('covered-route-glow')) {
      map.setPaintProperty('covered-route-glow', 'line-color', state.pathColor || '#22c55e');
    }
  }

  // 1. Sedan / Car Sprite
  function drawSedan(c, opts) {
    const { phase, isMoving, isBraking, nightFactor = 0, steerAngle = 0, pitch = 45, headingRad = 0 } = opts;
    const tiltFactor = Math.max(0, Math.min(1, pitch / 65));
    const bodyHeightZ = tiltFactor * 6.5;
    const roofHeightZ = tiltFactor * 4.5;
    const vibX = isMoving ? Math.sin(phase * 14) * 0.2 : 0;
    const bodyShiftX = steerAngle * 3.8;

    c.save();
    c.translate(vibX, 0);

    const beamLen = lerp(-56, -98, nightFactor);
    const beamSpread = lerp(17, 29, nightFactor);
    const beamAlpha = lerp(0.42, 0.88, nightFactor);
    const beamGrad = c.createLinearGradient(0, -21, 0, beamLen);
    beamGrad.addColorStop(0, `rgba(254, 249, 195, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    c.fillStyle = beamGrad;
    c.beginPath();
    c.moveTo(-8 + steerAngle * 4, -21);
    c.lineTo(-beamSpread + steerAngle * 18, beamLen);
    c.lineTo(beamSpread + steerAngle * 18, beamLen);
    c.lineTo(8 + steerAngle * 4, -21);
    c.closePath();
    c.fill();

    c.save();
    translateWorldVertical(c, headingRad, -tiltFactor * 2.2);
    c.fillStyle = 'rgba(0, 0, 0, 0.5)';
    roundRect(c, -11.5, -21, 23, 43, 7);
    c.fill();
    c.restore();

    const treadY = (phase * 14) % 6;
    [
      { x: -11, y: -11, front: true },
      { x: 11, y: -11, front: true },
      { x: -11, y: 11, front: false },
      { x: 11, y: 11, front: false }
    ].forEach((w) => {
      c.save();
      c.translate(w.x, w.y);
      if (w.front) c.rotate(steerAngle * 0.65);
      c.fillStyle = '#090d16';
      roundRect(c, -2.3, -4.8, 4.6, 9.6, 1.8);
      c.fill();
      c.fillStyle = '#64748b';
      c.fillRect(-1.5, -3.5 + treadY, 3, 1.5);
      c.restore();
    });

    if (bodyHeightZ > 0.4) {
      c.save();
      translateWorldVertical(c, headingRad, bodyHeightZ * 0.35);
      c.fillStyle = '#64748b';
      roundRect(c, -10.5 + bodyShiftX * 0.5, -21, 21, 42, 6.5);
      c.fill();
      c.restore();
    }

    c.save();
    translateWorldVertical(c, headingRad, bodyHeightZ);
    c.translate(bodyShiftX, 0);

    c.fillStyle = '#e2e8f0';
    roundRect(c, -13.2, -9, 3.6, 2.6, 1);
    c.fill();
    roundRect(c, 9.6, -9, 3.6, 2.6, 1);
    c.fill();

    const bodyGrad = c.createLinearGradient(-10, -21, 10, 21);
    bodyGrad.addColorStop(0, '#ffffff');
    bodyGrad.addColorStop(0.55, '#f1f5f9');
    bodyGrad.addColorStop(1, '#cbd5e1');
    c.fillStyle = bodyGrad;
    roundRect(c, -10.5, -21, 21, 42, 6.5);
    c.fill();
    c.lineWidth = 1.2;
    c.strokeStyle = '#475569';
    c.stroke();

    c.fillStyle = '#fef08a';
    c.fillRect(-8.5, -20.8, 4.5, 2.2);
    c.fillRect(4, -20.8, 4.5, 2.2);

    drawBrakeGlow(c, -9, 4, 18.4, 5, isBraking);

    c.save();
    translateWorldVertical(c, headingRad, roofHeightZ);

    c.fillStyle = '#0f172a';
    c.beginPath();
    c.moveTo(-8.2, -11.5);
    c.lineTo(8.2, -11.5);
    c.lineTo(7, -4);
    c.lineTo(-7, -4);
    c.closePath();
    c.fill();

    c.beginPath();
    c.moveTo(-7, 9.5);
    c.lineTo(7, 9.5);
    c.lineTo(8.2, 16);
    c.lineTo(-8.2, 16);
    c.closePath();
    c.fill();

    c.fillStyle = '#1e293b';
    c.fillRect(-8.6, -9, 1.5, 22);
    c.fillRect(7.1, -9, 1.5, 22);

    c.fillStyle = '#f8fafc';
    roundRect(c, -7.2, -4, 14.4, 13.5, 2.8);
    c.fill();
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 0.9;
    c.stroke();

    c.fillStyle = '#0f172a';
    roundRect(c, -5, -2, 10, 5.5, 1.5);
    c.fill();

    c.restore();
    c.restore();
    c.restore();
  }

  // 2. Rugged SUV / Bolero / Thar Sprite (Boxy stance, roof carrier, rear spare wheel)
  function drawSuvBolero(c, opts, isThar = false) {
    const { phase, isMoving, isBraking, nightFactor = 0, steerAngle = 0, pitch = 45, headingRad = 0 } = opts;
    const tiltFactor = Math.max(0, Math.min(1, pitch / 65));
    const bodyHeightZ = tiltFactor * 8.2;
    const roofHeightZ = tiltFactor * 5.2;
    const vibX = isMoving ? Math.sin(phase * 14) * 0.25 : 0;
    const bodyShiftX = steerAngle * 4.0;

    c.save();
    c.translate(vibX, 0);

    const beamLen = lerp(-62, -104, nightFactor);
    const beamSpread = lerp(19, 32, nightFactor);
    const beamAlpha = lerp(0.45, 0.9, nightFactor);
    const beamGrad = c.createLinearGradient(0, -23, 0, beamLen);
    beamGrad.addColorStop(0, `rgba(254, 249, 195, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    c.fillStyle = beamGrad;
    c.beginPath();
    c.moveTo(-9 + steerAngle * 4, -23);
    c.lineTo(-beamSpread + steerAngle * 18, beamLen);
    c.lineTo(beamSpread + steerAngle * 18, beamLen);
    c.lineTo(9 + steerAngle * 4, -23);
    c.closePath();
    c.fill();

    c.save();
    translateWorldVertical(c, headingRad, -tiltFactor * 2.6);
    c.fillStyle = 'rgba(0, 0, 0, 0.54)';
    roundRect(c, -13, -23, 26, 48, 5);
    c.fill();
    c.restore();

    // Chunky Off-Road Tires
    const treadY = (phase * 14) % 6;
    [
      { x: -12.4, y: -12.5, front: true },
      { x: 12.4, y: -12.5, front: true },
      { x: -12.4, y: 12.5, front: false },
      { x: 12.4, y: 12.5, front: false }
    ].forEach((w) => {
      c.save();
      c.translate(w.x, w.y);
      if (w.front) c.rotate(steerAngle * 0.65);
      c.fillStyle = '#090d16';
      roundRect(c, -2.9, -5.6, 5.8, 11.2, 2);
      c.fill();
      c.fillStyle = '#64748b';
      c.fillRect(-2, -4 + treadY, 4, 1.8);
      c.restore();
    });

    if (bodyHeightZ > 0.4) {
      c.save();
      translateWorldVertical(c, headingRad, bodyHeightZ * 0.38);
      c.fillStyle = isThar ? '#7f1d1d' : '#475569';
      roundRect(c, -11.5 + bodyShiftX * 0.5, -23, 23, 45, 4.5);
      c.fill();
      c.restore();
    }

    c.save();
    translateWorldVertical(c, headingRad, bodyHeightZ);
    c.translate(bodyShiftX, 0);

    // Main Boxy SUV Chassis
    c.fillStyle = isThar ? '#dc2626' : '#f8fafc';
    roundRect(c, -11.5, -23, 23, 45, 4.5);
    c.fill();
    c.lineWidth = 1.4;
    c.strokeStyle = isThar ? '#450a0a' : '#334155';
    c.stroke();

    // Rear Tailgate Spare Wheel (Signature Bolero / Thar look)
    c.fillStyle = '#0f172a';
    roundRect(c, -5.5, 21.5, 11, 4.2, 1.8);
    c.fill();
    c.strokeStyle = '#94a3b8';
    c.lineWidth = 1;
    c.stroke();

    // Hood Ribbing & Round/Square Headlights
    c.fillStyle = '#fef08a';
    c.beginPath();
    c.arc(-8, -22.2, 2.3, 0, Math.PI * 2);
    c.arc(8, -22.2, 2.3, 0, Math.PI * 2);
    c.fill();

    drawBrakeGlow(c, -10, 5, 19.6, 5, isBraking);

    // Elevated Flat SUV Roof
    c.save();
    translateWorldVertical(c, headingRad, roofHeightZ);

    c.fillStyle = '#0f172a';
    roundRect(c, -9.2, -9.5, 18.4, 28, 2.5);
    c.fill();

    c.fillStyle = isThar ? '#18181b' : '#f1f5f9';
    roundRect(c, -8.5, -3.5, 17, 21.5, 2.2);
    c.fill();
    c.strokeStyle = '#64748b';
    c.lineWidth = 1;
    c.stroke();

    // Roof Luggage Rack Rails
    c.strokeStyle = '#334155';
    c.lineWidth = 1.3;
    c.beginPath();
    c.moveTo(-6.2, -2);
    c.lineTo(-6.2, 16.5);
    c.moveTo(6.2, -2);
    c.lineTo(6.2, 16.5);
    c.stroke();

    c.restore();
    c.restore();
    c.restore();
  }

  // 3. Touring Bus Sprite
  function drawBus(c, opts) {
    const { phase, isMoving, isBraking, nightFactor = 0, steerAngle = 0, pitch = 45, headingRad = 0 } = opts;
    const tiltFactor = Math.max(0, Math.min(1, pitch / 65));
    const busHeightZ = tiltFactor * 9.5;
    const vibX = isMoving ? Math.sin(phase * 12) * 0.2 : 0;
    const bodyRoll = steerAngle * 4.5;

    c.save();
    c.translate(vibX, 0);

    const beamLen = lerp(-66, -108, nightFactor);
    const beamSpread = lerp(21, 33, nightFactor);
    const beamAlpha = lerp(0.45, 0.9, nightFactor);
    const beamGrad = c.createLinearGradient(0, -32, 0, beamLen);
    beamGrad.addColorStop(0, `rgba(254, 249, 195, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    c.fillStyle = beamGrad;
    c.beginPath();
    c.moveTo(-10 + steerAngle * 5, -32);
    c.lineTo(-beamSpread + steerAngle * 20, beamLen);
    c.lineTo(beamSpread + steerAngle * 20, beamLen);
    c.lineTo(10 + steerAngle * 5, -32);
    c.closePath();
    c.fill();

    c.save();
    translateWorldVertical(c, headingRad, -tiltFactor * 3);
    c.fillStyle = 'rgba(0, 0, 0, 0.5)';
    roundRect(c, -13.5, -32, 27, 65, 6.5);
    c.fill();
    c.restore();

    const treadY = (phase * 14) % 5;
    [
      { x: -12.6, y: -19, front: true },
      { x: 12.6, y: -19, front: true },
      { x: -12.6, y: 15, front: false },
      { x: 12.6, y: 15, front: false },
      { x: -12.6, y: 24, front: false },
      { x: 12.6, y: 24, front: false }
    ].forEach((w) => {
      c.save();
      c.translate(w.x, w.y);
      if (w.front) c.rotate(steerAngle * 0.6);
      c.fillStyle = '#090d16';
      roundRect(c, -2.3, -4.4, 4.6, 8.8, 1.6);
      c.fill();
      c.fillStyle = '#64748b';
      c.fillRect(-1.5, -3.2 + treadY, 3, 1.4);
      c.restore();
    });

    if (busHeightZ > 0.4) {
      c.save();
      translateWorldVertical(c, headingRad, busHeightZ * 0.4);
      c.fillStyle = '#475569';
      roundRect(c, -12.5 + bodyRoll * 0.5, -32, 25, 64, 6);
      c.fill();
      c.restore();
    }

    c.save();
    translateWorldVertical(c, headingRad, busHeightZ);
    c.translate(bodyRoll, 0);

    c.fillStyle = '#f8fafc';
    roundRect(c, -12.5, -32, 25, 64, 6);
    c.fill();
    c.lineWidth = 1.4;
    c.strokeStyle = '#334155';
    c.stroke();

    c.fillStyle = '#f97316';
    c.fillRect(-12, -22, 2.5, 48);
    c.fillRect(9.5, -22, 2.5, 48);

    c.fillStyle = '#0f172a';
    roundRect(c, -10.5, -29.5, 21, 7.5, 2.5);
    c.fill();

    c.save();
    translateWorldVertical(c, headingRad, tiltFactor * 2.5);
    c.fillStyle = '#cbd5e1';
    roundRect(c, -7, -14, 14, 13, 2.5);
    c.fill();
    roundRect(c, -7, 6, 14, 13, 2.5);
    c.fill();
    c.restore();

    c.fillStyle = '#0f172a';
    roundRect(c, -9.5, 26, 19, 3.5, 1.5);
    c.fill();

    c.fillStyle = '#fef08a';
    c.fillRect(-10.5, -31.8, 5, 2);
    c.fillRect(5.5, -31.8, 5, 2);

    drawBrakeGlow(c, -11, 5.5, 29.8, 5.5, isBraking);
    c.restore();
    c.restore();
  }

  // 4. Bike / Motorcycle Sprite
  function drawBike(c, opts) {
    const { phase, isMoving, isBraking, nightFactor = 0, steerAngle = 0, pitch = 45, headingRad = 0 } = opts;
    const tiltFactor = Math.max(0, Math.min(1, pitch / 65));
    const lean = steerAngle * 0.42 + (isMoving ? Math.sin(phase * 6) * 0.03 : 0);

    c.save();
    c.rotate(lean);

    const beamLen = lerp(-52, -88, nightFactor);
    const beamAlpha = lerp(0.48, 0.88, nightFactor);
    const beamGrad = c.createLinearGradient(0, -21, 0, beamLen);
    beamGrad.addColorStop(0, `rgba(254, 249, 195, ${beamAlpha})`);
    beamGrad.addColorStop(1, 'rgba(254, 249, 195, 0)');
    c.fillStyle = beamGrad;
    c.beginPath();
    c.moveTo(-4, -21);
    c.lineTo(-20, beamLen);
    c.lineTo(20, beamLen);
    c.lineTo(4, -21);
    c.closePath();
    c.fill();

    c.fillStyle = 'rgba(0, 0, 0, 0.46)';
    roundRect(c, -6, -19, 14, 38, 6);
    c.fill();

    const treadY = (phase * 16) % 7;
    c.fillStyle = '#090d16';
    roundRect(c, -3.4, -21, 6.8, 11, 2.5);
    c.fill();
    roundRect(c, -3.4, 10, 6.8, 11, 2.5);
    c.fill();

    c.fillStyle = '#64748b';
    c.fillRect(-2.4, -20 + treadY, 4.8, 1.6);
    c.fillRect(-2.4, 11 + treadY, 4.8, 1.6);

    c.save();
    translateWorldVertical(c, headingRad + lean, tiltFactor * 3.5);

    c.strokeStyle = '#cbd5e1';
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-12, -9);
    c.lineTo(12, -9);
    c.stroke();

    c.fillStyle = '#f97316';
    roundRect(c, -6, -13, 12, 24, 5);
    c.fill();
    c.strokeStyle = '#9a3412';
    c.lineWidth = 1.2;
    c.stroke();

    c.fillStyle = '#1e293b';
    roundRect(c, -9.5, -4, 19, 11, 5);
    c.fill();

    c.strokeStyle = '#334155';
    c.lineWidth = 3.2;
    c.beginPath();
    c.moveTo(-8, -2);
    c.lineTo(-10.5, -9);
    c.moveTo(8, -2);
    c.lineTo(10.5, -9);
    c.stroke();

    c.beginPath();
    c.arc(0, 0, 6.2, 0, Math.PI * 2);
    c.fillStyle = '#ffffff';
    c.fill();
    c.strokeStyle = '#0f172a';
    c.lineWidth = 1.5;
    c.stroke();

    c.beginPath();
    c.arc(0, -1.5, 5, Math.PI * 1.15, Math.PI * 1.85);
    c.strokeStyle = '#0284c7';
    c.lineWidth = 2.5;
    c.stroke();

    if (isBraking) {
      c.save();
      c.shadowColor = '#ff1e1e';
      c.shadowBlur = 14;
      c.fillStyle = '#ff2a2a';
      c.fillRect(-3, 19.2, 6, 2.8);
      c.restore();
    }
    c.restore();
    c.restore();
  }

  function drawVehicle(c, opts) {
    const vType = (opts.state && opts.state.vehicleType) || 'car';
    if (vType === 'suv') return drawSuvBolero(c, opts, false);
    if (vType === 'thar') return drawSuvBolero(c, opts, true);
    if (vType === 'bus') return drawBus(c, opts);
    if (vType === 'bike') return drawBike(c, opts);
    return drawSedan(c, opts);
  }

  window.RoadEngine = {
    setupLayers,
    updateLighting,
    updateStyle,
    drawVehicle
  };
})();
