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
