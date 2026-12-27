function openFullPageFromZoom() {
    closeOcrZoomModal();
    if (_zoomTxnId) openOcrPageModal(_zoomTxnId, _zoomPageNum);
  }
