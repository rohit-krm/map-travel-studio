(function () {
  let map = null;
  let state = null;
  let activeEngine = null;
  let rafId = null;
  let isPlaying = false;
  let isExportControlled = false;
  let progress = 0;
  let lastTimestamp = null;
  let routeLine = null;
  let totalKm = 0;
  let computedStops = [];
  let sharpTurns = [];
  let wheelPhase = 0;
  let smoothedScreenAngle = null;
  let smoothedSteer = 0;
  let smoothedZoom = null;
  let smoothedPitch = null;
  let destinationPhotoImg = null;
  let onCompleteCallback = null;

  let activeHaltStopIdx = -1;
  let haltRemainingSec = 0;
  let completedHaltIndices = new Set();

  let latestTelemetry = {
    speedKmh: 0,
    coveredKm: 0,
    totalKm: 0,
    travelFrac: 0
  };

  const overlayCanvas = document.getElementById('overlay-canvas');
  const ctx = overlayCanvas ? overlayCanvas.getContext('2d') : null;

  const hudSpeed = document.getElementById('hud-speed');
  const hudCovered = document.getElementById('hud-covered');
  const hudTotal = document.getElementById('hud-total');
  const hudProgressFill = document.getElementById('hud-progress-fill');
  const hudProgressDot = document.getElementById('hud-progress-dot');
  const scrubber = document.getElementById('timeline-scrubber');

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function lerpHexColor(hexA, hexB, t) {
    const cA = parseInt(hexA.slice(1), 16);
    const cB = parseInt(hexB.slice(1), 16);
    const rA = (cA >> 16) & 255;
    const gA = (cA >> 8) & 255;
    const bA = cA & 255;
    const rB = (cB >> 16) & 255;
    const gB = (cB >> 8) & 255;
    const bB = cB & 255;
    const r = Math.round(lerp(rA, rB, t));
    const g = Math.round(lerp(gA, gB, t));
    const b = Math.round(lerp(bA, bB, t));
    return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
  }

  function getBaseMapStyle(initialNightFactor) {
    const nf = initialNightFactor || 0;
    return {
      version: 8,
      projection: { type: 'globe' },
      sources: {
        esriSatellite: {
          type: 'raster',
          tiles: [
            'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
          ],
          tileSize: 256
        },
        esriLabels: {
          type: 'raster',
          tiles: [
            'https://services.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}'
          ],
          tileSize: 256
        }
      },
      layers: [
        {
          id: 'base-backdrop',
          type: 'background',
          paint: {
            'background-color': lerpHexColor('#0f1c14', '#060c18', nf)
          }
        },
        {
          id: 'satellite-base',
          type: 'raster',
          source: 'esriSatellite',
          paint: {
            'raster-brightness-max': lerp(1.0, 0.36, nf),
            'raster-brightness-min': lerp(0.0, 0.03, nf),
            'raster-saturation': lerp(0.08, -0.35, nf),
            'raster-contrast': lerp(0.08, 0.25, nf),
            'raster-hue-rotate': lerp(0, 200, nf),
            'raster-fade-duration': 0
          }
        },
        {
          id: 'place-labels',
          type: 'raster',
          source: 'esriLabels',
          paint: {
            'raster-opacity': lerp(0.85, 0.65, nf),
            'raster-fade-duration': 0
          }
        }
      ]
    };
  }

  function applyDynamicLightingToMap(nightFactor) {
    if (!map) return;
    const nf = Math.max(0, Math.min(1, nightFactor));

    if (map.getLayer('base-backdrop')) {
      map.setPaintProperty('base-backdrop', 'background-color', lerpHexColor('#0f1c14', '#060c18', nf));
    }
    if (map.getLayer('satellite-base')) {
      map.setPaintProperty('satellite-base', 'raster-brightness-max', lerp(1.0, 0.36, nf));
      map.setPaintProperty('satellite-base', 'raster-brightness-min', lerp(0.0, 0.03, nf));
      map.setPaintProperty('satellite-base', 'raster-saturation', lerp(0.08, -0.35, nf));
      map.setPaintProperty('satellite-base', 'raster-contrast', lerp(0.08, 0.25, nf));
      map.setPaintProperty('satellite-base', 'raster-hue-rotate', lerp(0, 200, nf));
    }
    if (map.getLayer('place-labels')) {
      map.setPaintProperty('place-labels', 'raster-opacity', lerp(0.85, 0.65, nf));
    }

    if (activeEngine && typeof activeEngine.updateLighting === 'function') {
      activeEngine.updateLighting(map, state, nf);
    }
  }

  function preloadDestinationPhoto() {
    destinationPhotoImg = null;
    if (!state || !state.end || !state.end.pinPhotoDataUrl) return;
    const img = new Image();
    img.onload = () => {
      destinationPhotoImg = img;
      renderFrame(progress);
    };
    img.src = state.end.pinPhotoDataUrl;
  }

  function buildRouteData() {
    const coords = state.routeCoords || [];
    if (coords.length < 2) return;

    routeLine = turf.lineString(coords);
    totalKm = Math.max(1, turf.length(routeLine, { units: 'kilometers' }));

    sharpTurns = window.RouteKinematics
      ? window.RouteKinematics.detectSharpTurns(routeLine, totalKm)
      : [];

    if (state.studioType === 'flight') {
      computedStops = [];
      return;
    }

    computedStops = (state.stops || [])
      .filter((s) => s.name && s.name.trim())
      .map((s, idx) => {
        const kmFromDest = Math.max(0.1, Math.min(totalKm - 0.1, Number(s.kmFromDest) || 0));
        const distFromStart = Math.max(0.05, totalKm - kmFromDest);
        const fraction = Math.max(0.04, Math.min(0.96, distFromStart / totalKm));
        const pt = turf.along(routeLine, distFromStart, { units: 'kilometers' });
        return {
          name: s.name.trim(),
          kmFromDest,
          fraction,
          coord: pt.geometry.coordinates,
          side: idx % 2 === 0 ? -1 : 1
        };
      })
      .sort((a, b) => a.fraction - b.fraction);
  }

  function init(newState, studioEngine) {
    state = newState;
    activeEngine = studioEngine || window.ActiveStudioEngine || null;
    progress = 0;
    lastTimestamp = null;
    isExportControlled = false;
    smoothedScreenAngle = null;
    smoothedSteer = 0;
    smoothedZoom = null;
    smoothedPitch = null;
    wheelPhase = 0;
    activeHaltStopIdx = -1;
    haltRemainingSec = 0;
    completedHaltIndices.clear();

    preloadDestinationPhoto();
    buildRouteData();

    if (hudTotal) hudTotal.textContent = Math.round(totalKm);

    if (map) {
      map.remove();
      map = null;
    }

    const startLighting = window.LightingClock
      ? window.LightingClock.evaluate(state, 0)
      : { nightFactor: 0 };

    const startCoord = state.routeCoords[0];
    const initialZoom = state.earthZoomIn ? 2.1 : state.routeZoom;
    const initialPitch = state.earthZoomIn ? 0 : state.tilt;

    map = new maplibregl.Map({
      container: 'map-container',
      style: getBaseMapStyle(startLighting.nightFactor),
      center: startCoord,
      zoom: initialZoom,
      pitch: initialPitch,
      bearing: 0,
      fadeDuration: 0,
      maxTileCacheSize: 500,
      preserveDrawingBuffer: true,
      antialias: true,
      interactive: false
    });

    map.on('load', () => {
      map.resize();

      map.addSource('full-route', {
        type: 'geojson',
        data: routeLine
      });

      map.addSource('active-route', {
        type: 'geojson',
        data: turf.lineString([state.routeCoords[0], state.routeCoords[0]])
      });

      if (activeEngine && typeof activeEngine.setupLayers === 'function') {
        activeEngine.setupLayers(map, state, startLighting.nightFactor);
      }

      resizeOverlay();
      isPlaying = true;
      const playBtn = document.getElementById('btn-play-pause');
      if (playBtn) playBtn.textContent = '❚❚';
      startLoop();
    });
  }

  function resizeOverlay() {
    const container = document.getElementById('video-frame-container');
    if (!container || !overlayCanvas || !ctx) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rect = container.getBoundingClientRect();
    overlayCanvas.width = Math.floor(rect.width * dpr);
    overlayCanvas.height = Math.floor(rect.height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', () => {
    if (isExportControlled) return;
    if (map) map.resize();
    resizeOverlay();
  });

  function advanceSimulation(dt) {
    if (!state || !routeLine) return true;

    const introShare = state.earthZoomIn ? 0.15 : 0;
    const outroShare = state.earthZoomOut ? 0.13 : 0;
    const travelShare = 1 - introShare - outroShare;

    const safeSpeed = Math.max(5, Number(state.maxSpeed) || 60);
    const refSpeed = state.studioType === 'flight' ? 650 : 60;
    const baseTravelSec = Math.max(7, Math.min(75, (refSpeed / safeSpeed) * 14));
    const totalDuration = baseTravelSec / travelShare;

    if (progress > introShare && progress < 1 - outroShare) {
      const travelFrac = (progress - introShare) / travelShare;

      if (state.studioType !== 'flight' && state.stopBehavior === 'halt') {
        if (activeHaltStopIdx !== -1) {
          haltRemainingSec -= dt;
          if (haltRemainingSec <= 0) {
            completedHaltIndices.add(activeHaltStopIdx);
            activeHaltStopIdx = -1;
            haltRemainingSec = 0;
          }
        } else {
          for (let i = 0; i < computedStops.length; i++) {
            if (!completedHaltIndices.has(i) && Math.abs(travelFrac - computedStops[i].fraction) < 0.005) {
              activeHaltStopIdx = i;
              haltRemainingSec = Math.max(0.5, Math.min(5, Number(state.haltSeconds) || 1.5));
              progress = introShare + computedStops[i].fraction * travelShare;
              break;
            }
          }
        }
      }

      if (activeHaltStopIdx === -1) {
        const kin = window.RouteKinematics.evaluateKinematics({
          travelFrac,
          state,
          computedStops,
          sharpTurns,
          activeHaltStopIdx
        });
        const stepScale = Math.max(0.16, kin.factor);
        progress += (dt / totalDuration) * stepScale;
      }
    } else {
      progress += dt / totalDuration;
    }

    if (progress >= 1) {
      progress = 1;
      renderFrame(1);
      return true;
    }

    renderFrame(progress);
    return false;
  }

  function startLoop() {
    if (rafId) cancelAnimationFrame(rafId);

    function tick(ts) {
      if (isExportControlled) return;
      if (!lastTimestamp) lastTimestamp = ts;
      const dt = Math.min(0.05, (ts - lastTimestamp) / 1000);
      lastTimestamp = ts;

      if (isPlaying && state && routeLine) {
        const finished = advanceSimulation(dt);
        if (finished) {
          isPlaying = false;
          const playBtn = document.getElementById('btn-play-pause');
          if (playBtn) playBtn.textContent = '▶';
          if (typeof onCompleteCallback === 'function') {
            const cb = onCompleteCallback;
            onCompleteCallback = null;
            cb();
          }
          return;
        }
      } else {
        renderFrame(progress);
      }

      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
  }

  function easeInOutCubic(t) {
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  function renderFrame(p) {
    if (!map || !routeLine) return;

    if (scrubber) scrubber.value = Math.round(p * 1000);

    const introShare = state.earthZoomIn ? 0.15 : 0;
    const outroShare = state.earthZoomOut ? 0.13 : 0;
    const travelShare = 1 - introShare - outroShare;

    let travelFrac = 0;
    let targetZoom = state.routeZoom;
    let targetPitch = state.tilt;
    let currentSpeedKmh = 0;
    let isBraking = false;
    let highlightedStopIdx = -1;
    let isIntroOrOutro = false;

    if (p < introShare) {
      isIntroOrOutro = true;
      const t = easeInOutCubic(p / introShare);
      targetZoom = 2.1 + (state.routeZoom - 2.1) * t;
      targetPitch = state.tilt * t;
      travelFrac = 0;
      currentSpeedKmh = 0;
    } else if (p <= 1 - outroShare) {
      travelFrac = Math.min(1, Math.max(0, (p - introShare) / travelShare));
      const kin = window.RouteKinematics.evaluateKinematics({
        travelFrac,
        state,
        computedStops,
        sharpTurns,
        activeHaltStopIdx
      });

      targetZoom = Math.min(18.5, state.routeZoom + (kin.turnZoomBoost || 0));
      targetPitch = state.tilt;
      isBraking = kin.isBraking;
      highlightedStopIdx = kin.highlightedStopIdx;

      currentSpeedKmh = activeHaltStopIdx !== -1 ? 0 : Math.round(state.maxSpeed * kin.factor);
      if (currentSpeedKmh > 0) {
        wheelPhase += (Math.min(180, currentSpeedKmh) / 45) * 0.45;
      }
    } else {
      isIntroOrOutro = true;
      travelFrac = 1;
      const t = easeInOutCubic((p - (1 - outroShare)) / outroShare);
      targetZoom = state.routeZoom - (state.routeZoom - 2.3) * t;
      targetPitch = state.tilt * (1 - t);
      currentSpeedKmh = 0;
      isBraking = true;
    }

    if (smoothedZoom === null || isIntroOrOutro) {
      smoothedZoom = targetZoom;
    } else {
      smoothedZoom += (targetZoom - smoothedZoom) * 0.08;
    }

    if (smoothedPitch === null || isIntroOrOutro) {
      smoothedPitch = targetPitch;
    } else {
      smoothedPitch += (targetPitch - smoothedPitch) * 0.14;
    }

    // Evaluate dynamic clock & lighting
    const lighting = window.LightingClock
      ? window.LightingClock.evaluate(state, travelFrac)
      : { formattedTime: '', nightFactor: 0, goldenFactor: 0, isNightVisual: false };

    applyDynamicLightingToMap(lighting.nightFactor);

    const coveredKm = totalKm * travelFrac;
    const currentPt = turf.along(routeLine, coveredKm, { units: 'kilometers' });

    const tangentStepKm = Math.max(0.012, Math.min(0.035, totalKm * 0.0012));
    const lookAheadPt = turf.along(
      routeLine,
      Math.min(totalKm, coveredKm + tangentStepKm),
      { units: 'kilometers' }
    );
    const lookBehindPt = turf.along(
      routeLine,
      Math.max(0, coveredKm - tangentStepKm),
      { units: 'kilometers' }
    );

    if (coveredKm > 0.005) {
      const sliced = turf.lineSliceAlong(routeLine, 0, coveredKm, { units: 'kilometers' });
      const activeSrc = map.getSource('active-route');
      if (activeSrc) activeSrc.setData(sliced);
    } else {
      const activeSrc = map.getSource('active-route');
      if (activeSrc) {
        activeSrc.setData(turf.lineString([state.routeCoords[0], state.routeCoords[0]]));
      }
    }

    map.jumpTo({
      center: currentPt.geometry.coordinates,
      zoom: smoothedZoom,
      pitch: smoothedPitch,
      bearing: 0
    });

    const p1 = map.project(
      coveredKm < totalKm - tangentStepKm ? currentPt.geometry.coordinates : lookBehindPt.geometry.coordinates
    );
    const p2 = map.project(
      coveredKm < totalKm - tangentStepKm ? lookAheadPt.geometry.coordinates : currentPt.geometry.coordinates
    );

    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const rawScreenAngle = Math.hypot(dx, dy) > 0.0005 ? Math.atan2(dy, dx) + Math.PI / 2 : 0;

    if (smoothedScreenAngle === null) {
      smoothedScreenAngle = rawScreenAngle;
      smoothedSteer = 0;
    } else {
      let aDiff = rawScreenAngle - smoothedScreenAngle;
      while (aDiff > Math.PI) aDiff -= Math.PI * 2;
      while (aDiff < -Math.PI) aDiff += Math.PI * 2;

      smoothedScreenAngle += aDiff * 0.34;
      const targetSteer = Math.max(-0.55, Math.min(0.55, aDiff * 2.4));
      smoothedSteer += (targetSteer - smoothedSteer) * 0.25;
    }

    latestTelemetry = {
      speedKmh: currentSpeedKmh,
      coveredKm,
      totalKm,
      travelFrac,
      nightFactor: lighting.nightFactor
    };

    const pct = Math.min(100, Math.max(0, travelFrac * 100));
    if (hudSpeed) hudSpeed.textContent = Math.round(currentSpeedKmh);
    if (hudCovered) hudCovered.textContent = Math.round(coveredKm);
    if (hudTotal) hudTotal.textContent = Math.round(totalKm);
    if (hudProgressFill) hudProgressFill.style.width = `${pct}%`;
    if (hudProgressDot) hudProgressDot.style.left = `${pct}%`;

    const mapContainer = document.getElementById('map-container');
    const w = mapContainer ? mapContainer.clientWidth : overlayCanvas.clientWidth;
    const h = mapContainer ? mapContainer.clientHeight : overlayCanvas.clientHeight;

    if (window.OverlayHUD && ctx) {
      window.OverlayHUD.renderOverlay(ctx, map, {
        w,
        h,
        state,
        lighting,
        computedStops,
        travelFrac,
        camZoom: smoothedZoom,
        highlightedStopIdx,
        destinationPhotoImg,
        vehicleLngLat: currentPt.geometry.coordinates,
        screenAngleRad: smoothedScreenAngle,
        steerAngle: smoothedSteer,
        wheelPhase,
        isMoving: currentSpeedKmh > 0,
        isBraking,
        camPitch: smoothedPitch,
        activeEngine
      });
    }
  }

  function togglePlay() {
    if (progress >= 1) progress = 0;
    isPlaying = !isPlaying;
    lastTimestamp = null;
    if (isPlaying) startLoop();
    return isPlaying;
  }

  function pause() {
    isPlaying = false;
  }

  function replay(onDone) {
    progress = 0;
    lastTimestamp = null;
    smoothedScreenAngle = null;
    smoothedSteer = 0;
    smoothedZoom = null;
    smoothedPitch = null;
    activeHaltStopIdx = -1;
    haltRemainingSec = 0;
    completedHaltIndices.clear();
    onCompleteCallback = onDone || null;
    isPlaying = true;
    startLoop();
  }

  function startDeterministicExport(outWidth, outHeight, dprScale) {
    isExportControlled = true;
    isPlaying = false;
    if (rafId) cancelAnimationFrame(rafId);

    progress = 0;
    lastTimestamp = null;
    smoothedScreenAngle = null;
    smoothedSteer = 0;
    smoothedZoom = null;
    smoothedPitch = null;
    wheelPhase = 0;
    activeHaltStopIdx = -1;
    haltRemainingSec = 0;
    completedHaltIndices.clear();

    const frameContainer = document.getElementById('video-frame-container');
    if (frameContainer) {
      frameContainer.style.width = `${Math.round(outWidth / dprScale)}px`;
      frameContainer.style.height = `${Math.round(outHeight / dprScale)}px`;
      frameContainer.style.maxHeight = 'none';
      frameContainer.style.maxWidth = 'none';
    }

    if (map) {
      map.setPixelRatio(dprScale);
      map.resize();
    }

    if (overlayCanvas && ctx) {
      overlayCanvas.width = outWidth;
      overlayCanvas.height = outHeight;
      ctx.setTransform(dprScale, 0, 0, dprScale, 0, 0);
    }

    renderFrame(0);
  }

  function stepDeterministicFrame(dt) {
    const done = advanceSimulation(dt);
    return { done, progress };
  }

  function finishDeterministicExport() {
    isExportControlled = false;
    const frameContainer = document.getElementById('video-frame-container');
    if (frameContainer) {
      frameContainer.style.width = '';
      frameContainer.style.height = '';
      frameContainer.style.maxHeight = '';
      frameContainer.style.maxWidth = '';
    }

    if (map) {
      map.setPixelRatio(window.devicePixelRatio || 1);
      map.resize();
    }
    resizeOverlay();
    renderFrame(progress);
  }

  function seek(norm) {
    progress = Math.max(0, Math.min(1, norm));
    activeHaltStopIdx = -1;
    haltRemainingSec = 0;
    smoothedZoom = null;
    renderFrame(progress);
  }

  function updateConfig(newState) {
    state = newState;
    if (!map) return;

    if (activeEngine && typeof activeEngine.updateStyle === 'function') {
      activeEngine.updateStyle(map, state);
    }
    renderFrame(progress);
  }

  window.CameraLoop = {
    init,
    togglePlay,
    pause,
    replay,
    seek,
    updateConfig,
    startDeterministicExport,
    stepDeterministicFrame,
    finishDeterministicExport,
    getMapInstance: () => map,
    getOverlayCanvas: () => overlayCanvas,
    getLatestTelemetry: () => latestTelemetry
  };
})();
