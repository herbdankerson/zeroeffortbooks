function renderReviewActive() {
    if (reviewViewMode === 'grouped') {
      renderVendorGroups();
    } else {
      renderTransactions();
    }
  }
