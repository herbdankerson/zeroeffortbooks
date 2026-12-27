async function apiFetch(path, opts = {}) {
    const { data } = await authClient.getSession();
    activeSession = data.session;
    if (!activeSession || !activeSession.access_token) {
      signOut();
      throw new Error('Session expired. Please sign in again.');
    }
    const headers = Object.assign({}, opts.headers || {}, { Authorization: `Bearer ${activeSession.access_token}` });
    const res = await fetch(`${API_BASE}${path}`, Object.assign({}, opts, { headers }));
    if (res.status === 401) {
      signOut();
      throw new Error('Session expired. Please sign in again.');
    }
    return res;
  }
