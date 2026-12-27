fetch(API_CONFIG_URL, { credentials: 'omit' })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => { if (data) applyConfig(data); })
    .catch(() => { /* keep static HTML fallbacks */ });
