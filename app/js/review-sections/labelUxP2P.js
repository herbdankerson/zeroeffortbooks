window.labelUxP2P = async function(cp, cls) {
    const res = await apiFetch('/api/review/p2p/label', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ counterparty: cp, classification: cls, save_rule: true }),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };
