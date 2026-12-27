function togglePendingSelection(jobId, checked) {
    if (checked) _selectedPendingIds.add(jobId);
    else _selectedPendingIds.delete(jobId);
    _updatePendingSelectionUi();
  }
