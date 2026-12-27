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
