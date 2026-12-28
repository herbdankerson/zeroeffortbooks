window.renderOwnerGlobalRules = function () {
    var box = document.getElementById('gr-table-container');
    var pill = document.getElementById('gr-shown-pill');
    if (!box || !grState.data) return;
    var q = (document.getElementById('gr-search')?.value || '').trim().toLowerCase();

    if (grState.subTab === 'rails') {
      var rails = (grState.data.global_rail_patterns || []).filter(function (r) {
        if (!q) return true;
        return [r.rail_name, r.pattern_type, r.pattern, r.tx_kind_default, r.notes].filter(Boolean).join(' ').toLowerCase().indexOf(q) !== -1;
      });
      if (pill) pill.textContent = rails.length + ' / ' + (grState.data.counts?.global_rail_patterns ?? rails.length) + ' rows';
      box.innerHTML = '<table><thead><tr><th>Rail</th><th>Type &amp; Pattern</th><th>Defaults</th><th>Priority</th><th>Status</th><th>Notes</th></tr></thead><tbody>' +
        rails.map(function (r) {
          return '<tr><td><strong>' + escHtml(r.rail_name) + '</strong></td>' +
            '<td><span class="badge badge-slate" style="margin-right:6px;">' + escHtml(r.pattern_type) + '</span><code>' + escHtml(r.pattern) + '</code></td>' +
            '<td>' + (r.tx_kind_default ? '<span class="badge badge-blue">' + escHtml(r.tx_kind_default) + '</span> ' : '') + (r.is_transfer_default ? '<span class="badge badge-slate">Transfer</span>' : '') + '</td>' +
            '<td class="num">' + escHtml(r.priority) + '</td>' +
            '<td><span class="badge ' + (r.active ? 'badge-blue' : 'badge-slate') + '">' + (r.active ? 'Active' : 'Inactive') + '</span></td>' +
            '<td style="font-size:13px;color:var(--muted);">' + escHtml(r.notes || '—') + '</td></tr>';
        }).join('') + '</tbody></table>';
      return;
    }

    if (grState.subTab === 'aliases') {
      var items = (grState.data.global_vendor_aliases?.items || []).filter(function (a) {
        var c = a.confidence;
        if (grState.band === 'high' && !(c != null && c >= 0.85)) return false;
        if (grState.band === 'mid' && !(c != null && c >= 0.72 && c < 0.85)) return false;
        if (grState.band === 'low' && !(c != null && c >= 0.50 && c < 0.72)) return false;
        if (grState.band === 'under50' && !(c == null || c < 0.50)) return false;
        if (!q) return true;
        return [a.canonical_vendor, a.match_pattern, a.match_type, a.category_hint, a.created_by].filter(Boolean).join(' ').toLowerCase().indexOf(q) !== -1;
      });
      if (pill) pill.textContent = items.length + ' / ' + (grState.data.counts?.global_vendor_aliases ?? items.length) + ' rows';
      box.innerHTML = '<table><thead><tr><th>Canonical Vendor</th><th>Match Pattern</th><th>Category Hint</th><th style="text-align:right;">Confidence</th><th>Status</th><th>Updated</th></tr></thead><tbody>' +
        items.slice(0, 250).map(function (a) {
          return '<tr><td><strong>' + escHtml(a.canonical_vendor) + '</strong>' + (a.created_by ? '<div style="font-size:11.5px;color:var(--light);">' + escHtml(a.created_by) + '</div>' : '') + '</td>' +
            '<td><span class="badge badge-slate" style="margin-right:6px;">' + escHtml(a.match_type) + '</span><code>' + escHtml(a.match_pattern) + '</code></td>' +
            '<td>' + (a.category_hint ? '<span class="badge badge-blue">' + escHtml(a.category_hint) + '</span>' : '—') + '</td>' +
            '<td class="num" style="text-align:right;">' + (a.confidence != null ? Number(a.confidence).toFixed(2) : 'null') + '</td>' +
            '<td><span class="badge ' + (a.verified ? 'badge-blue' : 'badge-amber') + '">' + (a.verified ? 'Verified' : 'Unverified') + '</span></td>' +
            '<td class="num" style="white-space:nowrap;color:var(--muted);">' + escHtml(fmtDate(a.updated_at)) + '</td></tr>';
        }).join('') +
        (items.length > 250 ? '<tr><td colspan="6" style="color:var(--muted);text-align:center;">Showing first 250 matching rows — narrow your search or confidence band to inspect further.</td></tr>' : '') +
        '</tbody></table>';
      return;
    }

    var vf = document.getElementById('gr-fmt-verified')?.value || 'all';
    var fmts = (grState.data.learned_formats || []).filter(function (f) {
      if (vf === 'verified' && !f.verified) return false;
      if (vf === 'unverified' && f.verified) return false;
      if (!q) return true;
      return [f.bank_name, f.fingerprint, f.sample_file, f.verified_by].filter(Boolean).join(' ').toLowerCase().indexOf(q) !== -1;
    });
    if (pill) pill.textContent = fmts.length + ' / ' + (grState.data.counts?.learned_formats ?? fmts.length) + ' rows';
    box.innerHTML = '<table><thead><tr><th>Bank / Format</th><th>Fingerprint</th><th>Completeness</th><th>Scope &amp; Verification</th><th style="text-align:right;">Samples</th><th>Updated</th><th>Parser Spec</th></tr></thead><tbody>' +
      fmts.map(function (f) {
        var key = String(f.id);
        var open = Boolean(grState.expandedFormats[key]);
        var comp = f.completeness || {};
        var score = (comp.score != null) ? Number(comp.score) : 0;
        var total = (comp.total != null) ? Number(comp.total) : 6;
        var missing = Array.isArray(comp.missing) ? comp.missing : [];
        var compBadge = '<span class="badge ' + (score >= total ? 'badge-blue' : 'badge-amber') + '">' + score + ' / ' + total + '</span>' +
          (missing.length ? '<div style="font-size:11px;color:var(--muted);margin-top:3px;">Missing: ' + escHtml(missing.join(', ')) + '</div>' : '');
        var scopeBadge = '<span class="badge ' + (f.is_global ? 'badge-blue' : 'badge-slate') + '" style="margin-right:4px;">' + (f.is_global ? 'Global' : 'User Draft') + '</span>';
        return '<tr><td><strong>' + escHtml(f.bank_name || 'Unnamed Format') + '</strong>' + (f.sample_file ? '<div style="font-size:12px;color:var(--light);">' + escHtml(f.sample_file) + '</div>' : '') + '</td>' +
          '<td><code>' + escHtml(f.fingerprint) + '</code></td>' +
          '<td>' + compBadge + '</td>' +
          '<td>' + scopeBadge + '<span class="badge ' + (f.verified ? 'badge-blue' : 'badge-amber') + '">' + (f.verified ? 'Verified' : 'Pending') + '</span></td>' +
          '<td class="num" style="text-align:right;">' + Number(f.sample_count || 0) + '</td>' +
          '<td class="num" style="white-space:nowrap;color:var(--muted);">' + escHtml(fmtDate(f.updated_at)) + '</td>' +
          '<td><button type="button" class="btn btn-outline btn-sm" onclick="toggleGlobalFormatJson(\'' + escHtml(key) + '\')">' + (open ? 'Hide JSON' : 'Inspect JSON') + '</button></td></tr>' +
          (open ? '<tr><td colspan="7" style="background:var(--bg-mist);"><pre class="zeb-json-pre">' + escHtml(JSON.stringify(f.parser_spec || {}, null, 2)) + '</pre></td></tr>' : '');
      }).join('') + '</tbody></table>';
  };
