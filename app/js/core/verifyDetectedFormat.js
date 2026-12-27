async function verifyDetectedFormat() {
    if (demoMode || !currentJobData || !currentJobData.job || !currentJobData.job.format_id) return;
    const btn = document.getElementById('approve-format-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    try {
      const res = await apiFetch(`/api/formats/${currentJobData.job.format_id}/verify`, { method: 'POST' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Could not verify format');
      toast(`Format verified (${d.format.bank_name}) — future uploads will run deterministically with zero AI.`);
      await refreshCurrentJob();
    } catch (err) {
      toast(err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Approve & Save Format'; }
    }
  }
