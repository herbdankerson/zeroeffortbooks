async function setTxnFilter(reviewOnly) {
    onlyReview = reviewOnly;
    document.getElementById('filter-review-btn').className = `seg-btn${onlyReview ? ' is-active' : ''}`;
    document.getElementById('filter-all-btn').className = `seg-btn${!onlyReview ? ' is-active' : ''}`;
    if (!demoMode && currentJobId) {
      const res = await apiFetch(`/api/jobs/${currentJobId}/transactions?only_review=${onlyReview ? 'true' : 'false'}`);
      if (res.ok) currentTxns = (await res.json()).transactions || [];
    }
    renderTransactions();
  }
