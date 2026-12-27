function _resolveTourTarget(step) {
    for (const sel of step.selectors) {
      const el = document.querySelector(sel);
      if (!el) continue;
      if (el.classList.contains('hidden')) continue;
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) return el;
    }
    return document.getElementById(`panel-${step.tab}`) || document.querySelector('main');
  }
