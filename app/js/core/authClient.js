const authClient = {
      async getSession() {
        let session = _authConsumeCallbackParams() || _authLoadStored();
        if (!session || !session.access_token) return { data: { session: null }, error: null };
        const now = Math.floor(Date.now() / 1000);
        if (session.expires_at && session.expires_at < now + 60 && session.refresh_token) {
          const { data, error } = await _authPostJson('/token?grant_type=refresh_token', { refresh_token: session.refresh_token });
          if (!error && data && data.access_token) {
            session = _authNormalizeSession(data);
          } else if (session.expires_at < now) {
            _authSaveStored(null);
            return { data: { session: null }, error: null };
          }
        }
        return { data: { session }, error: null };
      },
      popCallbackEvent: _authPopCallbackEvent,
      async signUp({ email, password, options }) {
        const meta = (options && options.data) || {};
        const redirectTo = (options && options.emailRedirectTo) || (window.location.origin + window.location.pathname);
        const { data, error } = await _authPostJson(`/signup?redirect_to=${encodeURIComponent(redirectTo)}`, { email, password, data: meta });
        if (error) return { data: { session: null, user: null }, error };
        const session = _authNormalizeSession(data);
        return { data: { session, user: (data && data.user) || (session && session.user) || (data && data.id ? data : null) }, error: null };
      },
      async resetPasswordForEmail(email, redirectTo) {
        const r = redirectTo || (window.location.origin + window.location.pathname);
        const { error } = await _authPostJson(`/recover?redirect_to=${encodeURIComponent(r)}`, { email });
        return { error };
      },
      async resendSignup(email, redirectTo) {
        const r = redirectTo || (window.location.origin + window.location.pathname);
        const { error } = await _authPostJson(`/resend?redirect_to=${encodeURIComponent(r)}`, { type: 'signup', email });
        return { error };
      },
      async signInWithPassword({ email, password }) {
        const { data, error } = await _authPostJson('/token?grant_type=password', { email, password });
        if (error) return { data: { session: null, user: null }, error };
        const session = _authNormalizeSession(data);
        return { data: { session, user: (data && data.user) || (session && session.user) || null }, error: null };
      },
      async signInWithOAuth({ provider, options }) {
        const redirectTo = (options && options.redirectTo) || (window.location.origin + window.location.pathname);
        const qp = new URLSearchParams({ provider, redirect_to: redirectTo });
        if (provider === 'google') qp.set('prompt', 'select_account');
        if (options && options.queryParams) {
          Object.entries(options.queryParams).forEach(([k, v]) => qp.set(k, String(v)));
        }
        return {
          data: { url: `${AUTH_BASE}/authorize?${qp.toString()}` },
          error: null
        };
      },
      async getUserIdentities() {
        const { data: sd } = await this.getSession();
        if (!sd.session) return { data: { identities: [] }, error: new Error('Not signed in') };
        const res = await fetch(`${AUTH_BASE}/user`, {
          method: 'GET',
          credentials: 'omit',
          headers: { 'Authorization': `Bearer ${sd.session.access_token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return { data: { identities: [] }, error: new Error(_authParseErr(data, 'Could not load identities')) };
        return { data: { identities: data.identities || [] }, error: null };
      },
      async linkIdentity({ provider, options }) {
        const { data: sd } = await this.getSession();
        if (!sd.session) return { data: null, error: new Error('Please sign in first to link another login method.') };
        const redirectTo = (options && options.redirectTo) || (window.location.origin + window.location.pathname);
        const lqp = new URLSearchParams({ provider, skip_http_redirect: 'true', redirect_to: redirectTo });
        if (provider === 'google') lqp.set('prompt', 'select_account');
        const res = await fetch(`${AUTH_BASE}/user/identities/authorize?${lqp.toString()}`, {
          method: 'GET',
          credentials: 'omit',
          headers: { 'Authorization': `Bearer ${sd.session.access_token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.url) {
          return { data: null, error: new Error(_authParseErr(data, `Could not start ${provider} linking (${res.status})`)) };
        }
        return { data: { url: data.url }, error: null };
      },
      async unlinkIdentity(target) {
        const { data: sd } = await this.getSession();
        if (!sd.session) return { error: new Error('Not signed in') };
        const id = target && (target.identity_id || target.id);
        const res = await fetch(`${AUTH_BASE}/user/identities/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          credentials: 'omit',
          headers: { 'Authorization': `Bearer ${sd.session.access_token}` },
        });
        if (!res.ok) return { error: new Error('Could not unlink identity') };
        return { error: null };
      },
      async updateUser({ password }) {
        const { data: sd } = await this.getSession();
        if (!sd.session) return { error: new Error('Not signed in') };
        const res = await fetch(`${AUTH_BASE}/user`, {
          method: 'PUT',
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sd.session.access_token}` },
          body: JSON.stringify({ password }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          return { error: new Error(_authParseErr(data, 'Could not update password')) };
        }
        return { error: null };
      },
      async signOut() {
        const s = _authLoadStored();
        _authSaveStored(null);
        if (s && s.access_token) {
          fetch(`${AUTH_BASE}/logout`, {
            method: 'POST',
            credentials: 'omit',
            headers: { 'Authorization': `Bearer ${s.access_token}` },
          }).catch(() => {});
        }
        return { error: null };
      }
    };
