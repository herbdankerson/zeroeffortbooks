window.deleteReviewNote = async function (noteId) {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    var qs = (typeof currentJobId !== 'undefined' && currentJobId) ? ('?job_id=' + encodeURIComponent(currentJobId)) : '';
    var res = await apiFetch('/api/notes/my/' + encodeURIComponent(noteId) + qs, { method: 'DELETE' });
    if (!res || !res.ok) return;
    var data = await res.json();
    window._zebNotesState.notes = (window._zebNotesState.notes || []).filter(function (n) { return n.id !== noteId; });
    window._zebNotesState.openCount = Number(data.open_count || 0);
    updateNotesBadges();
    if (typeof renderVendorGroups === 'function') renderVendorGroups();
    if (typeof renderTransactions === 'function' && !document.getElementById('rows-table-wrap')?.classList.contains('hidden')) {
      renderTransactions();
    }
  };
