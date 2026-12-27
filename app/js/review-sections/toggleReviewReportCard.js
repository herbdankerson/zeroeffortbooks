window.toggleReviewReportCard = function(forceOpen) {
    const body = document.getElementById('ux-review-report-body');
    const btn = document.getElementById('ux-report-toggle-btn');
    if (!body) return;
    const isHidden = body.classList.contains('hidden');
    const open = (typeof forceOpen === 'boolean') ? forceOpen : isHidden;
    body.classList.toggle('hidden', !open);
    if (btn) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.innerHTML = open ? 'Hide Section Breakdown &#9652;' : 'Show Section Breakdown &#9662;';
    }
  };
