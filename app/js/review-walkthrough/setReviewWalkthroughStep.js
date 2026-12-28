function setReviewWalkthroughStep(stepNum) {
  var n = Math.max(1, Math.min(5, Number(stepNum) || 1));
  _reviewWalkthroughStep = n;

  var pills = document.querySelectorAll('.wt-step-btn');
  for (var i = 0; i < pills.length; i++) {
    var s = Number(pills[i].getAttribute('data-step') || 0);
    pills[i].classList.toggle('is-active', s === n);
    pills[i].classList.toggle('is-done', s < n);
  }

  var meta = REVIEW_WALKTHROUGH_STEPS[n - 1] || REVIEW_WALKTHROUGH_STEPS[0];
  var titleEl = document.getElementById('wt-step-title');
  var descEl = document.getElementById('wt-step-desc');
  var counterEl = document.getElementById('wt-step-counter');
  if (titleEl) titleEl.textContent = 'Step ' + n + ' of 5: ' + meta.title;
  if (descEl) descEl.textContent = meta.desc;
  if (counterEl) counterEl.textContent = 'Step ' + n + ' / 5';

  var prevBtn = document.getElementById('wt-prev-btn');
  var nextBtn = document.getElementById('wt-next-btn');
  if (prevBtn) prevBtn.disabled = (n <= 1);
  if (nextBtn) {
    nextBtn.textContent = (n >= 5) ? 'Go to Exports →' : ('Next: ' + REVIEW_WALKTHROUGH_STEPS[n].title + ' →');
  }

  var step1Card = document.getElementById('wt-step1-card');
  var reportCard = document.getElementById('ux-review-report-card');
  var reportBody = document.getElementById('ux-review-report-body');
  var txnCard = document.getElementById('review-txns-card');
  var receiptsCard = document.getElementById('receipts-review-card');

  if (step1Card) step1Card.classList.toggle('hidden', n !== 1);
  if (reportCard) reportCard.classList.toggle('hidden', !(n === 2 || n === 4));
  if (txnCard) txnCard.classList.toggle('hidden', !(n === 3 || n === 5));
  if (receiptsCard) receiptsCard.classList.toggle('hidden', n !== 5);

  if (n === 1 && typeof updateReviewWalkthroughSummary === 'function') {
    updateReviewWalkthroughSummary();
  }
  if (n === 2) {
    if (reportBody) reportBody.classList.remove('hidden');
    if (typeof window.selectUxSection === 'function') window.selectUxSection('trips');
    if (typeof window.loadStructuredReviewReport === 'function') window.loadStructuredReviewReport();
  } else if (n === 3) {
    if (typeof setReviewViewMode === 'function') setReviewViewMode('grouped');
  } else if (n === 4) {
    if (reportBody) reportBody.classList.remove('hidden');
    if (typeof window.selectUxSection === 'function') window.selectUxSection('p2p_transfers');
    if (typeof window.loadStructuredReviewReport === 'function') window.loadStructuredReviewReport();
  } else if (n === 5) {
    if (typeof setReviewViewMode === 'function') setReviewViewMode('rows');
    if (typeof loadReceipts === 'function') loadReceipts();
  }
}
