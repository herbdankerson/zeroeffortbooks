async function refreshCurrentJob() {
    if (demoMode) { renderOverview(); renderTransactions(); return; }
    if (!currentJobId) return;
    const [jobRes, txRes] = await Promise.all([
      apiFetch(`/api/jobs/${currentJobId}`),
      apiFetch(`/api/jobs/${currentJobId}/transactions?only_review=${onlyReview ? 'true' : 'false'}`)
    ]);
    if (jobRes.ok) currentJobData = await jobRes.json();
    if (txRes.ok) currentTxns = (await txRes.json()).transactions || [];
    renderOverview();
    renderTransactions();
  }
