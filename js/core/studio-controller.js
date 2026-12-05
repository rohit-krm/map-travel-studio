(function () {
  function initStudio({ studioType, engine }) {
    window.ActiveStudioEngine = engine;
    let appState = window.StateStore.load(studioType);

    const els = {
      setupScreen: document.getElementById('setup-screen'),
      previewScreen: document.getElementById('route-preview-screen'),
      studioScreen: document.getElementById('studio-screen'),
      startQuery: document.getElementById('start-query'),
      startLabel: document.getElementById('start-label'),
      startStatus: document.getElementById('start-coords-status'),
      btnPickStart: document.getElementById('btn-pick-start'),
      endQuery: document.getElementById('end-query'),
      endLabel: document.getElementById('end-label'),
      endStatus: document.getElementById('end-coords-status'),
      endPinPhotoInput: document.getElementById('end-pin-photo-input'),
      btnClearPinPhoto: document.getElementById('btn-clear-pin-photo'),
      endPhotoStatus: document.getElementById('end-photo-status'),
      btnCalcDistance: document.getElementById('btn-calc-distance'),
      btnPickEnd: document.getElementById('btn-pick-end'),
      distanceResult: document.getElementById('distance-result'),
      stopsSection: document.getElementById('stops-section'),
      aiMaxStops: document.getElementById('ai-max-stops'),
      btnAiStops: document.getElementById('btn-ai-stops'),
      btnPasteStops: document.getElementById('btn-paste-stops'),
      btnAddStop: document.getElementById('btn-add-stop'),
      haltSecondsWrap: document.getElementById('halt-seconds-wrap'),
      haltSeconds: document.getElementById('halt-seconds'),
      stopsContainer: document.getElementById('stops-container'),
      pasteModal: document.getElementById('paste-modal'),
      pasteTextarea: document.getElementById('paste-textarea'),
      btnCancelPaste: document.getElementById('btn-cancel-paste'),
      btnApplyPaste: document.getElementById('btn-apply-paste'),
      journeyStartTime: document.getElementById('journey-start-time'),
      journeyEndTime: document.getElementById('journey-end-time'),
      toggleLiveClock: document.getElementById('toggle-live-clock'),
      setupSpeed: document.getElementById('setup-speed'),
      setupSpeedVal: document.getElementById('setup-speed-val'),
      setupZoom: document.getElementById('setup-zoom'),
      setupZoomVal: document.getElementById('setup-zoom-val'),
      setupTilt: document.getElementById('setup-tilt'),
      setupTiltVal: document.getElementById('setup-tilt-val'),
      setupTurnZoom: document.getElementById('setup-turn-zoom'),
      setupTurnZoomVal: document.getElementById('setup-turn-zoom-val'),
      setupTurnSlow: document.getElementById('setup-turn-slow'),
      setupTurnSlowVal: document.getElementById('setup-turn-slow-val'),
      setupWmText: document.getElementById('setup-wm-text'),
      toggleEarthIn: document.getElementById('toggle-earth-in'),
      toggleEarthOut: document.getElementById('toggle-earth-out'),
      setupPathColor: document.getElementById('setup-path-color'),
      setupBorderColor: document.getElementById('setup-border-color'),
      btnLaunchStudio: document.getElementById('btn-launch-studio'),
      btnBackSetup: document.getElementById('btn-back-setup'),
      btnResetAll: document.getElementById('btn-reset-all'),
      studioHeading: document.getElementById('studio-route-heading'),
      videoFrame: document.getElementById('video-frame-container'),
      btnPlayPause: document.getElementById('btn-play-pause'),
      btnReplay: document.getElementById('btn-replay'),
      scrubber: document.getElementById('timeline-scrubber'),
      liveThemeMode: document.getElementById('live-theme-mode'),
      liveSpeed: document.getElementById('live-speed'),
      liveSpeedVal: document.getElementById('live-speed-val'),
      liveZoom: document.getElementById('live-zoom'),
      liveZoomVal: document.getElementById('live-zoom-val'),
      liveTilt: document.getElementById('live-tilt'),
      liveTiltVal: document.getElementById('live-tilt-val'),
      liveTurnZoom: document.getElementById('live-turn-zoom'),
      liveTurnZoomVal: document.getElementById('live-turn-zoom-val'),
      liveTurnSlow: document.getElementById('live-turn-slow'),
      liveTurnSlowVal: document.getElementById('live-turn-slow-val'),
      liveWmMode: document.getElementById('live-wm-mode'),
      liveWmText: document.getElementById('live-wm-text'),
      livePathColor: document.getElementById('live-path-color'),
      liveBorderColor: document.getElementById('live-border-color'),
      btnExportVideo: document.getElementById('btn-export-video'),
      toastBox: document.getElementById('toast-box')
    };

    function save() {
      window.StateStore.save(appState);
    }

    function showToast(msg, duration = 3200) {
      if (!els.toastBox) return;
      els.toastBox.textContent = msg;
      els.toastBox.classList.remove('hidden');
      clearTimeout(els.toastBox._timer);
      els.toastBox._timer = setTimeout(() => {
        els.toastBox.classList.add('hidden');
      }, duration);
    }

    function hydrateUI() {
      if (els.startQuery) els.startQuery.value = appState.start.query || '';
      if (els.startLabel) els.startLabel.value = appState.start.label || '';
      if (els.startStatus) {
        els.startStatus.textContent = appState.start.lat
          ? `${appState.start.lat.toFixed(5)}, ${appState.start.lng.toFixed(5)}`
          : 'Location not set';
      }

      if (els.endQuery) els.endQuery.value = appState.end.query || 'Jaunpur, Uttar Pradesh';
      if (els.endLabel) els.endLabel.value = appState.end.label || 'जौनपुर';
      if (els.endStatus) {
        els.endStatus.textContent = appState.end.lat
          ? `${appState.end.lat.toFixed(5)}, ${appState.end.lng.toFixed(5)}`
          : 'Location not set';
      }

      if (els.endPhotoStatus && els.btnClearPinPhoto) {
        if (appState.end.pinPhotoDataUrl) {
          els.endPhotoStatus.textContent = '🖼️ Photo Attached';
          els.btnClearPinPhoto.classList.remove('hidden');
        } else {
          els.endPhotoStatus.textContent = '';
          els.btnClearPinPhoto.classList.add('hidden');
        }
      }

      if (els.journeyStartTime) els.journeyStartTime.value = appState.journeyStartTime || '05:30';
      if (els.journeyEndTime) els.journeyEndTime.value = appState.journeyEndTime || '07:45';
      if (els.toggleLiveClock) els.toggleLiveClock.checked = appState.showLiveClock !== false;

      if (els.haltSeconds) els.haltSeconds.value = appState.haltSeconds || 1.5;
      if (els.haltSecondsWrap) {
        els.haltSecondsWrap.classList.toggle('hidden', appState.stopBehavior !== 'halt');
      }

      if (els.setupSpeed) {
        els.setupSpeed.value = appState.maxSpeed;
        els.setupSpeedVal.textContent = `${appState.maxSpeed} km/h`;
      }
      if (els.setupZoom) {
        els.setupZoom.value = appState.routeZoom;
        els.setupZoomVal.textContent = `${Number(appState.routeZoom).toFixed(1)}x`;
      }
      if (els.setupTilt) {
        els.setupTilt.value = appState.tilt;
        els.setupTiltVal.textContent = `${appState.tilt}°`;
      }
      if (els.setupTurnZoom) {
        els.setupTurnZoom.value = appState.turnZoomIntensity ?? 40;
        els.setupTurnZoomVal.textContent = `${appState.turnZoomIntensity ?? 40}%`;
      }
      if (els.setupTurnSlow) {
        els.setupTurnSlow.value = appState.turnSlowIntensity ?? 55;
        els.setupTurnSlowVal.textContent = `${appState.turnSlowIntensity ?? 55}%`;
      }

      if (els.setupWmText) els.setupWmText.value = appState.watermarkText || '';
      document.querySelectorAll('#watermark-mode-selector .seg-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.wmmode === (appState.watermarkMode || 'off'));
      });

      if (els.toggleEarthIn) els.toggleEarthIn.checked = !!appState.earthZoomIn;
      if (els.toggleEarthOut) els.toggleEarthOut.checked = !!appState.earthZoomOut;
      if (els.setupPathColor) els.setupPathColor.value = appState.pathColor;
      if (els.setupBorderColor) els.setupBorderColor.value = appState.borderColor;

      document.querySelectorAll('#vehicle-selector .seg-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.vehicle === appState.vehicleType);
      });
      document.querySelectorAll('#ratio-selector .seg-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.ratio === appState.ratio);
      });
      document.querySelectorAll('#theme-selector .seg-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.thememode === (appState.themeMode || 'auto'));
      });
      document.querySelectorAll('#stop-behavior-selector .seg-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.dataset.behavior === appState.stopBehavior);
      });

      renderStopsList();
    }

    // Destination Pin Photo
    if (els.endPinPhotoInput) {
      els.endPinPhotoInput.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          appState.end.pinPhotoDataUrl = reader.result;
          els.endPhotoStatus.textContent = '🖼️ Photo Attached';
          els.btnClearPinPhoto.classList.remove('hidden');
          showToast('Destination Pin Photo attached!');
        };
        reader.readAsDataURL(file);
      });
    }

    if (els.btnClearPinPhoto) {
      els.btnClearPinPhoto.addEventListener('click', () => {
        appState.end.pinPhotoDataUrl = null;
        els.endPinPhotoInput.value = '';
        els.endPhotoStatus.textContent = '';
        els.btnClearPinPhoto.classList.add('hidden');
      });
    }

    // Pin Picker Modal
    function handlePinConfirmed({ type, lat, lng, detectedName }) {
      const coordStr = `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      appState[type].lat = lat;
      appState[type].lng = lng;
      appState[type].query = coordStr;

      const inputEl = type === 'start' ? els.startQuery : els.endQuery;
      const labelEl = type === 'start' ? els.startLabel : els.endLabel;
      const statusEl = type === 'start' ? els.startStatus : els.endStatus;

      inputEl.value = coordStr;
      if (detectedName && !labelEl.value.trim()) {
        labelEl.value = detectedName;
        appState[type].label = detectedName;
      }
      statusEl.textContent = `Map Pin Locked: ${coordStr}`;

      save();
      showToast('Exact map pin selected!');
      if (appState.start.lat && appState.end.lat) {
        computeRouteAndDistance();
      }
    }

    if (els.btnPickStart) {
      els.btnPickStart.addEventListener('click', () => {
        window.LocationPicker.open('start', appState, handlePinConfirmed, showToast);
      });
    }
    if (els.btnPickEnd) {
      els.btnPickEnd.addEventListener('click', () => {
        window.LocationPicker.open('end', appState, handlePinConfirmed, showToast);
      });
    }

    async function resolveEndpoint(type) {
      const inputEl = type === 'start' ? els.startQuery : els.endQuery;
      const statusEl = type === 'start' ? els.startStatus : els.endStatus;
      const text = inputEl.value.trim();
      if (!text) return false;

      if (appState[type].lat && appState[type].lng && appState[type].query === text) {
        return true;
      }

      statusEl.textContent = 'Resolving location...';
      const found = await window.LocationPicker.findApproximateLocation(text);
      if (found) {
        appState[type].lat = found.lat;
        appState[type].lng = found.lng;
        appState[type].query = text;
        statusEl.textContent =
          found.source === 'approx'
            ? `Approx (${found.lat.toFixed(4)}, ${found.lng.toFixed(4)}) — सटीक के लिए Pick दबाएं`
            : `Exact Pin: ${found.lat.toFixed(5)}, ${found.lng.toFixed(5)}`;
        save();
        return true;
      }

      statusEl.textContent = 'Not found — कृपया 📍 Pick on Map से पिन लगाएं';
      showToast('सटीक स्थान के लिए 📍 Pick on Map का उपयोग करें या Google Maps लिंक पेस्ट करें');
      return false;
    }

    function bindCleanLocationInput(inputEl, statusEl, type) {
      if (!inputEl) return;
      inputEl.addEventListener('input', () => {
        const val = inputEl.value.trim();
        appState[type].query = val;
        appState[type].lat = null;
        appState[type].lng = null;
        statusEl.textContent = val ? 'Ready (Pick on Map या Calculate दबाएं)' : 'Location not set';
      });

      inputEl.addEventListener('paste', () => {
        setTimeout(() => {
          if (window.LocationPicker.isDirectLinkOrCoords(inputEl.value.trim())) {
            resolveEndpoint(type);
          }
        }, 30);
      });
    }

    bindCleanLocationInput(els.startQuery, els.startStatus, 'start');
    bindCleanLocationInput(els.endQuery, els.endStatus, 'end');

    // Stops Management
    function renderStopsList() {
      if (!els.stopsContainer) return;
      els.stopsContainer.innerHTML = '';
      (appState.stops || []).forEach((stop, idx) => {
        const row = document.createElement('div');
        row.className = 'stop-row';
        row.innerHTML = `
          <input type="text" placeholder="स्टॉप (1 शब्द हिंदी) — जैसे: सतहरिया" value="${stop.name || ''}" data-idx="${idx}" class="stop-name-input" />
          <input type="number" step="0.5" min="0.5" placeholder="गंतव्य से दूरी (km)" value="${stop.kmFromDest || ''}" data-idx="${idx}" class="stop-km-input" />
          <button type="button" class="btn-remove-stop" data-idx="${idx}">✕</button>
        `;
        els.stopsContainer.appendChild(row);
      });

      els.stopsContainer.querySelectorAll('.stop-name-input').forEach((inp) => {
        inp.addEventListener('input', (e) => {
          appState.stops[Number(e.target.dataset.idx)].name = e.target.value;
          save();
        });
      });

      els.stopsContainer.querySelectorAll('.stop-km-input').forEach((inp) => {
        inp.addEventListener('input', (e) => {
          appState.stops[Number(e.target.dataset.idx)].kmFromDest = parseFloat(e.target.value) || 0;
          save();
        });
      });

      els.stopsContainer.querySelectorAll('.btn-remove-stop').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          appState.stops.splice(Number(e.target.dataset.idx), 1);
          renderStopsList();
          save();
        });
      });
    }

    function parseAndApplyStopsTable(rawText) {
      if (!rawText || !rawText.trim()) return 0;
      const lines = rawText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
      const parsed = [];

      for (const line of lines) {
        if (/^(stop|name|place|स्टॉप)/i.test(line) && /(distance|km|दूरी)/i.test(line)) continue;
        let parts = line.split(/\t|\|/).map((s) => s.trim()).filter(Boolean);
        if (parts.length < 2) {
          const match = line.match(/^(.+?)[\s,\-–—:]+(\d+(?:\.\d+)?)\s*(?:km|किलोमीटर|किमी)?$/i);
          if (match) parts = [match[1].trim(), match[2]];
        }
        if (parts.length >= 2) {
          const name = parts[0].replace(/^[\d.)\-•]+\s*/, '').trim();
          const km = parseFloat(parts[1].replace(/[^\d.]/g, ''));
          if (name && !Number.isNaN(km)) parsed.push({ name, kmFromDest: km });
        }
      }

      if (parsed.length > 0) {
        appState.stops = parsed;
        renderStopsList();
        save();
        showToast(`${parsed.length} stops pasted from table!`);
      } else {
        showToast('No valid "Stop Name + Distance (km)" rows found');
      }
      return parsed.length;
    }

    if (els.btnPasteStops) {
      els.btnPasteStops.addEventListener('click', async () => {
        try {
          const clipText = await navigator.clipboard.readText();
          if (clipText && clipText.trim() && parseAndApplyStopsTable(clipText) > 0) return;
        } catch {}
        els.pasteTextarea.value = '';
        els.pasteModal.classList.remove('hidden');
        els.pasteTextarea.focus();
      });
    }

    if (els.btnCancelPaste) {
      els.btnCancelPaste.addEventListener('click', () => els.pasteModal.classList.add('hidden'));
    }
    if (els.btnApplyPaste) {
      els.btnApplyPaste.addEventListener('click', () => {
        parseAndApplyStopsTable(els.pasteTextarea.value);
        els.pasteModal.classList.add('hidden');
      });
    }

    async function ensureBothEndpointsResolved() {
      if (!els.startQuery.value.trim() || !els.endQuery.value.trim()) {
        showToast('कृपया Starting और Destination location दोनों भरें');
        return false;
      }
      const okStart = await resolveEndpoint('start');
      const okEnd = await resolveEndpoint('end');
      return okStart && okEnd;
    }

    async function computeRouteAndDistance() {
      if (!(await ensureBothEndpointsResolved())) return false;

      const startPt = [appState.start.lng, appState.start.lat];
      const endPt = [appState.end.lng, appState.end.lat];

      if (studioType === 'flight') {
        const line = turf.greatCircle(turf.point(startPt), turf.point(endPt), { npoints: 180 });
        appState.routeCoords = line.geometry.coordinates;
        appState.totalDistanceKm = turf.length(line, { units: 'kilometers' });
        els.distanceResult.textContent = `कुल हवाई दूरी: ${Math.round(appState.totalDistanceKm)} km`;
        save();
        return true;
      }

      const profile = appState.vehicleType === 'bike' ? 'bike' : 'driving';
      const url = `https://router.project-osrm.org/route/v1/${profile}/${startPt[0]},${startPt[1]};${endPt[0]},${endPt[1]}?overview=full&geometries=geojson`;

      try {
        els.distanceResult.textContent = 'Calculating...';
        const res = await fetch(url);
        const data = await res.json();
        if (data.routes && data.routes.length > 0) {
          appState.routeCoords = data.routes[0].geometry.coordinates;
          appState.totalDistanceKm = data.routes[0].distance / 1000;
          els.distanceResult.textContent = `कुल दूरी: ${Math.round(appState.totalDistanceKm)} km`;
          save();
          return true;
        }
      } catch {}

      const fallbackLine = turf.lineString([startPt, endPt]);
      appState.routeCoords = [startPt, endPt];
      appState.totalDistanceKm = turf.length(fallbackLine, { units: 'kilometers' });
      els.distanceResult.textContent = `कुल दूरी: ${Math.round(appState.totalDistanceKm)} km`;
      save();
      return true;
    }

    if (els.btnAiStops) {
      els.btnAiStops.addEventListener('click', async () => {
        if (studioType === 'flight') return;
        if (!(await computeRouteAndDistance())) return;

        const startName = appState.start.label.trim() || appState.start.query.split(',')[0] || 'Start';
        const endName = appState.end.label.trim() || appState.end.query.split(',')[0] || 'Jaunpur';
        const maxStops = Number(els.aiMaxStops.value) || 5;

        els.btnAiStops.disabled = true;
        const origText = els.btnAiStops.textContent;
        els.btnAiStops.textContent = '⏳ Searching...';

        try {
          const res = await fetch('/api/gemini-stops', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              startName,
              endName,
              startCoords: { lat: appState.start.lat, lng: appState.start.lng },
              endCoords: { lat: appState.end.lat, lng: appState.end.lng },
              mode: studioType === 'train' ? 'train' : 'car',
              totalDistanceKm: appState.totalDistanceKm,
              maxStops
            })
          });
          const data = await res.json();
          if (!res.ok) throw new Error(data.error || 'AI stops generation failed');

          const aiStops = data.stops || [];
          if (!aiStops.length) {
            showToast('इस रूट पर कोई प्रमुख स्टॉप नहीं मिला');
          } else {
            appState.stops = aiStops;
            renderStopsList();
            save();
            showToast(`✨ AI ने ${aiStops.length} हिंदी स्टॉप्स जोड़ दिए हैं!`);
          }
        } catch (err) {
          showToast(err.message || 'AI quota exceeded — अगले स्टेप में मैप पर क्लिक करके स्टॉप्स जोड़ें');
        } finally {
          els.btnAiStops.disabled = false;
          els.btnAiStops.textContent = origText;
        }
      });
    }

    // Form Bindings
    if (els.startLabel) {
      els.startLabel.addEventListener('input', () => {
        appState.start.label = els.startLabel.value;
        save();
      });
    }
    if (els.endLabel) {
      els.endLabel.addEventListener('input', () => {
        appState.end.label = els.endLabel.value;
        save();
      });
    }
    if (els.btnCalcDistance) els.btnCalcDistance.addEventListener('click', computeRouteAndDistance);
    if (els.btnAddStop) {
      els.btnAddStop.addEventListener('click', () => {
        appState.stops.push({ name: '', kmFromDest: '' });
        renderStopsList();
        save();
      });
    }

    document.querySelectorAll('#vehicle-selector .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#vehicle-selector .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        appState.vehicleType = btn.dataset.vehicle;
        save();
      });
    });

    document.querySelectorAll('#ratio-selector .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#ratio-selector .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        appState.ratio = btn.dataset.ratio;
        save();
      });
    });

    document.querySelectorAll('#theme-selector .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#theme-selector .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        appState.themeMode = btn.dataset.thememode;
        save();
      });
    });

    document.querySelectorAll('#stop-behavior-selector .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#stop-behavior-selector .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        appState.stopBehavior = btn.dataset.behavior;
        if (els.haltSecondsWrap) {
          els.haltSecondsWrap.classList.toggle('hidden', appState.stopBehavior !== 'halt');
        }
        save();
      });
    });

    document.querySelectorAll('#watermark-mode-selector .seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('#watermark-mode-selector .seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        appState.watermarkMode = btn.dataset.wmmode;
        save();
      });
    });

    if (els.journeyStartTime) {
      els.journeyStartTime.addEventListener('change', () => {
        appState.journeyStartTime = els.journeyStartTime.value;
        save();
      });
    }
    if (els.journeyEndTime) {
      els.journeyEndTime.addEventListener('change', () => {
        appState.journeyEndTime = els.journeyEndTime.value;
        save();
      });
    }
    if (els.toggleLiveClock) {
      els.toggleLiveClock.addEventListener('change', () => {
        appState.showLiveClock = els.toggleLiveClock.checked;
        save();
      });
    }
    if (els.setupWmText) {
      els.setupWmText.addEventListener('input', () => {
        appState.watermarkText = els.setupWmText.value;
        save();
      });
    }
    if (els.haltSeconds) {
      els.haltSeconds.addEventListener('input', () => {
        appState.haltSeconds = Math.max(0.5, Math.min(5, parseFloat(els.haltSeconds.value) || 1.5));
        save();
      });
    }
    if (els.setupSpeed) {
      els.setupSpeed.addEventListener('input', () => {
        appState.maxSpeed = Number(els.setupSpeed.value);
        els.setupSpeedVal.textContent = `${appState.maxSpeed} km/h`;
        save();
      });
    }
    if (els.setupZoom) {
      els.setupZoom.addEventListener('input', () => {
        appState.routeZoom = Number(els.setupZoom.value);
        els.setupZoomVal.textContent = `${appState.routeZoom.toFixed(1)}x`;
        save();
      });
    }
    if (els.setupTilt) {
      els.setupTilt.addEventListener('input', () => {
        appState.tilt = Number(els.setupTilt.value);
        els.setupTiltVal.textContent = `${appState.tilt}°`;
        save();
      });
    }
    if (els.setupTurnZoom) {
      els.setupTurnZoom.addEventListener('input', () => {
        appState.turnZoomIntensity = Number(els.setupTurnZoom.value);
        els.setupTurnZoomVal.textContent = `${appState.turnZoomIntensity}%`;
        save();
      });
    }
    if (els.setupTurnSlow) {
      els.setupTurnSlow.addEventListener('input', () => {
        appState.turnSlowIntensity = Number(els.setupTurnSlow.value);
        els.setupTurnSlowVal.textContent = `${appState.turnSlowIntensity}%`;
        save();
      });
    }
    if (els.toggleEarthIn) {
      els.toggleEarthIn.addEventListener('change', () => {
        appState.earthZoomIn = els.toggleEarthIn.checked;
        save();
      });
    }
    if (els.toggleEarthOut) {
      els.toggleEarthOut.addEventListener('change', () => {
        appState.earthZoomOut = els.toggleEarthOut.checked;
        save();
      });
    }
    if (els.setupPathColor) {
      els.setupPathColor.addEventListener('input', () => {
        appState.pathColor = els.setupPathColor.value;
        save();
      });
    }
    if (els.setupBorderColor) {
      els.setupBorderColor.addEventListener('input', () => {
        appState.borderColor = els.setupBorderColor.value;
        save();
      });
    }
    if (els.btnResetAll) {
      els.btnResetAll.addEventListener('click', () => {
        appState = window.StateStore.reset(studioType);
        hydrateUI();
        if (els.distanceResult) els.distanceResult.textContent = 'कुल दूरी: -- km';
        showToast('Settings reset to default');
      });
    }

    // Live Studio Sync & Export
    function syncLiveControlsToState() {
      if (els.liveSpeed) appState.maxSpeed = Number(els.liveSpeed.value) || appState.maxSpeed;
      if (els.liveZoom) appState.routeZoom = Number(els.liveZoom.value) || appState.routeZoom;
      if (els.liveTilt) appState.tilt = Number(els.liveTilt.value);
      if (els.liveTurnZoom) appState.turnZoomIntensity = Number(els.liveTurnZoom.value);
      if (els.liveTurnSlow) appState.turnSlowIntensity = Number(els.liveTurnSlow.value);
      if (els.liveThemeMode) appState.themeMode = els.liveThemeMode.value || 'auto';
      if (els.liveWmMode) appState.watermarkMode = els.liveWmMode.value || 'off';
      if (els.liveWmText) appState.watermarkText = els.liveWmText.value || '';
      if (els.livePathColor) appState.pathColor = els.livePathColor.value;
      if (els.liveBorderColor) appState.borderColor = els.liveBorderColor.value;
      save();
      if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
    }

    function launchVideoStudioWithState(confirmedState) {
      appState = confirmedState;
      renderStopsList();
      save();

      els.studioHeading.textContent = `${appState.start.displayLabel} → ${appState.end.displayLabel}`;
      els.videoFrame.className = 'video-frame';
      if (appState.ratio === '9:16') els.videoFrame.classList.add('ratio-9-16');
      else if (appState.ratio === '16:9') els.videoFrame.classList.add('ratio-16-9');
      else els.videoFrame.classList.add('ratio-1-1');

      if (els.liveThemeMode) els.liveThemeMode.value = appState.themeMode || 'auto';
      if (els.liveSpeed) {
        els.liveSpeed.value = appState.maxSpeed;
        els.liveSpeedVal.textContent = appState.maxSpeed;
      }
      if (els.liveZoom) {
        els.liveZoom.value = appState.routeZoom;
        els.liveZoomVal.textContent = Number(appState.routeZoom).toFixed(1);
      }
      if (els.liveTilt) {
        els.liveTilt.value = appState.tilt;
        els.liveTiltVal.textContent = `${appState.tilt}°`;
      }
      if (els.liveTurnZoom) {
        els.liveTurnZoom.value = appState.turnZoomIntensity ?? 40;
        els.liveTurnZoomVal.textContent = `${appState.turnZoomIntensity ?? 40}%`;
      }
      if (els.liveTurnSlow) {
        els.liveTurnSlow.value = appState.turnSlowIntensity ?? 55;
        els.liveTurnSlowVal.textContent = `${appState.turnSlowIntensity ?? 55}%`;
      }
      if (els.liveWmMode) els.liveWmMode.value = appState.watermarkMode || 'off';
      if (els.liveWmText) els.liveWmText.value = appState.watermarkText || '';
      if (els.livePathColor) els.livePathColor.value = appState.pathColor;
      if (els.liveBorderColor) els.liveBorderColor.value = appState.borderColor;

      els.setupScreen.classList.add('hidden');
      if (els.previewScreen) els.previewScreen.classList.add('hidden');
      els.studioScreen.classList.remove('hidden');

      if (window.CameraLoop) {
        window.CameraLoop.init(appState, engine);
      }
    }

    if (els.btnLaunchStudio) {
      els.btnLaunchStudio.addEventListener('click', async () => {
        const origLabel = els.btnLaunchStudio.textContent;
        els.btnLaunchStudio.disabled = true;
        els.btnLaunchStudio.textContent = 'Loading Route Map...';

        const ok = await ensureBothEndpointsResolved();
        els.btnLaunchStudio.disabled = false;
        els.btnLaunchStudio.textContent = origLabel;
        if (!ok) return;

        appState.start.displayLabel =
          appState.start.label.trim() || appState.start.query.split(',')[0] || 'Start';
        appState.end.displayLabel =
          appState.end.label.trim() || appState.end.query.split(',')[0] || 'जौनपुर';

        els.setupScreen.classList.add('hidden');
        if (window.RoutePreview && studioType !== 'flight') {
          window.RoutePreview.open(appState, (confirmedState) =>
            launchVideoStudioWithState(confirmedState)
          );
        } else {
          await computeRouteAndDistance();
          launchVideoStudioWithState(appState);
        }
      });
    }

    if (els.btnBackSetup) {
      els.btnBackSetup.addEventListener('click', () => {
        if (window.CameraLoop) window.CameraLoop.pause();
        els.studioScreen.classList.add('hidden');
        if (window.RoutePreview && studioType !== 'flight') {
          window.RoutePreview.open(appState, (confirmedState) =>
            launchVideoStudioWithState(confirmedState)
          );
        } else {
          els.setupScreen.classList.remove('hidden');
        }
      });
    }

    if (els.btnPlayPause) {
      els.btnPlayPause.addEventListener('click', () => {
        if (!window.CameraLoop) return;
        const isPlaying = window.CameraLoop.togglePlay();
        els.btnPlayPause.textContent = isPlaying ? '❚❚' : '▶';
      });
    }

    if (els.btnReplay) {
      els.btnReplay.addEventListener('click', () => {
        if (!window.CameraLoop) return;
        syncLiveControlsToState();
        window.CameraLoop.replay();
        els.btnPlayPause.textContent = '❚❚';
      });
    }

    if (els.scrubber) {
      els.scrubber.addEventListener('input', () => {
        if (!window.CameraLoop) return;
        window.CameraLoop.seek(Number(els.scrubber.value) / 1000);
      });
    }

    if (els.liveThemeMode) {
      els.liveThemeMode.addEventListener('change', () => {
        appState.themeMode = els.liveThemeMode.value;
        save();
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.liveSpeed) {
      els.liveSpeed.addEventListener('input', () => {
        appState.maxSpeed = Number(els.liveSpeed.value);
        els.liveSpeedVal.textContent = appState.maxSpeed;
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.liveZoom) {
      els.liveZoom.addEventListener('input', () => {
        appState.routeZoom = Number(els.liveZoom.value);
        els.liveZoomVal.textContent = appState.routeZoom.toFixed(1);
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.liveTilt) {
      els.liveTilt.addEventListener('input', () => {
        appState.tilt = Number(els.liveTilt.value);
        els.liveTiltVal.textContent = `${appState.tilt}°`;
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.liveTurnZoom) {
      els.liveTurnZoom.addEventListener('input', () => {
        appState.turnZoomIntensity = Number(els.liveTurnZoom.value);
        els.liveTurnZoomVal.textContent = `${appState.turnZoomIntensity}%`;
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.liveTurnSlow) {
      els.liveTurnSlow.addEventListener('input', () => {
        appState.turnSlowIntensity = Number(els.liveTurnSlow.value);
        els.liveTurnSlowVal.textContent = `${appState.turnSlowIntensity}%`;
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.liveWmMode) {
      els.liveWmMode.addEventListener('change', () => {
        appState.watermarkMode = els.liveWmMode.value;
        save();
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.liveWmText) {
      els.liveWmText.addEventListener('input', () => {
        appState.watermarkText = els.liveWmText.value;
        save();
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.livePathColor) {
      els.livePathColor.addEventListener('input', () => {
        appState.pathColor = els.livePathColor.value;
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.liveBorderColor) {
      els.liveBorderColor.addEventListener('input', () => {
        appState.borderColor = els.liveBorderColor.value;
        if (window.CameraLoop) window.CameraLoop.updateConfig(appState);
      });
    }

    if (els.btnExportVideo) {
      els.btnExportVideo.addEventListener('click', () => {
        syncLiveControlsToState();
        if (window.VideoExporter) window.VideoExporter.startExport(appState);
      });
    }

    hydrateUI();
  }

  window.StudioController = {
    initStudio
  };
})();
