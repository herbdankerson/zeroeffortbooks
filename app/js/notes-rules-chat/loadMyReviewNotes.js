window.loadMyReviewNotes = async function (rerenderCards) {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    try {
      var qs = (typeof currentJobId !== 'undefined' && currentJobId)
        ? ('?job_id=' + encodeURIComponent(currentJobId) + '&status=open')
        : '?status=open';
      var res = await apiFetch('/api/notes/my' + qs);
      if (!res || !res.ok) return;
      var data = await res.json();
      window._zebNotesState.notes = data.notes || [];
      window._zebNotesState.openCount = Number(data.open_count || 0);
      window._zebNotesState.loaded = true;
      updateNotesBadges();
      if (rerenderCards !== false) {
        if (typeof renderVendorGroups === 'function' && document.getElementById('vendor-groups-container')) {
          renderVendorGroups();
        }
        if (typeof renderTransactions === 'function' && document.getElementById('txns-tbody') && !document.getElementById('rows-table-wrap')?.classList.contains('hidden')) {
          renderTransactions();
        }
      }
      if (chatState && chatState.open && !chatState.messages.length) {
        renderPortalChatMessages();
      }
    } catch (_) {}
  };
