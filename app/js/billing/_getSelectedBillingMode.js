function _getSelectedBillingMode() {
    const rAnn = document.getElementById('bm-radio-annual');
    return (rAnn && rAnn.checked) ? 'annual' : 'payg';
  }
