window.sendTxnReviewNote = async function (txnId, vendorNorm) {
    var inp = document.getElementById('txn-note-input-' + txnId);
    if (!inp) return;
    var text = (inp.value || '').trim();
    if (!text) { inp.focus(); return; }
    await saveTxnReviewNote(txnId, vendorNorm);
    if (typeof openPortalChatWithPrompt === 'function') {
      openPortalChatWithPrompt('Read my notes', true);
    }
  };
