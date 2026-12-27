async function disconnectSource(id) {
    if (!confirm('Disconnect this external source?')) return;
    const res = await apiFetch(`/api/me/connected-sources/${id}`, { method: 'DELETE' });
    if (res.ok) {
      connectedSources = connectedSources.filter(s => s.id !== id);
      populateAccountTab();
      toast('Source disconnected.');
    }
  }
