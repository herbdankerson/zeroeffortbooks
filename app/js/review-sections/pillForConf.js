function pillForConf(c) {
    const n = Number(c || 0);
    if (n >= 0.85) return '<span class="ux-pill ux-pill-green">' + Math.round(n*100) + '%</span>';
    if (n >= 0.60) return '<span class="ux-pill ux-pill-amber">' + Math.round(n*100) + '%</span>';
    return '<span class="ux-pill ux-pill-red">' + Math.round(n*100) + '%</span>';
  }
