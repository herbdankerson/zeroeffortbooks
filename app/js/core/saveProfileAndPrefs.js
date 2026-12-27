async function saveProfileAndPrefs(e) {
    e.preventDefault();
    if (demoMode) { toast('Sign in to save preferences.'); return; }
    try {
      const res = await apiFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: document.getElementById('p-name').value.trim(),
          business_name: document.getElementById('p-biz').value.trim(),
          preferences: {
            notification_channel: document.getElementById('p-notify').value,
            default_tab: document.getElementById('p-tab').value,
            default_export_format: document.getElementById('p-export').value,
            auto_purge_on_approval: document.getElementById('p-autopurge').checked,
            txn_filter_mode: onlyReview ? 'review' : 'all'
          }
        })
      });
      if (!res.ok) throw new Error('Could not save preferences');
      const data = await res.json();
      clientProfile = data.client;
      document.getElementById('sidebar-name').textContent = clientProfile.business_name || clientProfile.full_name || 'Client';
      toast('Profile & preferences saved to Postgres.');
    } catch (err) { toast(err.message); }
  }
