function getCurrentJobId() {
    return safeRead(function () {
      return (typeof currentJobId !== 'undefined' && currentJobId) ? String(currentJobId) : null;
    }, null);
  }
