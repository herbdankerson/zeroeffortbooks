function toggleSelectAllPending(checked) {
    _selectedPendingIds.clear();
    if (checked) _pendingApprovals.forEach(a => _selectedPendingIds.add(a.job_id));
    document.querySelectorAll('.pending-job-cb').forEach(cb => { cb.checked = checked; });
    _updatePendingSelectionUi();
  }
