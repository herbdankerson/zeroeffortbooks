async function purgeVault() {
    if (demoMode) { toast('Demo mode.'); return; }
    if (!confirm('Approve books and shred all raw PDFs for this tax year?')) return;
    const res = await apiFetch(`/api/jobs/${currentJobId}/purge`, { method: 'POST' });
    if (res.ok) { const d = await res.json(); toast(`Shredded ${d.files_shredded} PDF(s).`); await refreshCurrentJob(); }
  }
