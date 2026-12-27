window.saveTxnReviewNote = async function (txnId, vendorNorm) {
    var inp = document.getElementById('txn-note-input-' + txnId);
    if (!inp) return;
    var text = (inp.value || '').trim();
    if (!text) { inp.focus(); return; }
    if (typeof demoMode !== 'undefined' && demoMode) {
      if (typeof toast === 'function') toast('Sign in to save live notes to your assistant queue.');
      return;
    }
    inp.disabled = true;
    try {
      var res = await apiFetch('/api/notes/my', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: (typeof currentJobId !== 'undefined' ? currentJobId : null),
          scope_type: 'transaction',
          transaction_id: txnId,
          vendor_norm: vendorNorm || null,
          note_text: text
        })
      });
      if (!res || !res.ok) {
        if (typeof toast === 'function') toast('Could not save note.');
        return;
      }
      var data = await res.json();
      if (data.note) window._zebNotesState.notes.push(data.note);
      window._zebNotesState.openCount = Number(data.open_count || window._zebNotesState.notes.length);
      updateNotesBadges();
      if (typeof toast === 'function') toast('Row note queued (' + window._zebNotesState.openCount + ' waiting).');
      if (typeof renderTransactions === 'function') renderTransactions();
    } finally {
      inp.disabled = false;
    }
  };
