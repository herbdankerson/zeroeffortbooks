function sanitizeTxn(t) {
    if (!t || typeof t !== 'object') return null;
    var out = {};
    var keys = [
      'id', 'txn_date', 'description', 'vendor_norm', 'amount_cents',
      'schedule_c_category', 'needs_review', 'ocr_status',
      'source_file', 'source_page'
    ];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (t[k] !== undefined) out[k] = t[k];
    }
    return out;
  }
