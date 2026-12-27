async function loadCropImg(txnId) {
    const imgEl = document.getElementById(`crop-img-${txnId}`);
    if (!imgEl || demoMode) return;
    if (cropBlobCache[txnId]) { imgEl.src = cropBlobCache[txnId]; imgEl.style.display = 'block'; return; }
    try {
      const res = await apiFetch(`/api/transactions/${txnId}/crop`);
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      cropBlobCache[txnId] = url;
      imgEl.src = url;
      imgEl.style.display = 'block';
    } catch {}
  }
