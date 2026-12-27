window.renderVendorCardNoteBar = function (idx, vendorNorm) {
    var vn = String(vendorNorm || '').trim().toLowerCase();
    var vNotes = (window._zebNotesState.notes || []).filter(function (n) {
      return n.status === 'open' && n.scope_type === 'vendor' && String(n.vendor_norm || '').trim().toLowerCase() === vn;
    });
    var chips = vNotes.length
      ? '<div class="vendor-note-chips">' + vNotes.map(function (n) {
          return '<span class="vendor-note-chip">' +
            '<span><strong>Note:</strong> ' + escHtml(n.note_text) + '</span>' +
            '<button type="button" class="vendor-note-chip-del" aria-label="Delete note" title="Delete note" onclick="deleteReviewNote(\'' + escHtml(n.id) + '\')">&times;</button>' +
          '</span>';
        }).join('') + '</div>'
      : '';
    var safeVn = encodeURIComponent(String(vendorNorm || ''));
    return '<div class="vendor-note-bar">' +
      chips +
      '<div class="vendor-note-form">' +
        '<input type="text" id="vg-note-input-' + idx + '" class="vendor-note-input" placeholder="Tell the assistant how to sort this vendor (e.g. Personal, or Business in Sarasota)…" aria-label="Note for ' + escHtml(vendorNorm || 'vendor') + '" onkeydown="if(event.key===\'Enter\'){event.preventDefault();sendVendorReviewNote(' + idx + ',decodeURIComponent(\'' + safeVn + '\'));}">' +
        '<button type="button" class="btn btn-blue btn-sm vendor-note-send-btn" onclick="sendVendorReviewNote(' + idx + ',decodeURIComponent(\'' + safeVn + '\'))">Send</button>' +
        '<button type="button" class="btn btn-outline btn-sm" title="Queue note for later without sending immediately" onclick="saveVendorReviewNote(' + idx + ',decodeURIComponent(\'' + safeVn + '\'))">Queue</button>' +
      '</div>' +
    '</div>';
  };
