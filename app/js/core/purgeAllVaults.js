async function purgeAllVaults() {
    if (demoMode) { toast('Demo mode.'); return; }
    if (!confirm('Shred ALL encrypted raw PDFs across ALL tax years? This cannot be undone.')) return;
    const res = await apiFetch('/api/me/purge-all', { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      toast(`Shredded ${d.files_shredded} encrypted PDF(s) across all tax years.`);
      await refreshCurrentJob();
    }
  }
