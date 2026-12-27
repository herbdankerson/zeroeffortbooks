function safeRead(fn, fallback) {
    try {
      var val = fn();
      return (val === undefined) ? fallback : val;
    } catch (_) {
      return fallback;
    }
  }
