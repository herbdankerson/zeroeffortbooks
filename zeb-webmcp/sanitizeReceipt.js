function sanitizeReceipt(r) {
    if (!r || typeof r !== 'object') return null;
    var out = {};
    var keys = [
      'id', 'merchant', 'receipt_date', 'receipt_number', 'total_cents',
      'payment_last4', 'category', 'status', 'is_duplicate', 'duplicate_reason',
      'matched_transaction_id', 'matched_txn_date', 'matched_txn_amount_cents',
      'original_filename', 'confidence'
    ];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (r[k] !== undefined) out[k] = r[k];
    }
    return out;
  }
