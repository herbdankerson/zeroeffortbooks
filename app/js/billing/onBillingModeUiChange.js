function onBillingModeUiChange() {
    const mode = _getSelectedBillingMode();
    const cPayg = document.getElementById('bm-card-payg');
    const cAnn = document.getElementById('bm-card-annual');
    if (cPayg) cPayg.style.borderColor = mode === 'payg' ? '#1D5BFF' : '#E2E8F0';
    if (cAnn) cAnn.style.borderColor = mode === 'annual' ? '#1D5BFF' : '#E2E8F0';
    updateBillingQuote();
  }
