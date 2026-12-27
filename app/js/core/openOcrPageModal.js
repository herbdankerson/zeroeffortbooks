async function openOcrPageModal(txnId, pageNum) {
    if (demoMode) { toast('Sample demo mode — no raw PDF attached.'); return; }
    document.getElementById('ocr-page-title').textContent = `Source Statement Page ${pageNum || 1}`;
    const body = document.getElementById('ocr-page-body');
    body.innerHTML = '<p style="color:var(--muted);">Rendering page from encrypted vault...</p>';
    document.getElementById('ocr-page-modal').classList.add('open');
    try {
      const res = await apiFetch(`/api/transactions/${txnId}/page`);
      if (!res.ok) { body.innerHTML = '<p style="color:var(--red);">Could not load source PDF page (it may have been purged).</p>'; return; }
      const url = URL.createObjectURL(await res.blob());
      body.innerHTML = `<img src="${url}" alt="Source PDF page" style="max-width:100%;height:auto;border:1px solid var(--border);border-radius:6px;">`;
    } catch {
      body.innerHTML = '<p style="color:var(--red);">Failed to fetch source PDF page.</p>';
    }
  }
