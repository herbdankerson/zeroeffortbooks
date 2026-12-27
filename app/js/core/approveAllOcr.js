async function approveAllOcr() {
    if (demoMode) { toast('Demo mode — nothing to approve.'); return; }
    if (!currentJobId) return;
    const res = await apiFetch(`/api/jobs/${currentJobId}/ocr/approve-all`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      toast(`Approved ${d.approved_count} OCR line(s).`);
      await refreshCurrentJob();
    } else {
      toast('Could not bulk approve OCR lines.');
    }
  }
