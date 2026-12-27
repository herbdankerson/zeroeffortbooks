  /* =====================================================================
     Interactive First-Login Spotlight Walkthrough (zero external deps)
     ===================================================================== */
  const ZEB_TOUR_STORAGE_KEY = 'zeb_onboarding_tour_completed';
  const ZEB_TOUR_STEPS = [
    {
      tab: 'overview',
      selectors: ['#onboarding-card', '.kpi-grid'],
      title: 'Welcome to your bookkeeping workspace',
      body: 'Track net activity, extracted transactions, and balance tie-out at a glance. Everything stays strictly bookkeeping-only with AES-encrypted statement storage.'
    },
    {
      tab: 'uploads',
      selectors: ['#dropzone', '#cloud-import-row'],
      title: 'Upload PDFs, receipts, or cloud files',
      body: 'Drag and drop bank/card/Cash App PDFs or receipt photos (JPG, PNG, WebP, HEIC), or import straight from Google Drive Picker (drive.file) and Dropbox Chooser. Files are encrypted on arrival.'
    },
    {
      tab: 'billing',
      selectors: ['#pending-approvals', '#billing-plan-card'],
      title: 'Approve charges & manage your plan',
      body: 'Review stacked pending charges and click Approve with your own hand — AI assistants can never trigger billing changes. Switch between Pay-As-You-Go ($10 first / $6 repeat) and Annual ($59/account/yr).'
    },
    {
      tab: 'review',
      selectors: ['#txns-tbody select', '#panel-review .table-wrap'],
      title: 'Review categories & balance tie-out',
      body: 'Approve items, recategorize flagged vendors, and check running balance verification. Every vendor choice saves a merchant rule so future statements categorize automatically.'
    },
    {
      tab: 'review',
      selectors: ['#approve-format-btn', '#approve-all-ocr-btn'],
      title: 'Approve bank layouts & OCR lines',
      body: 'When a new bank layout appears, click Approve & Save Format so future uploads run with zero AI calls. Use Approve All OCR to clear checked receipt lines in one click.'
    },
    {
      tab: 'exports',
      selectors: ['#panel-exports .export-grid'],
      title: 'All 5 export formats + full JSON backup',
      body: 'Download Excel (.xlsx), QuickBooks (.qbo), CSV (.csv), TSV (.tsv), or structured JSON (.json), plus your Full Account Data Export (.json) right below — all consolidated on Exports.'
    },
    {
      tab: 'exports',
      selectors: ['#purge-btn'],
      title: 'Approve tax year & shred raw PDFs',
      body: 'Once your exports check out, cryptographically overwrite and permanently delete all encrypted PDFs stored in your vault for the selected tax year.'
    },
    {
      tab: 'mcp',
      selectors: ['#mcp-cloud-storage-card'],
      title: 'MCP, cloud pickers & local folder sync',
      body: 'Connect Google Drive or Dropbox, copy the hosted read-only Client MCP URL (mcp.zeroeffortbooks.com/mcp), view or revoke connected AI clients, sync an Approved Local Folder in-browser, or use WebMCP.'
    },
    {
      tab: 'account',
      selectors: ['#account-data-actions'],
      title: 'Danger Zone & Replay Tour',
      body: 'Destructive controls (shredding all PDFs or permanently deleting your account) stay isolated in the Danger Zone. Click Replay Tour in the top bar anytime to run this guide again.'
    }
  ];

  let _tourActive = false;
  let _tourIdx = 0;
  let _tourPrevFocus = null;
  let _tourRepositionTimer = null;

  function _tourReducedMotion() {
    return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  }

  function _tourIsCompleted() {
    if (!demoMode && clientProfile) {
      return !!(clientProfile.preferences && clientProfile.preferences.onboarding_tour_completed === true);
    }
    try { return localStorage.getItem(ZEB_TOUR_STORAGE_KEY) === 'true'; } catch (_) { return false; }
  }

  async function _persistTourCompleted() {
    if (demoMode) {
      try { localStorage.setItem(ZEB_TOUR_STORAGE_KEY, 'true'); } catch (_) {}
      return;
    }
    if (!clientProfile) return;
    const mergedPrefs = Object.assign({}, clientProfile.preferences || {}, { onboarding_tour_completed: true });
    clientProfile.preferences = mergedPrefs;
    try {
      const res = await apiFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: mergedPrefs })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.client) clientProfile = data.client;
      }
    } catch (_) {}
  }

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

  function maybeAutoStartTour() {
    if (demoMode) return;
    if (!_tourIsCompleted()) {
      setTimeout(() => startOnboardingTour(false), 350);
    }
  }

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
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', wireTourEvents);
  else wireTourEvents();

