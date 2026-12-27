window.toggleTxnNoteInput = function (txnId) {
    var wrap = document.getElementById('txn-note-form-' + txnId);
    if (!wrap) return;
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden')) {
      var inp = document.getElementById('txn-note-input-' + txnId);
      if (inp) inp.focus();
    }
  };
