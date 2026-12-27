  /* =====================================================================
     Billing & Payments Tab (PAYG vs. Annual $59/acct/yr + Tiered Receipts)
     ===================================================================== */
  function _getPortalPricing() {
    return (typeof window.zebPricing === 'function')
      ? window.zebPricing()
      : { firstCents: 1000, repeatCents: 600, annualCents: 5900, rcptT1Cents: 1500, rcptT1Limit: 200, rcptT2Cents: 1000 };
  }

  function _calcTieredReceiptsCents(n) {
    const p = _getPortalPricing();
    const capPacks = Math.max(0, Math.floor(p.rcptT1Limit / 100));
    const packs = Math.max(0, Math.ceil((parseInt(n || 0, 10) || 0) / 100));
    const t1 = Math.min(packs, capPacks);
    const t2 = Math.max(0, packs - capPacks);
    return t1 * p.rcptT1Cents + t2 * p.rcptT2Cents;
  }

  function _getSelectedBillingMode() {
    const rAnn = document.getElementById('bm-radio-annual');
    return (rAnn && rAnn.checked) ? 'annual' : 'payg';
  }

  function onBillingModeUiChange() {
    const mode = _getSelectedBillingMode();
    const cPayg = document.getElementById('bm-card-payg');
    const cAnn = document.getElementById('bm-card-annual');
    if (cPayg) cPayg.style.borderColor = mode === 'payg' ? '#1D5BFF' : '#E2E8F0';
    if (cAnn) cAnn.style.borderColor = mode === 'annual' ? '#1D5BFF' : '#E2E8F0';
    updateBillingQuote();
  }

  window.addEventListener('zeb:config-ready', () => { try { updateBillingQuote(); } catch (_) {} });
  function updateBillingQuote() {
    const mode = _getSelectedBillingMode();
    const accts = Math.max(1, parseInt(document.getElementById('bm-accounts')?.value || '1', 10));
    const rcpts = Math.max(0, parseInt(document.getElementById('bm-receipts')?.value || '0', 10));
    const yrCount = 1;
    const p = _getPortalPricing();
    const rcptCents = _calcTieredReceiptsCents(rcpts);
    const stmtCents = mode === 'annual' ? (accts * yrCount * p.annualCents) : (accts * p.firstCents);
    const totalEl = document.getElementById('bm-quote-total');
    const detailEl = document.getElementById('bm-quote-detail');
    if (totalEl) totalEl.textContent = fmtMoney(stmtCents + rcptCents);
    if (detailEl) {
      detailEl.textContent = mode === 'annual'
        ? `${accts} acct × ${yrCount} yr × ${fmtMoney(p.annualCents)} + ${fmtMoney(rcptCents)} receipts`
        : `${accts} first stmt × ${fmtMoney(p.firstCents)} (${fmtMoney(p.repeatCents)} each repeat) + ${fmtMoney(rcptCents)} receipts`;
    }
  }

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

  async function saveBillingModeChoice() {
    if (demoMode) { toast('Sign in to save your billing choice.'); return; }
    const mode = _getSelectedBillingMode();
    const accts = Math.max(1, parseInt(document.getElementById('bm-accounts').value || '1', 10));
    const rcpts = Math.max(0, parseInt(document.getElementById('bm-receipts').value || '0', 10));
    const btn = document.getElementById('bm-save-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    try {
      const res = await apiFetch('/api/me/billing-mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billing_mode: mode,
          tax_years: [],
          annual_accounts: accts,
          receipts_estimate: rcpts,
          auto_bill_monthly: false
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Could not save plan choice');
      }
      const d = await res.json();
      if (d.client) clientProfile = d.client;
      if (d.entitlement) clientEntitlement = d.entitlement;
      const label = (window.ZEB_CONFIG && window.ZEB_CONFIG.pricing)
        ? (mode === 'annual' ? (window.ZEB_CONFIG.pricing.annual_label || 'Annual Plan') : (window.ZEB_CONFIG.pricing.payg_label || 'Pay-As-You-Go'))
        : (mode === 'annual' ? 'Annual Plan' : 'Pay-As-You-Go');
      toast(`Saved ${label} preference.`);
      await loadBillingTab();
    } catch (err) {
      toast(err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save Plan Choice'; }
    }
  }


  /* =====================================================================
     Photo Receipts UI (normalized PNG preview, editable fields, dedupe)
     ===================================================================== */
  const _RECEIPT_EXT_RE = /\.(jpe?g|png|webp|heic|heif)$/i;
  let _receiptsList = [];

  async function uploadSingleReceiptPhoto(file, logEl) {
    const row = document.createElement('div');
    row.style.cssText = 'font-size:13px;padding:6px 0;color:var(--muted);';
    row.textContent = `Uploading receipt photo: ${file.name}...`;
    if (logEl) logEl.prepend(row);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiFetch(`/api/jobs/${currentJobId}/receipts`, { method: 'POST', body: fd });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.detail || 'Receipt upload failed');
      const r = d.receipt || {};
      const savedKb = Math.max(0, Math.round(((r.original_bytes || 0) - (r.normalized_bytes || 0)) / 1024));
      const flags = [];
      if (r.is_duplicate) flags.push(`DUPLICATE: ${r.duplicate_reason || 'flagged'}`);
      if (r.matched_transaction_id) flags.push('MATCHED TO STATEMENT');
      row.style.color = r.is_duplicate ? '#B45309' : '#1D5BFF';
      row.textContent = `${file.name} → ${r.merchant || 'Receipt'} ${r.total_cents ? fmtMoney(r.total_cents) : ''} (${Math.round((r.normalized_bytes||0)/1024)} KB PNG${savedKb > 0 ? `, saved ${savedKb} KB` : ''})${flags.length ? ' — ' + flags.join(' · ') : ''}`;
      await loadReceipts();
    } catch (err) {
      row.style.color = '#DC2626';
      row.textContent = `${file.name}: ${err.message}`;
    }
  }

  async function loadReceipts() {
    const listEl = document.getElementById('receipts-list');
    const badgeEl = document.getElementById('receipts-count-badge');
    if (!listEl) return;
    if (demoMode) {
      if (badgeEl) badgeEl.textContent = '0 receipts (demo)';
      return;
    }
    if (!currentJobId) return;
    try {
      const res = await apiFetch(`/api/jobs/${currentJobId}/receipts`);
      if (!res.ok) return;
      const d = await res.json();
      _receiptsList = d.receipts || [];
      if (badgeEl) badgeEl.textContent = `${_receiptsList.length} receipt${_receiptsList.length === 1 ? '' : 's'}`;
      if (!_receiptsList.length) {
        listEl.innerHTML = '<p style="color:var(--muted);font-size:13.5px;margin:0;">No receipt photos uploaded yet. Drop JPG, PNG, WebP, or HEIC receipt photos in the Uploads tab.</p>';
        return;
      }
      const catOpts = (cur) => DEFAULT_CATEGORIES.map(c => `<option value="${escHtml(c)}"${c === cur ? ' selected' : ''}>${escHtml(c)}</option>`).join('');
      listEl.innerHTML = _receiptsList.map(r => {
        const dupBadge = r.is_duplicate
          ? `<span class="badge" style="background:#FEF3C7;color:#92400E;">Duplicate: ${escHtml(r.duplicate_reason || 'review')}</span>`
          : '';
        const matchBadge = r.matched_transaction_id
          ? `<span class="badge badge-teal">Matched to Statement (${escHtml(String(r.matched_txn_date || ''))} ${fmtMoney(r.matched_txn_amount_cents || 0)})</span>`
          : '';
        const aiBadge = (r.ai_fallback_queued || r.status === 'awaiting_ai')
          ? '<span class="badge" style="background:#fef3c7;color:#92400e;">AI Cleanup Queued</span>'
          : '';
        const stBadge = r.status === 'confirmed'
          ? '<span class="badge badge-teal">Confirmed</span>'
          : (r.status === 'duplicate_flagged' ? '' : '<span class="badge badge-blue">Needs Review</span>');
        return `<div style="border:1px solid var(--border);border-radius:12px;padding:14px;margin-bottom:12px;background:#fff;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;margin-bottom:10px;">
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <strong>${escHtml(r.merchant || r.original_filename || 'Receipt')}</strong>
              ${stBadge}${aiBadge}${dupBadge}${matchBadge}
              <span style="font-size:12px;color:var(--muted);">OCR ${Number(r.confidence || 0).toFixed(0)}% · ${Math.round((r.normalized_bytes||0)/1024)} KB PNG</span>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="btn btn-outline btn-sm" onclick="viewReceiptImage('${escHtml(r.id)}','${escHtml(r.original_filename || 'Receipt')}')">View Photo</button>
              ${r.is_duplicate ? `<button type="button" class="btn btn-outline btn-sm" onclick="saveReceiptEdit('${escHtml(r.id)}', { is_duplicate: false, status: 'confirmed' })">Dismiss Duplicate</button>` : ''}
              <button type="button" class="btn btn-blue btn-sm" onclick="saveReceiptEdit('${escHtml(r.id)}', { status: 'confirmed' })">Confirm</button>
              <button type="button" class="btn btn-outline btn-sm" style="color:var(--red);border-color:#FCA5A5;" onclick="deleteReceiptItem('${escHtml(r.id)}')">Delete</button>
            </div>
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:8px;font-size:12.5px;">
            <label>Merchant<input id="rc-m-${escHtml(r.id)}" value="${escHtml(r.merchant || '')}" style="width:100%;padding:6px 8px;border:1px solid var(--border-strong);border-radius:6px;margin-top:3px;"></label>
            <label>Date<input id="rc-d-${escHtml(r.id)}" type="date" value="${escHtml(String(r.receipt_date || '').slice(0,10))}" style="width:100%;padding:6px 8px;border:1px solid var(--border-strong);border-radius:6px;margin-top:3px;"></label>
            <label>Receipt #<input id="rc-n-${escHtml(r.id)}" value="${escHtml(r.receipt_number || '')}" style="width:100%;padding:6px 8px;border:1px solid var(--border-strong);border-radius:6px;margin-top:3px;"></label>
            <label>Total ($)<input id="rc-t-${escHtml(r.id)}" type="number" step="0.01" value="${r.total_cents != null ? (r.total_cents/100).toFixed(2) : ''}" style="width:100%;padding:6px 8px;border:1px solid var(--border-strong);border-radius:6px;margin-top:3px;"></label>
            <label>Last 4<input id="rc-l-${escHtml(r.id)}" maxlength="4" value="${escHtml(r.payment_last4 || '')}" style="width:100%;padding:6px 8px;border:1px solid var(--border-strong);border-radius:6px;margin-top:3px;"></label>
            <label>Category<select id="rc-c-${escHtml(r.id)}" style="width:100%;padding:6px 8px;border:1px solid var(--border-strong);border-radius:6px;margin-top:3px;">${catOpts(r.category || 'Uncategorized')}</select></label>
          </div>
        </div>`;
      }).join('');
    } catch (_) {}
  }

  async function saveReceiptEdit(id, extra) {
    const tVal = document.getElementById(`rc-t-${id}`)?.value;
    const payload = Object.assign({
      merchant: document.getElementById(`rc-m-${id}`)?.value || '',
      receipt_date: document.getElementById(`rc-d-${id}`)?.value || null,
      receipt_number: document.getElementById(`rc-n-${id}`)?.value || '',
      total_cents: tVal !== '' && tVal != null ? Math.round(parseFloat(tVal) * 100) : null,
      payment_last4: document.getElementById(`rc-l-${id}`)?.value || '',
      category: document.getElementById(`rc-c-${id}`)?.value || 'Uncategorized'
    }, extra || {});
    const res = await apiFetch(`/api/receipts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) { toast('Receipt saved.'); await loadReceipts(); }
    else { toast('Could not update receipt.'); }
  }

  async function deleteReceiptItem(id) {
    if (!confirm('Shred this encrypted receipt image and delete its record?')) return;
    const res = await apiFetch(`/api/receipts/${id}`, { method: 'DELETE' });
    if (res.ok) { toast('Receipt shredded.'); await loadReceipts(); }
    else { toast('Could not delete receipt.'); }
  }

  /* =====================================================================
     Stacked Pending-Charge Human-Approval Queue & Sandbox Test Simulator
     (Strict client-side only card fields — never sends PAN/CVV/exp to server)
     ===================================================================== */
  let _pendingApprovals = [];
  let _selectedPendingIds = new Set();
  let _publicIntegrations = null;
  let _dropboxScriptPromise = null;

  function _updatePendingBadges(count) {
    const navBadge = document.getElementById('nav-billing-pending-badge');
    if (navBadge) {
      navBadge.textContent = String(count);
      navBadge.classList.toggle('hidden', count <= 0);
    }
    const cardBadge = document.getElementById('pending-approvals-badge');
    if (cardBadge) {
      cardBadge.textContent = `${count} pending`;
      cardBadge.className = count > 0 ? 'badge badge-amber' : 'badge badge-teal';
    }
  }

  function _updatePendingSelectionUi() {
    const btn = document.getElementById('pending-approve-btn');
    const selAll = document.getElementById('pending-select-all');
    let total = 0;
    let count = 0;
    _pendingApprovals.forEach(a => {
      if (_selectedPendingIds.has(a.job_id)) {
        total += Number(a.quoted_cents || 0);
        count += 1;
      }
    });
    if (btn) {
      btn.disabled = count === 0;
      btn.textContent = count > 0
        ? `Approve & Pay ${count > 1 ? count + ' items ' : ''}(${fmtMoney(total)})`
        : 'Approve & Pay ($0.00)';
    }
    if (selAll) {
      selAll.checked = _pendingApprovals.length > 0 && count === _pendingApprovals.length;
      selAll.indeterminate = count > 0 && count < _pendingApprovals.length;
    }
  }

  function togglePendingSelection(jobId, checked) {
    if (checked) _selectedPendingIds.add(jobId);
    else _selectedPendingIds.delete(jobId);
    _updatePendingSelectionUi();
  }

  function toggleSelectAllPending(checked) {
    _selectedPendingIds.clear();
    if (checked) _pendingApprovals.forEach(a => _selectedPendingIds.add(a.job_id));
    document.querySelectorAll('.pending-job-cb').forEach(cb => { cb.checked = checked; });
    _updatePendingSelectionUi();
  }

  function renderPendingApprovals() {
    const listEl = document.getElementById('pending-approvals-list');
    if (!listEl) return;
    _updatePendingBadges(_pendingApprovals.length);
    if (!_pendingApprovals.length) {
      listEl.innerHTML = '<div style="padding:12px 14px;background:#F8FAFC;border:1px dashed var(--border-strong);border-radius:10px;color:var(--muted);">No pending charge approvals right now. New statement or receipt uploads will appear here for your review.</div>';
      _selectedPendingIds.clear();
      _updatePendingSelectionUi();
      return;
    }
    // Keep only valid IDs selected; default-select all on fresh load if empty
    const validIds = new Set(_pendingApprovals.map(a => a.job_id));
    for (const id of Array.from(_selectedPendingIds)) {
      if (!validIds.has(id)) _selectedPendingIds.delete(id);
    }
    listEl.innerHTML = _pendingApprovals.map(a => {
      const checked = _selectedPendingIds.has(a.job_id);
      const itemsHtml = (a.items || []).map(it =>
        `<div style="display:flex;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--muted);padding:2px 0;">
          <span>${escHtml(it.label || 'Processing')}</span>
          <span class="num">${fmtMoney(it.amount_cents || 0)}</span>
        </div>`
      ).join('');
      const stLabel = (a.payment_status || 'pending').replace(/_/g, ' ');
      return `<label style="display:flex;gap:12px;align-items:flex-start;border:1px solid ${checked ? '#1D5BFF' : 'var(--border)'};border-radius:12px;padding:14px;margin-bottom:10px;background:#fff;cursor:pointer;">
        <input type="checkbox" class="pending-job-cb" style="margin-top:4px;" ${checked ? 'checked' : ''} onchange="togglePendingSelection('${escHtml(a.job_id)}', this.checked)">
        <div style="flex:1;min-width:0;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:4px;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:var(--navy);">Tax Year ${escHtml(String(a.tax_year || ''))}</strong>
              <span class="badge badge-amber" style="text-transform:capitalize;">${escHtml(stLabel)}</span>
            </div>
            <strong class="num" style="font-size:16px;color:var(--navy);">${fmtMoney(a.quoted_cents || 0)}</strong>
          </div>
          <div style="font-size:12.5px;color:var(--muted);margin-bottom:6px;">${escHtml(a.summary || '')}</div>
          <div style="background:#F8FAFC;border-radius:8px;padding:8px 10px;">${itemsHtml}</div>
        </div>
      </label>`;
    }).join('');
    _updatePendingSelectionUi();
  }

  async function loadPendingApprovals() {
    if (demoMode) {
      if (!window._demoPendingSeeded) {
        window._demoPendingSeeded = true;
        _pendingApprovals = [
          {
            job_id: 'demo-job-2026-chase',
            tax_year: 2026,
            payment_status: 'awaiting_approval',
            summary: 'Tax year 2026 · 1 account · 3 statements · 12 receipts',
            quoted_cents: 3700,
            items: [
              { label: 'First statement processing', amount_cents: 1000 },
              { label: 'Repeat statement processing (×2)', amount_cents: 1200 },
              { label: 'Receipt OCR & matching (12 receipts)', amount_cents: 1500 }
            ]
          },
          {
            job_id: 'demo-job-2025-amex',
            tax_year: 2025,
            payment_status: 'pending',
            summary: 'Tax year 2025 · 1 account · 1 statement',
            quoted_cents: 1000,
            items: [
              { label: 'First statement processing', amount_cents: 1000 }
            ]
          }
        ];
        _selectedPendingIds = new Set(_pendingApprovals.map(a => a.job_id));
      }
      renderPendingApprovals();
      return;
    }
    try {
      const res = await apiFetch('/api/me/pending-approvals');
      if (!res.ok) return;
      const d = await res.json();
      _pendingApprovals = d.pending_approvals || [];
      if (_selectedPendingIds.size === 0 && _pendingApprovals.length > 0) {
        _pendingApprovals.forEach(a => _selectedPendingIds.add(a.job_id));
      }
      renderPendingApprovals();
    } catch (_) {}
  }

  function openSandboxCheckoutModal() {
    const selected = _pendingApprovals.filter(a => _selectedPendingIds.has(a.job_id));
    if (!selected.length) { toast('Select at least one pending approval first.'); return; }
    const total = selected.reduce((s, a) => s + Number(a.quoted_cents || 0), 0);
    const sumEl = document.getElementById('sbx-order-summary');
    if (sumEl) {
      sumEl.innerHTML = selected.map(a =>
        `<div style="display:flex;justify-content:space-between;gap:8px;padding:3px 0;">
          <span>${escHtml('Tax Year ' + a.tax_year + ' — ' + (a.summary || ''))}</span>
          <span class="num">${fmtMoney(a.quoted_cents || 0)}</span>
        </div>`
      ).join('') +
      `<div style="display:flex;justify-content:space-between;gap:8px;border-top:1px solid var(--border);margin-top:8px;padding-top:8px;font-weight:700;color:var(--navy);">
        <span>Total (${selected.length} job${selected.length === 1 ? '' : 's'})</span>
        <span class="num">${fmtMoney(total)}</span>
      </div>`;
    }
    const errEl = document.getElementById('sbx-modal-error');
    if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }
    document.getElementById('sandbox-checkout-modal')?.classList.add('open');
  }

  function closeSandboxCheckoutModal() {
    document.getElementById('sandbox-checkout-modal')?.classList.remove('open');
  }

  function _makeSandboxToken() {
    const arr = new Uint8Array(8);
    (window.crypto || window.msCrypto).getRandomValues(arr);
    const hex = Array.from(arr).map(b => b.toString(16).padStart(2, '0')).join('');
    return `sandbox_tok_${hex}`;
  }

  async function submitSandboxApproval(paymentMethod) {
    const selected = _pendingApprovals.filter(a => _selectedPendingIds.has(a.job_id));
    if (!selected.length) return;
    const errEl = document.getElementById('sbx-modal-error');
    if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }

    // Validate fake card inputs strictly client-side; NEVER transmit PAN, expiry, or CVC
    let last4 = '4242';
    if (paymentMethod === 'sandbox_card') {
      const digits = (document.getElementById('sbx-card-num')?.value || '').replace(/\D/g, '');
      const exp = (document.getElementById('sbx-card-exp')?.value || '').trim();
      const cvc = (document.getElementById('sbx-card-cvc')?.value || '').replace(/\D/g, '');
      if (digits.length < 4) {
        if (errEl) { errEl.textContent = 'Enter any test card number (at least 4 digits).'; errEl.classList.remove('hidden'); }
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(exp)) {
        if (errEl) { errEl.textContent = 'Use MM/YY format for the test expiry date.'; errEl.classList.remove('hidden'); }
        return;
      }
      if (cvc.length < 3 || cvc.length > 4) {
        if (errEl) { errEl.textContent = 'Enter a 3 or 4 digit test CVC.'; errEl.classList.remove('hidden'); }
        return;
      }
      last4 = digits.slice(-4);
    } else if (paymentMethod === 'sandbox_google_pay') {
      last4 = '0001';
    } else if (paymentMethod === 'sandbox_apple_pay') {
      last4 = '0002';
    }

    const sandboxToken = _makeSandboxToken();
    const btns = ['sbx-card-submit', 'sbx-gpay-btn', 'sbx-apay-btn'].map(id => document.getElementById(id)).filter(Boolean);
    btns.forEach(b => { b.disabled = true; });

    try {
      const totalCents = selected.reduce((s, a) => s + Number(a.quoted_cents || 0), 0);
      let labelMethod = paymentMethod === 'sandbox_google_pay'
        ? 'Google Pay (Sandbox)'
        : (paymentMethod === 'sandbox_apple_pay' ? 'Apple Pay (Sandbox)' : `Test Card •••• ${last4}`);

      if (demoMode) {
        const doneIds = new Set(selected.map(a => a.job_id));
        _pendingApprovals = _pendingApprovals.filter(a => !doneIds.has(a.job_id));
        _selectedPendingIds.clear();
        renderPendingApprovals();
        closeSandboxCheckoutModal();
        const banner = document.getElementById('approval-confirm-banner');
        const text = document.getElementById('approval-confirm-text');
        if (banner && text) {
          text.innerHTML = `<strong>Demo Approval Confirmed!</strong> Approved ${selected.length} item${selected.length === 1 ? '' : 's'} totaling <strong>${fmtMoney(totalCents)}</strong> via ${escHtml(labelMethod)}. (Local demo simulation — no charge.)`;
          banner.classList.remove('hidden');
        }
        toast(`Approved ${selected.length} demo item${selected.length === 1 ? '' : 's'}.`);
        return;
      }

      const res = await apiFetch('/api/sandbox/approve-charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_ids: selected.map(a => a.job_id),
          payment_method: paymentMethod,
          test_last4: last4,
          sandbox_token: sandboxToken,
          billing_mode: _getSelectedBillingMode()
        })
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.detail || 'Sandbox approval failed.');

      closeSandboxCheckoutModal();
      const banner = document.getElementById('approval-confirm-banner');
      const text = document.getElementById('approval-confirm-text');
      if (banner && text) {
        text.innerHTML = `<strong>Sandbox Payment Approved!</strong> Approved ${(d.approved_job_ids || selected).length} job${selected.length === 1 ? '' : 's'} totaling <strong>${fmtMoney(d.total_cents || totalCents)}</strong> via ${escHtml(labelMethod)} (ref: <code>${escHtml(d.payment_id || '')}</code>).`;
        banner.classList.remove('hidden');
      }
      _selectedPendingIds.clear();
      toast('Sandbox charge approved — refreshing workspace...');
      try {
        const meRes = await apiFetch('/api/me');
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.client) clientProfile = meData.client;
          if (meData.entitlement) clientEntitlement = meData.entitlement;
          if (Array.isArray(meData.jobs)) jobsList = meData.jobs;
          if (typeof renderPlanStatus === 'function') renderPlanStatus();
        }
      } catch (_meErr) {}
      if (typeof loadJob === 'function' && currentJobId) await loadJob();
      await loadBillingTab();
    } catch (err) {
      if (errEl) { errEl.textContent = err.message || 'Could not approve charge.'; errEl.classList.remove('hidden'); }
    } finally {
      btns.forEach(b => { b.disabled = false; });
    }
  }
