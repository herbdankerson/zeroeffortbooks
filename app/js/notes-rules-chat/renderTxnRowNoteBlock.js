window.renderTxnRowNoteBlock = function (txnId, vendorNorm) {
    var tid = String(txnId || '');
    var tNotes = (window._zebNotesState.notes || []).filter(function (n) {
      return n.status === 'open' && n.scope_type === 'transaction' && String(n.transaction_id || '') === tid;
    });
    var chips = tNotes.length
      ? '<div class="vendor-note-chips">' + tNotes.map(function (n) {
          return '<span class="vendor-note-chip">' +
            '<span><strong>Note:</strong> ' + escHtml(n.note_text) + '</span>' +
            '<button type="button" class="vendor-note-chip-del" aria-label="Delete note" title="Delete note" onclick="deleteReviewNote(\'' + escHtml(n.id) + '\')">&times;</button>' +
          '</span>';
        }).join('') + '</div>'
      : '';
    var safeVn = encodeURIComponent(String(vendorNorm || ''));
    return '<div class="txn-note-inline">' +
      chips +
      '<div id="txn-note-form-' + escHtml(tid) + '" class="txn-note-form hidden">' +
        '<input type="text" id="txn-note-input-' + escHtml(tid) + '" placeholder="Note for this transaction…" aria-label="Transaction note" onkeydown="if(event.key===\'Enter\'){event.preventDefault();sendTxnReviewNote(\'' + escHtml(tid) + '\',decodeURIComponent(\'' + safeVn + '\'));}">' +
        '<button type="button" class="btn btn-blue btn-sm" style="padding:4px 9px;font-size:11.5px;" onclick="sendTxnReviewNote(\'' + escHtml(tid) + '\',decodeURIComponent(\'' + safeVn + '\'))">Send</button>' +
        '<button type="button" class="btn btn-outline btn-sm" style="padding:4px 8px;font-size:11.5px;" onclick="saveTxnReviewNote(\'' + escHtml(tid) + '\',decodeURIComponent(\'' + safeVn + '\'))">Queue</button>' +
      '</div>' +
    '</div>';
  };
