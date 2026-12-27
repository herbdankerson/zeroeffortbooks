window.loadStructuredReviewReport = async function() {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    const sub = document.getElementById('ux-review-report-sub');
    if (sub) sub.textContent = 'Loading structured review report…';
    try {
      const q = (typeof currentJobId !== 'undefined' && currentJobId) ? `?job_id=${encodeURIComponent(currentJobId)}` : '';
      const res = await apiFetch('/api/review/report' + q);
      if (!res || !res.ok) { if (sub) sub.textContent = 'Unable to load report.'; return; }
      uxReportData = await res.json();
      const s = uxReportData.summary || {};
      const secs = uxReportData.sections || {};
      if (sub) sub.textContent = `${Number(s.total_txns || 0).toLocaleString()} txns · ${Number(s.needs_review_count || 0).toLocaleString()} needs review · ${Number(s.internal_transfer_count || 0).toLocaleString()} internal transfers · ${Number(s.confirmed_count || 0).toLocaleString()} approved`;
      const cards = [
        {key:'trips', title:'Auto-Detected Trips', count:(secs.trips||{}).count||0, sub:'Out-of-state clusters'},
        {key:'p2p_transfers', title:'P2P & Transfers', count:(secs.p2p_transfers||{}).count||0, sub:'Label counterparties'},
        {key:'duplicates', title:'Duplicates', count:(secs.duplicates||{}).count||0, sub:'Exact match groups'},
        {key:'recurring', title:'Recurring Bills', count:(secs.recurring||{}).count||0, sub:'3+ months active'},
        {key:'fees_atm_refunds', title:'Fees / ATM / Refunds', count:(secs.fees_atm_refunds||{}).count||0, sub:'Bank & hold items'},
        {key:'ambiguous', title:'Low-Conf / Ambiguous', count:(secs.ambiguous||{}).count||0, sub:'Needs confirmation'},
      ];
      document.getElementById('ux-sec-cards').innerHTML = cards.map(c =>
        `<button type="button" class="ux-sec-card ${uxActiveSection===c.key?'active':''}" onclick="selectUxSection('${c.key}')">
          <div class="ux-sec-title">${esc(c.title)}</div>
          <div class="ux-sec-count">${c.count}</div>
          <div class="ux-sec-sub">${esc(c.sub)}</div>
        </button>`
      ).join('');
      renderUxSectionDetail();
    } catch (e) {
      if (sub) sub.textContent = 'Error loading review report.';
    }
  };
