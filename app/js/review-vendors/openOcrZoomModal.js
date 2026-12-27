function openOcrZoomModal(txnId, pageNum, srcUrl, label) {
    if (!srcUrl) return;
    hideCropHover();
    _zoomTxnId = txnId;
    _zoomPageNum = pageNum || 1;
    const modal = document.getElementById('ocr-zoom-modal');
    const zi = document.getElementById('ocr-zoom-img');
    const zt = document.getElementById('ocr-zoom-title');
    if (zi) zi.src = srcUrl;
    if (zt) zt.textContent = label ? `Source OCR Crop — ${label}` : `Source OCR Crop (p.${_zoomPageNum})`;
    if (modal) modal.classList.add('open');
  }
