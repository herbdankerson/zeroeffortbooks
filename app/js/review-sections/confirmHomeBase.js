window.confirmHomeBase = async function() {
    const res = await apiFetch('/api/me/home-location', {
      method: 'PATCH',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ confirm_only: true }),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };
