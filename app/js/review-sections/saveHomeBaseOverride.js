window.saveHomeBaseOverride = async function() {
    const cityEl = document.getElementById('ux-home-city-input');
    const stEl = document.getElementById('ux-home-state-input');
    const btn = document.getElementById('ux-home-save-btn');
    const home_city = cityEl ? cityEl.value.trim() : '';
    const home_state = stEl ? stEl.value.trim().toUpperCase().slice(0, 2) : '';
    if (!/^[A-Z]{2}$/.test(home_state)) { alert('Enter a 2-letter US state code (e.g. FL).'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Re-scanning...'; }
    try {
      const res = await apiFetch('/api/me/home-location', {
        method: 'PATCH',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ home_city, home_state, confirm_only: false }),
      });
      if (res && res.ok) await loadStructuredReviewReport();
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save & Re-Scan Trips'; }
    }
  };
