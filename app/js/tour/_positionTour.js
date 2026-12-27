function _positionTour() {
    if (!_tourActive) return;
    const step = ZEB_TOUR_STEPS[_tourIdx];
    const target = _resolveTourTarget(step);
    const spot = document.getElementById('zeb-tour-spotlight');
    const tip = document.getElementById('zeb-tour-tooltip');
    if (!target || !spot || !tip) return;

    const r = target.getBoundingClientRect();
    const pad = 6;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const isNarrow = vw <= 640;

    // Spotlight rect clamped nicely to viewport
    const sx = Math.max(4, r.left - pad);
    const sy = Math.max(4, r.top - pad);
    const sw = Math.min(vw - 8 - sx, Math.max(24, r.width + pad * 2));
    const sh = Math.min(vh - 8 - sy, Math.max(24, r.height + pad * 2));
    spot.style.left = `${Math.round(sx)}px`;
    spot.style.top = `${Math.round(sy)}px`;
    spot.style.width = `${Math.round(sw)}px`;
    spot.style.height = `${Math.round(sh)}px`;
    spot.style.opacity = '1';

    // Measure tooltip after content is set
    const tipRect = tip.getBoundingClientRect();
    const tw = tipRect.width || Math.min(356, vw - 24);
    const th = tipRect.height || 185;
    const gap = 14;
    const margin = 12;

    let tx, ty;
    if (isNarrow) {
      // Mobile: center horizontally and anchor above or below target without clipping
      tx = Math.max(margin, Math.round((vw - tw) / 2));
      const spaceBelow = vh - (sy + sh) - margin;
      const spaceAbove = sy - margin;
      if (spaceBelow >= th + gap) {
        ty = sy + sh + gap;
      } else if (spaceAbove >= th + gap) {
        ty = sy - th - gap;
      } else {
        ty = Math.max(margin, vh - th - margin);
      }
    } else {
      // Desktop: prefer below, then above, then right, then left, always clamped inside viewport
      const centerX = sx + sw / 2 - tw / 2;
      if (vh - (sy + sh) >= th + gap + margin) {
        ty = sy + sh + gap;
        tx = centerX;
      } else if (sy >= th + gap + margin) {
        ty = sy - th - gap;
        tx = centerX;
      } else if (vw - (sx + sw) >= tw + gap + margin) {
        tx = sx + sw + gap;
        ty = sy + sh / 2 - th / 2;
      } else if (sx >= tw + gap + margin) {
        tx = sx - tw - gap;
        ty = sy + sh / 2 - th / 2;
      } else {
        tx = vw - tw - margin;
        ty = vh - th - margin;
      }
      tx = Math.max(margin, Math.min(vw - tw - margin, Math.round(tx)));
      ty = Math.max(margin, Math.min(vh - th - margin, Math.round(ty)));
    }

    tip.style.left = `${Math.round(tx)}px`;
    tip.style.top = `${Math.round(ty)}px`;
    tip.style.opacity = '1';
  }
