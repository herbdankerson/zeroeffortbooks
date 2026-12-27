function clearAllClientAuthStorage() {
    try { localStorage.removeItem(AUTH_STORAGE_KEY); } catch {}
    try {
      Object.keys(localStorage).forEach(k => {
        if (/^(zeb|zeroeffort|sb-|gotrue|auth)/i.test(k)) localStorage.removeItem(k);
      });
    } catch {}
    try { sessionStorage.clear(); } catch {}
  }
