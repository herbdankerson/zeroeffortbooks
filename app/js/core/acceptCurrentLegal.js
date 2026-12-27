async function acceptCurrentLegal() {
    const res = await apiFetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ terms_version: LEGAL_VERSION, privacy_version: LEGAL_VERSION })
    });
    if (res.ok) {
      clientProfile = (await res.json()).client;
      populateAccountTab();
      toast(`Accepted Terms & Privacy v${LEGAL_VERSION}.`);
    }
  }
