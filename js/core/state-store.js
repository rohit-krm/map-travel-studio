(function () {
  const VALID_STUDIOS = ['road', 'train', 'flight'];
  const VALID_RATIOS = ['9:16', '16:9', '1:1'];

  function getDefaultState(studioType) {
    const isFlight = studioType === 'flight';
    const isTrain = studioType === 'train';

    return {
      studioType,
      vehicleType: isFlight ? 'plane' : isTrain ? 'train' : 'car',
      start: {
        query: '',
        label: '',
        displayLabel: '',
        lat: null,
        lng: null
      },
      end: {
        query: 'Jaunpur, Uttar Pradesh',
        label: 'जौनपुर',
        displayLabel: 'जौनपुर',
        lat: 25.7464,
        lng: 82.6837,
        pinPhotoDataUrl: null
      },
      stops: [],
      ratio: '9:16',
      themeMode: 'auto', // 'auto' | 'day' | 'night'
      showLiveClock: true,
      journeyStartTime: '05:30', // HH:MM (24h)
      journeyEndTime: '07:45',   // HH:MM (24h)
      stopBehavior: 'slow',
      haltSeconds: 1.5,
      maxSpeed: isFlight ? 780 : isTrain ? 95 : 60,
      routeZoom: isFlight ? 6.5 : isTrain ? 13.0 : 14.0,
      tilt: isFlight ? 35 : 48,
      turnZoomIntensity: isFlight || isTrain ? 0 : 40,
      turnSlowIntensity: isFlight || isTrain ? 0 : 55,
      watermarkMode: 'off', // 'off' | 'date' | 'datetime'
      watermarkText: '',
      earthZoomIn: true,
      earthZoomOut: isFlight,
      pathColor: '#22c55e',
      borderColor: '#1e293b',
      totalDistanceKm: 0,
      routeCoords: []
    };
  }

  function getStorageKey(studioType) {
    return `mapstudio_pro_${studioType}_v1`;
  }

  function applyUrlOverrides(state) {
    try {
      const params = new URLSearchParams(window.location.search);
      const ratioParam = params.get('ratio');
      if (ratioParam && VALID_RATIOS.includes(ratioParam)) {
        state.ratio = ratioParam;
      }
      const vehicleParam = params.get('vehicle');
      if (vehicleParam && state.studioType === 'road') {
        state.vehicleType = vehicleParam;
      }
    } catch {
      // Ignore malformed query string
    }
    return state;
  }

  function load(studioType = 'road') {
    const safeType = VALID_STUDIOS.includes(studioType) ? studioType : 'road';
    const base = getDefaultState(safeType);

    try {
      const raw = localStorage.getItem(getStorageKey(safeType));
      if (raw) {
        const parsed = JSON.parse(raw);
        const merged = {
          ...base,
          ...parsed,
          studioType: safeType,
          start: { ...base.start, ...(parsed.start || {}) },
          end: { ...base.end, ...(parsed.end || {}), pinPhotoDataUrl: null },
          routeCoords: []
        };
        return applyUrlOverrides(merged);
      }
    } catch {
      // Fallback to clean default state
    }

    return applyUrlOverrides(base);
  }

  function save(state) {
    if (!state || !state.studioType) return;
    try {
      const serializable = {
        ...state,
        routeCoords: [],
        end: {
          ...state.end,
          pinPhotoDataUrl: null
        }
      };
      localStorage.setItem(getStorageKey(state.studioType), JSON.stringify(serializable));
    } catch {
      // Ignore storage quota errors
    }
  }

  function reset(studioType = 'road') {
    const safeType = VALID_STUDIOS.includes(studioType) ? studioType : 'road';
    try {
      localStorage.removeItem(getStorageKey(safeType));
    } catch {}
    return applyUrlOverrides(getDefaultState(safeType));
  }

  window.StateStore = {
    load,
    save,
    reset,
    getDefaultState
  };
})();
