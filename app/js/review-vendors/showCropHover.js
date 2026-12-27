function showCropHover(ev, imgEl) {
    if (!imgEl || !imgEl.src) return;
    const pop = document.getElementById('ocr-hover-preview');
    const hi = document.getElementById('ocr-hover-img');
    if (!pop || !hi) return;
    hi.src = imgEl.src;
    pop.style.display = 'block';
    moveCropHover(ev);
  }
