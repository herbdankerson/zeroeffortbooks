function sanitizeJob(j) {
    if (!j || typeof j !== 'object') return null;
    var out = {};
    var keys = [
      'id', 'tax_year', 'cadence', 'stage', 'stage_detail',
      'progress', 'vault_status', 'raw_file_count', 'variance_cents',
      'payment_status', 'format_status'
    ];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (j[k] !== undefined) out[k] = j[k];
    }
    return out;
  }
