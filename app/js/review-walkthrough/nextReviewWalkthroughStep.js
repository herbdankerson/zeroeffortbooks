function nextReviewWalkthroughStep() {
  if (_reviewWalkthroughStep >= 5) {
    if (typeof switchTab === 'function') switchTab('exports');
    return;
  }
  setReviewWalkthroughStep(_reviewWalkthroughStep + 1);
}
