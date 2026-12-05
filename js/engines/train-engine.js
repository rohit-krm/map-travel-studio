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

  function setupLayers(map, state, nightFactor) {
    const nf = nightFactor || 0;

    // 1. Crushed Stone Ballast Bed
    map.addLayer({
      id: 'rail-ballast-layer',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': lerpHexColor('#334155', '#0f172a', nf),
        'line-width': 13,
        'line-opacity': 0.92
      }
    });

    // 2. Railway Sleepers (Cross-ties)
    map.addLayer({
      id: 'train-sleepers-layer',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'butt', 'line-cap': 'butt' },
      paint: {
        'line-color': lerpHexColor('#cbd5e1', '#64748b', nf),
        'line-width': 11,
        'line-dasharray': [0.42, 0.88],
        'line-opacity': 0.95
      }
    });

    // 3. Steel Track Rails
    map.addLayer({
      id: 'train-rails-layer',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': lerpHexColor('#94a3b8', '#e2e8f0', nf),
        'line-width': 3.5,
        'line-opacity': 0.92
      }
    });

    // 4. Night Track Signal Beacons
    map.addLayer({
      id: 'rail-signals-glow',
      type: 'line',
      source: 'full-route',
      layout: { 'line-join': 'round', 'line-cap': 'round' },
      paint: {
        'line-color': '#38bdf8',
        'line-width': 14,
        'line-dasharray': [0.06, 5.5],
        'line-opacity': nf * 0.82
      }
    });

    // 5. Covered Track Glow & Progress Line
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
        'line-width': 6.5,
        'line-opacity': 0.96
      }
    });
  }

  function updateLighting(map, state, nightFactor) {
    const nf = Math.max(0, Math.min(1, nightFactor));
    if (map.getLayer('rail-ballast-layer')) {
      map.setPaintProperty('rail-ballast-layer', 'line-color', lerpHexColor('#334155', '#0f172a', nf));
    }
    if (map.getLayer('train-sleepers-layer')) {
      map.setPaintProperty('train-sleepers-layer', 'line-color', lerpHexColor('#cbd5e1', '#64748b', nf));
    }
    if (map.getLayer('train-rails-layer')) {
      map.setPaintProperty('train-rails-layer', 'line-color', lerpHexColor('#94a3b8', '#e2e8f0', nf));
    }
    if (map.getLayer('rail-signals-glow')) {
      map.setPaintProperty('rail-signals-glow', 'line-opacity', nf * 0.82);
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

  // Earth-Z 3D Indian Express / Vande Bharat Style Locomotive + Coach
  function drawVehicle(c, opts) {
    const { phase, isMoving, isBraking, nightFactor = 0, pitch = 45, headingRad = 0 } = opts;
    const tiltFactor = Math.max(0, Math.min(1, pitch / 65));
    const trainHeightZ = tiltFactor * 8.5;
    const vibX = isMoving ? Math.sin(phase * 16) * 0.18 : 0;

    c.save();
    c.translate(vibX, 0);

    // High-Beam Locomotive Searchlight Cone
    const beamLen = lerp(-68, -120, nightFactor);
    const beamSpread = lerp(18, 28, nightFactor);
    const beamAlpha = lerp(0.45, 0.9, nightFactor);
    const grad = c.createLinearGradient(0, -40, 0, beamLen);
    grad.addColorStop(0, `rgba(224, 242, 254, ${beamAlpha})`);
    grad.addColorStop(1, 'rgba(224, 242, 254, 0)');
    c.fillStyle = grad;
    c.beginPath();
    c.moveTo(-6, -40);
    c.lineTo(-beamSpread, beamLen);
    c.lineTo(beamSpread, beamLen);
    c.lineTo(6, -40);
    c.closePath();
    c.fill();

    // Track Ground Shadow
    c.save();
    translateWorldVertical(c, headingRad, -tiltFactor * 2.5);
    c.fillStyle = 'rgba(0, 0, 0, 0.52)';
    roundRect(c, -10.5, -40, 21, 82, 7);
    c.fill();
    c.restore();

    // Lower Bogie / Sidewall Extrusion in Earth Z-axis
    if (trainHeightZ > 0.4) {
      c.save();
      translateWorldVertical(c, headingRad, trainHeightZ * 0.4);
      c.fillStyle = '#1e293b';
      roundRect(c, -9.5, -40, 19, 80, 7);
      c.fill();
      c.restore();
    }

    // Elevated Locomotive + Coach Body
    c.save();
    translateWorldVertical(c, headingRad, trainHeightZ);

    // Locomotive Unit (Front: y = -40 to +2)
    c.fillStyle = '#f8fafc';
    roundRect(c, -9.5, -40, 19, 42, 7.5);
    c.fill();
    c.lineWidth = 1.4;
    c.strokeStyle = '#0284c7';
    c.stroke();

    // Blue & Orange Express Livery Stripes
    c.fillStyle = '#0284c7';
    c.fillRect(-9, -28, 3, 28);
    c.fillRect(6, -28, 3, 28);
    c.fillStyle = '#f97316';
    c.fillRect(-9, -25, 1.4, 24);
    c.fillRect(7.6, -25, 1.4, 24);

    // Aerodynamic Cab Windshield
    c.fillStyle = '#0f172a';
    roundRect(c, -6.5, -35, 13, 6.5, 3);
    c.fill();

    // Twin Headlamps
    c.fillStyle = '#fef08a';
    c.beginPath();
    c.arc(-5, -38.5, 1.8, 0, Math.PI * 2);
    c.arc(5, -38.5, 1.8, 0, Math.PI * 2);
    c.fill();

    // Roof AC & Pantograph
    c.fillStyle = '#94a3b8';
    roundRect(c, -5, -19, 10, 11, 2);
    c.fill();

    const pulse = isMoving ? Math.sin(phase * 5) * 0.8 : 0;
    c.strokeStyle = '#38bdf8';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(-6, -4 + pulse);
    c.lineTo(6, -4 + pulse);
    c.stroke();

    // Vestibule Coupler Gap (y = 2 to 6)
    c.fillStyle = '#0f172a';
    c.fillRect(-6, 2, 12, 4);

    // Attached Passenger Coach (Rear: y = 6 to +40)
    c.fillStyle = '#f1f5f9';
    roundRect(c, -9.2, 6, 18.4, 34, 4);
    c.fill();
    c.lineWidth = 1.3;
    c.strokeStyle = '#0284c7';
    c.stroke();

    c.fillStyle = '#0284c7';
    c.fillRect(-8.8, 9, 2.8, 28);
    c.fillRect(6, 9, 2.8, 28);

    // Coach Roof Vents
    c.fillStyle = '#cbd5e1';
    roundRect(c, -4.5, 12, 9, 9, 1.8);
    c.fill();
    roundRect(c, -4.5, 25, 9, 9, 1.8);
    c.fill();

    // Rear Red Tail Flasher when braking/halting at station
    if (isBraking) {
      c.save();
      c.shadowColor = '#ff1e1e';
      c.shadowBlur = 14;
      c.fillStyle = '#ff2a2a';
      c.fillRect(-6, 38.2, 12, 2.6);
      c.restore();
    }

    c.restore();
    c.restore();
  }

  window.TrainEngine = {
    setupLayers,
    updateLighting,
    updateStyle,
    drawVehicle
  };
})();
