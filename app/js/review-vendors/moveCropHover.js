function moveCropHover(ev) {
    const pop = document.getElementById('ocr-hover-preview');
    if (!pop || pop.style.display === 'none') return;
    const pad = 18;
    let x = ev.clientX + pad;
    let y = ev.clientY + pad;
    if (x + 700 > window.innerWidth) x = Math.max(12, window.innerWidth - 716);
    if (y + 180 > window.innerHeight) y = Math.max(12, ev.clientY - 170);
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
  }
