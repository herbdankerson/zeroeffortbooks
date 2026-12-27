function startOnboardingTour(manual = false) {
    const appView = document.getElementById('app-view');
    if (!appView || appView.classList.contains('hidden')) return;
    if (!manual && _tourIsCompleted()) return;

    _tourPrevFocus = document.activeElement;
    wireTourEvents();
    _tourActive = true;
    const layer = document.getElementById('zeb-tour-layer');
    layer.hidden = false;
    _renderTourStep(0);
    setTimeout(() => {
      const tip = document.getElementById('zeb-tour-tooltip');
      if (tip) tip.focus({ preventScroll: true });
    }, 60);
  }
