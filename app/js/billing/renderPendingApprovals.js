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
