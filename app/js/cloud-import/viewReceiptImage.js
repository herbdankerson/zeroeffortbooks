async function viewReceiptImage(id, title) {
    const modal = document.getElementById('ocr-page-modal');
    const body = document.getElementById('ocr-page-body');
    const ttl = document.getElementById('ocr-page-title');
    if (ttl) ttl.textContent = title || 'Normalized Receipt Photo';
    if (body) body.innerHTML = 'Decrypting normalized PNG...';
    if (modal) modal.classList.add('open');
    try {
      const res = await apiFetch(`/api/receipts/${id}/image`);
      if (!res.ok) throw new Error('Receipt image unavailable');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      body.innerHTML = `<img src="${url}" alt="Normalized receipt photo" style="max-width:100%;border-radius:8px;">`;
    } catch (err) {
      if (body) body.textContent = err.message;
    }
  }
