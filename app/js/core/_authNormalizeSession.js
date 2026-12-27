function _authNormalizeSession(d) {
      if (!d || !d.access_token) return null;
      const expires_in = Number(d.expires_in || 86400);
      const expires_at = Number(d.expires_at || (Math.floor(Date.now() / 1000) + expires_in));
      const s = {
        access_token: d.access_token,
        refresh_token: d.refresh_token || '',
        token_type: d.token_type || 'bearer',
        expires_in,
        expires_at,
        user: d.user || null,
      };
      _authSaveStored(s);
      return s;
    }
