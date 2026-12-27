function isDemoMode() {
    return safeRead(function () {
      return Boolean(typeof demoMode !== 'undefined' && demoMode);
    }, false);
  }
