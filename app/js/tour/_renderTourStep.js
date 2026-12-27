function _renderTourStep(idx) {
    _tourIdx = Math.max(0, Math.min(ZEB_TOUR_STEPS.length - 1, idx));
    const step = ZEB_TOUR_STEPS[_tourIdx];
    switchTab(step.tab);

    document.getElementById('zeb-tour-step').textContent = `Step ${_tourIdx + 1} of ${ZEB_TOUR_STEPS.length}`;
    document.getElementById('zeb-tour-title').textContent = step.title;
    document.getElementById('zeb-tour-body').textContent = step.body;

    const backBtn = document.getElementById('zeb-tour-back');
    const nextBtn = document.getElementById('zeb-tour-next');
    backBtn.style.visibility = _tourIdx === 0 ? 'hidden' : 'visible';
    nextBtn.textContent = _tourIdx === ZEB_TOUR_STEPS.length - 1 ? 'Done' : 'Next';

    const dots = document.getElementById('zeb-tour-dots');
    dots.innerHTML = ZEB_TOUR_STEPS.map((_, i) =>
      `<span class="zeb-tour-dot${i === _tourIdx ? ' active' : (i < _tourIdx ? ' done' : '')}"></span>`
    ).join('');

    const target = _resolveTourTarget(step);
    if (target && target.scrollIntoView) {
      target.scrollIntoView({
        behavior: _tourReducedMotion() ? 'auto' : 'smooth',
        block: 'center',
        inline: 'nearest'
      });
    }

    // Reposition twice so smooth scroll & tab layout settle cleanly
    requestAnimationFrame(() => _positionTour());
    clearTimeout(_tourRepositionTimer);
    _tourRepositionTimer = setTimeout(_positionTour, _tourReducedMotion() ? 20 : 280);
  }
