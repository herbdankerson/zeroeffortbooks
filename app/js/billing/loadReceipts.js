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
