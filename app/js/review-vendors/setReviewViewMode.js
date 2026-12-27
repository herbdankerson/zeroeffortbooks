function setReviewViewMode(mode) {
    reviewViewMode = (mode === 'rows') ? 'rows' : 'grouped';
    const gBtn = document.getElementById('view-grouped-btn');
    const rBtn = document.getElementById('view-rows-btn');
    const gWrap = document.getElementById('vendor-groups-container');
    const gSum = document.getElementById('vendor-groups-summary');
    const rWrap = document.getElementById('rows-table-wrap');
    if (gBtn) gBtn.className = reviewViewMode === 'grouped' ? 'seg-btn is-active' : 'seg-btn';
    if (rBtn) rBtn.className = reviewViewMode === 'rows' ? 'seg-btn is-active' : 'seg-btn';
    if (gWrap) gWrap.classList.toggle('hidden', reviewViewMode !== 'grouped');
    if (gSum) gSum.classList.toggle('hidden', reviewViewMode !== 'grouped');
    if (rWrap) rWrap.classList.toggle('hidden', reviewViewMode !== 'rows');
    if (reviewViewMode === 'grouped') {
      const _tb = document.getElementById('txns-tbody');
      if (_tb) _tb.innerHTML = '';
      const _tp = document.getElementById('txns-pager');
      if (_tp) _tp.innerHTML = '';
    }
    renderReviewActive();
  }
