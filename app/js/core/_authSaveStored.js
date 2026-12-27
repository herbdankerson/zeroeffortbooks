function _authSaveStored(session) {
      if (session) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(AUTH_STORAGE_KEY);
    }
