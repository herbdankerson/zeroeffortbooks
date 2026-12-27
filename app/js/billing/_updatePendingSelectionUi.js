function _updatePendingSelectionUi() {
    const btn = document.getElementById('pending-approve-btn');
    const selAll = document.getElementById('pending-select-all');
    let total = 0;
    let count = 0;
    _pendingApprovals.forEach(a => {
      if (_selectedPendingIds.has(a.job_id)) {
        total += Number(a.quoted_cents || 0);
        count += 1;
      }
    });
    if (btn) {
      btn.disabled = count === 0;
      btn.textContent = count > 0
        ? `Approve & Pay ${count > 1 ? count + ' items ' : ''}(${fmtMoney(total)})`
        : 'Approve & Pay ($0.00)';
    }
    if (selAll) {
      selAll.checked = _pendingApprovals.length > 0 && count === _pendingApprovals.length;
      selAll.indeterminate = count > 0 && count < _pendingApprovals.length;
    }
  }
