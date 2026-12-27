async function _persistTourCompleted() {
    if (demoMode) {
      try { localStorage.setItem(ZEB_TOUR_STORAGE_KEY, 'true'); } catch (_) {}
      return;
    }
    if (!clientProfile) return;
    const mergedPrefs = Object.assign({}, clientProfile.preferences || {}, { onboarding_tour_completed: true });
    clientProfile.preferences = mergedPrefs;
    try {
      const res = await apiFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ preferences: mergedPrefs })
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.client) clientProfile = data.client;
      }
    } catch (_) {}
  }
