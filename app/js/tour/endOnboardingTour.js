function endOnboardingTour(markDone = true) {
    if (!_tourActive) return;
    _tourActive = false;
    clearTimeout(_tourRepositionTimer);
    const layer = document.getElementById('zeb-tour-layer');
    if (layer) layer.hidden = true;
    if (markDone) _persistTourCompleted();
    if (_tourPrevFocus && typeof _tourPrevFocus.focus === 'function') {
      try { _tourPrevFocus.focus({ preventScroll: true }); } catch (_) {}
    }
    _tourPrevFocus = null;
  }
