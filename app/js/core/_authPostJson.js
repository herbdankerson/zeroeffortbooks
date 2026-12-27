async function _authPostJson(path, body) {
      const res = await fetch(`${AUTH_BASE}${path}`, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { data: null, error: new Error(_authParseErr(data, `Auth error (${res.status})`)) };
      return { data, error: null };
    }
