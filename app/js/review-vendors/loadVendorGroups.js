async function loadVendorGroups() {
    if (typeof window.loadMyReviewNotes === 'function' && !window._zebNotesState.loaded) window.loadMyReviewNotes(false);
    if (demoMode || !currentJobId) return;
    try {
      const res = await apiFetch(`/api/jobs/${currentJobId}/vendors?only_review=${onlyReview ? 'true' : 'false'}`);
      if (!res.ok) return;
      const d = await res.json();
      currentVendorGroups = d.vendors || [];
      currentVendorLocations = d.locations || [];
      renderVendorGroups();
    } catch (_) {}
  }
