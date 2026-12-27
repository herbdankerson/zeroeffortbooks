function _authConsumeCallbackParams() {
      const h = (window.location.hash || '').replace(/^#/, '');
      const q = (window.location.search || '').replace(/^\?/, '');
      const hp = new URLSearchParams(h);
      const qp = new URLSearchParams(q);
      const errDesc = hp.get('error_description') || qp.get('error_description') || hp.get('error') || qp.get('error');
      const cbType = hp.get('type') || qp.get('type') || null;
      if (errDesc) {
        _authLastCallbackEvent = { kind: 'error', type: cbType, message: errDesc.replace(/\+/g, ' ') };
        try { window.history.replaceState(null, '', window.location.pathname); } catch {}
        return null;
      }
      const access_token = hp.get('access_token');
      if (!access_token) return null;
      const expires_in = Number(hp.get('expires_in') || 86400);
      const session = {
        access_token,
        refresh_token: hp.get('refresh_token') || '',
        token_type: hp.get('token_type') || 'bearer',
        expires_in,
        expires_at: Math.floor(Date.now() / 1000) + expires_in,
      };
      _authSaveStored(session);
      _authLastCallbackEvent = { kind: 'session', type: cbType };
      try { window.history.replaceState(null, '', window.location.pathname); } catch {}
      return session;
    }
