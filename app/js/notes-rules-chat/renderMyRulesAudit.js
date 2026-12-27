window.renderMyRulesAudit = function () {
    var tb = document.getElementById('mr-tbody');
    var pill = document.getElementById('mr-count-pill');
    if (!tb) return;
    var q = (document.getElementById('mr-search')?.value || '').trim().toLowerCase();
    var sf = document.getElementById('mr-scope-filter')?.value || '';
    var cf = document.getElementById('mr-cat-filter')?.value || '';

    var rows = mrState.rules.filter(function (r) {
      if (sf && r.scope_type !== sf) return false;
      if (cf && r.schedule_c_category !== cf) return false;
      if (!q) return true;
      return [r.vendor_norm, r.schedule_c_category, r.scope_type, r.city_filter, r.state_filter, r.travel_window_name, r.tx_tag, r.source]
        .filter(Boolean).join(' ').toLowerCase().indexOf(q) !== -1;
    });

    if (pill) pill.textContent = 'Showing ' + rows.length + ' of ' + mrState.rules.length;

    if (!rows.length) {
      tb.innerHTML = '<tr><td colspan="5" style="color:var(--muted);text-align:center;padding:24px;">' +
        (mrState.rules.length ? 'No rules match your filter.' : 'No vendor rules saved yet.') + '</td></tr>';
      return;
    }

    tb.innerHTML = rows.map(function (r) {
      var details = [];
      if (r.date_from || r.date_to) details.push((r.date_from || '…') + ' to ' + (r.date_to || '…'));
      if (r.city_filter) details.push('City: ' + r.city_filter);
      if (r.state_filter) details.push('State: ' + r.state_filter);
      if (r.travel_window_name) details.push('Trip: ' + r.travel_window_name);
      if (r.apply_all_accounts) details.push('All accounts');
      var confirming = String(mrState.confirmingId) === String(r.id);
      var deleting = String(mrState.deletingId) === String(r.id);
      var actionHtml = confirming
        ? '<span style="display:inline-flex;gap:6px;">' +
            '<button type="button" class="btn btn-danger btn-sm" ' + (deleting ? 'disabled ' : '') + 'onclick="confirmDeleteMyRule(\'' + escHtml(r.id) + '\')">' + (deleting ? 'Deleting…' : 'Confirm Delete') + '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" ' + (deleting ? 'disabled ' : '') + 'onclick="cancelDeleteMyRule()">Cancel</button>' +
          '</span>'
        : '<button type="button" class="btn btn-outline btn-sm" onclick="askDeleteMyRule(\'' + escHtml(r.id) + '\')">Delete</button>';
      return '<tr>' +
        '<td><strong style="color:var(--navy);">' + escHtml(r.vendor_norm) + '</strong>' +
          (r.source ? '<div style="font-size:12px;color:var(--light);">Source: ' + escHtml(r.source) + ' · Priority ' + escHtml(r.priority) + '</div>' : '') +
        '</td>' +
        '<td><span class="badge badge-slate">' + escHtml(r.scope_type || 'all') + '</span>' +
          (details.length ? '<div style="font-size:12px;color:var(--muted);margin-top:4px;">' + escHtml(details.join(' · ')) + '</div>' : '') +
        '</td>' +
        '<td><span class="badge badge-blue">' + escHtml(r.schedule_c_category) + '</span></td>' +
        '<td class="num" style="white-space:nowrap;color:var(--muted);">' + escHtml(fmtDate(r.created_at)) + '</td>' +
        '<td style="text-align:right;white-space:nowrap;">' + actionHtml + '</td>' +
      '</tr>';
    }).join('');
  };
