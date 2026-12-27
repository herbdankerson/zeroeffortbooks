function _onScopeChange(idx) {
    const sel = document.getElementById(`vg-scope-${idx}`);
    const dWrap = document.getElementById(`vg-dates-${idx}`);
    const cWrap = document.getElementById(`vg-city-${idx}`);
    if (!sel) return;
    const v = sel.value;
    if (dWrap) dWrap.style.display = (v === 'date_range') ? 'inline-flex' : 'none';
    if (cWrap) cWrap.style.display = (v === 'in_city' || v === 'outside_city') ? 'inline-flex' : 'none';
  }
