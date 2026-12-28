function updateReviewWalkthroughSummary() {
  var el = document.getElementById('wt-step1-stats');
  if (!el) return;
  var total = (typeof currentTxns !== 'undefined' && Array.isArray(currentTxns)) ? currentTxns.length : 0;
  var needRev = 0;
  var acctCount = (typeof currentJobData !== 'undefined' && currentJobData && Array.isArray(currentJobData.accounts)) ? currentJobData.accounts.length : 0;
  if (typeof currentTxns !== 'undefined' && Array.isArray(currentTxns)) {
    for (var i = 0; i < currentTxns.length; i++) {
      if (currentTxns[i] && currentTxns[i].needs_review) needRev++;
    }
  }
  el.innerHTML =
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:10px;">' +
    '<div style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:10px;padding:12px;"><div style="font-size:11.5px;color:#526277;font-weight:600;text-transform:uppercase;">Detected Accounts</div><div style="font-size:20px;font-weight:700;color:#0B1B34;margin-top:2px;">' + acctCount + '</div></div>' +
    '<div style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:10px;padding:12px;"><div style="font-size:11.5px;color:#526277;font-weight:600;text-transform:uppercase;">Loaded Transactions</div><div style="font-size:20px;font-weight:700;color:#0B1B34;margin-top:2px;">' + total.toLocaleString() + '</div></div>' +
    '<div style="background:#EEF4FF;border:1px solid #BFDBFE;border-radius:10px;padding:12px;"><div style="font-size:11.5px;color:#1D5BFF;font-weight:600;text-transform:uppercase;">Needs Review</div><div style="font-size:20px;font-weight:700;color:#0B1B34;margin-top:2px;">' + needRev.toLocaleString() + '</div></div>' +
    '</div>';
}
