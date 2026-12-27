function wireTourEvents() {
    if (window._zebTourWired) return;
    window._zebTourWired = true;
    const back = document.getElementById('zeb-tour-back');
    const next = document.getElementById('zeb-tour-next');
    const skip = document.getElementById('zeb-tour-skip');
    const closeX = document.getElementById('zeb-tour-close');
    const catcher = document.getElementById('zeb-tour-catcher');

    if (back) back.addEventListener('click', () => { if (_tourIdx > 0) _renderTourStep(_tourIdx - 1); });
    if (next) next.addEventListener('click', () => {
      if (_tourIdx < ZEB_TOUR_STEPS.length - 1) _renderTourStep(_tourIdx + 1);
      else endOnboardingTour(true);
    });
    if (skip) skip.addEventListener('click', () => endOnboardingTour(true));
    if (closeX) closeX.addEventListener('click', () => endOnboardingTour(true));
    if (catcher) catcher.addEventListener('click', () => endOnboardingTour(true));

    window.addEventListener('resize', () => { if (_tourActive) _positionTour(); });
    window.addEventListener('scroll', () => { if (_tourActive) _positionTour(); }, { passive: true });
    document.addEventListener('keydown', (e) => {
      if (!_tourActive) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        endOnboardingTour(true);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (_tourIdx < ZEB_TOUR_STEPS.length - 1) _renderTourStep(_tourIdx + 1);
        else endOnboardingTour(true);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        if (_tourIdx > 0) _renderTourStep(_tourIdx - 1);
      } else if (e.key === 'Enter' && document.activeElement === document.getElementById('zeb-tour-tooltip')) {
        e.preventDefault();
        if (_tourIdx < ZEB_TOUR_STEPS.length - 1) _renderTourStep(_tourIdx + 1);
        else endOnboardingTour(true);
      }
    });
  }
