window.sendVendorReviewNote = async function (idx, vendorNorm) {
    var inp = document.getElementById('vg-note-input-' + idx);
    if (!inp) return;
    var text = (inp.value || '').trim();
    if (!text) { inp.focus(); return; }
    await saveVendorReviewNote(idx, vendorNorm);
    if (typeof openPortalChatWithPrompt === 'function') {
      openPortalChatWithPrompt('Read my notes', true);
    }
  };
