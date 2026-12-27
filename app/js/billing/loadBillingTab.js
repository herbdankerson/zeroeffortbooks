async function loadBillingTab() {
    const badge = document.getElementById('billing-mode-badge');
    const autoBadge = document.getElementById('billing-autobill-badge');
    const paymodeBadge = document.getElementById('billing-paymode-badge');
    const paymodeNote = document.getElementById('billing-paymode-note');
    const histEl = document.getElementById('billing-history-list');

    if (demoMode) {
      const requestedPlan = consumeTargetPlan();
      if (requestedPlan === 'payg') document.getElementById('bm-radio-payg').checked = true;
      else document.getElementById('bm-radio-annual').checked = true;
      onBillingModeUiChange();
      if (badge) badge.textContent = 'Demo Preview';
      document.getElementById('bp-paid-years').textContent = '2026 (demo)';
      document.getElementById('bp-accts-count').textContent = '1';
      document.getElementById('bp-stmts-count').textContent = '3';
      document.getElementById('bp-receipts').textContent = '0 / 0';
      if (histEl) histEl.innerHTML = '<p style="margin:0;">Sample workspace — sign in to manage your real plan and billing history.</p>';
      await loadPendingApprovals();
      return;
    }

    try {
      const res = await apiFetch('/api/me/billing');
      if (!res.ok) return;
      const d = await res.json();
      const ent = d.entitlement || {};
      const mode = (ent.billing_mode || 'free').toLowerCase();
      if (mode === 'annual') {
        document.getElementById('bm-radio-annual').checked = true;
        if (badge) { badge.textContent = ent.active ? 'Annual (Active)' : 'Annual (Unpaid)'; badge.className = ent.active ? 'badge badge-teal' : 'badge badge-amber'; }
      } else if (mode === 'payg') {
        document.getElementById('bm-radio-payg').checked = true;
        if (badge) { badge.textContent = ent.active ? 'Pay-As-You-Go (Active)' : 'Pay-As-You-Go (Selected)'; badge.className = ent.active ? 'badge badge-teal' : 'badge badge-blue'; }
      } else {
        document.getElementById('bm-radio-payg').checked = true;
        if (badge) { badge.textContent = 'Free Preview'; badge.className = 'badge badge-slate'; }
      }
      const requestedPlan = consumeTargetPlan();
      if (requestedPlan === 'annual') {
        document.getElementById('bm-radio-annual').checked = true;
      } else if (requestedPlan === 'payg') {
        document.getElementById('bm-radio-payg').checked = true;
      }
      onBillingModeUiChange();

      if (autoBadge) autoBadge.textContent = ent.auto_bill_monthly ? 'Auto-bill monthly: On' : 'Auto-bill monthly: Off';
      const isLive = (d.payment_mode || ent.payment_mode) === 'live';
      if (paymodeBadge) {
        paymodeBadge.textContent = isLive ? 'Live Square' : 'Sandbox';
        paymodeBadge.className = isLive ? 'badge badge-teal' : 'badge badge-amber';
      }
      if (paymodeNote && isLive) {
        paymodeNote.textContent = 'Square Checkout is live. You only pay when you explicitly confirm a statement charge or annual account/year.';
      }

      const paidYears = ent.paid_years || [];
      document.getElementById('bp-paid-years').textContent = paidYears.length ? paidYears.join(', ') : 'None yet';
      document.getElementById('bp-accts-count').textContent = String((d.billed_accounts || []).length);
      document.getElementById('bp-stmts-count').textContent = String((d.billed_statement_periods || []).length);
      document.getElementById('bp-receipts').textContent = `${ent.receipts_billed || 0} / ${ent.receipts_remaining || 0}`;

      const periods = d.billed_statement_periods || [];
      const history = d.payment_history || [];
      if (!periods.length && !history.length) {
        histEl.innerHTML = '<p style="margin:0;">No charges or billed statement periods recorded yet.</p>';
      } else {
        const rows = [];
        history.slice(0, 10).forEach(h => {
          const dt = (h.created_at || '').slice(0, 10);
          const det = h.details || {};
          const lbl = h.event_type === 'payment_activated'
            ? `Payment activated (${escHtml(det.plan_tier || 'plan')}) — ${fmtMoney(det.amount_cents || 0)}`
            : `Plan selected: ${escHtml(det.billing_mode || 'plan')} (est. ${fmtMoney(det.estimated_cents || 0)})`;
          rows.push(`<div style="padding:8px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:12px;"><span>${lbl}</span><span style="color:var(--muted);font-size:12.5px;">${escHtml(dt)}</span></div>`);
        });
        periods.slice(0, 10).forEach(p => {
          rows.push(`<div style="padding:8px 0;border-bottom:1px solid var(--border);display:flex;justify-content:space-between;gap:12px;"><span>${escHtml(p.bank_name || 'Account')} ${escHtml(p.account_mask || '')} (${escHtml(String(p.period_start || ''))} &ndash; ${escHtml(String(p.period_end || ''))})</span><span class="num">${fmtMoney(p.amount_cents || 0)}</span></div>`);
        });
        histEl.innerHTML = rows.join('');
      }
      await loadPendingApprovals();
    } catch (_) {}
  }
