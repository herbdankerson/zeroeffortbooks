document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      closeOcrZoomModal();
      hideCropHover();
    }
  });
