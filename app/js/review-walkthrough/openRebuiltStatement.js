async function openRebuiltStatement(statementId) {
  if (!statementId) return;
  var existing = document.getElementById('zeb-rebuild-modal');
  if (existing) existing.remove();

  var modal = document.createElement('div');
  modal.id = 'zeb-rebuild-modal';
  modal.style.cssText = 'position:fixed;inset:0;z-index:9999;background:rgba(11,27,52,0.55);display:flex;align-items:center;justify-content:center;padding:20px;';
  modal.innerHTML = '<div style="background:#FFFFFF;border-radius:14px;max-width:960px;width:100%;max-height:88vh;overflow:auto;padding:24px;box-shadow:0 20px 50px rgba(11,27,52,0.28);color:#0B1B34;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;"><strong style="font-size:16px;">Rebuilding Statement...</strong><button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById(\'zeb-rebuild-modal\').remove()">Close</button></div><div id="zeb-rebuild-body" style="font-size:13px;color:#526277;">Loading complete extracted statement...</div></div>';
  document.body.appendChild(modal);

  try {
    var res = await apiFetch('/api/statements/' + encodeURIComponent(statementId) + '/rebuild');
    var data = await res.json();
    var body = document.getElementById('zeb-rebuild-body');
    if (!body) return;
    if (!res.ok) {
      body.textContent = data.detail || 'Could not load rebuilt statement.';
      return;
    }
    var st = data.statement || {};
    var tie = data.tie_out || {};
    var fmtMoney = function (c) {
      if (c == null) return '—';
      var n = Number(c) / 100;
      return (n < 0 ? '-$' : '$') + Math.abs(n).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    };

    var fmtType = function (t) {
      var map = { business_checking: 'Business Checking', checking: 'Checking', savings: 'Savings', credit_card: 'Credit Card', p2p_wallet: 'P2P Wallet', deposit_account: 'Deposit Account' };
      return map[String(t || '').toLowerCase()] || (t || 'Account');
    };
    var fmtSrc = function (src) {
      var s = String(src || '').toLowerCase();
      if (s.indexOf('csv') >= 0) return 'CSV Import';
      if (s.indexOf('tesseract') >= 0 || s.indexOf('ocr') >= 0 || s.indexOf('scan') >= 0) return 'OCR Scan';
      return 'Digital PDF';
    };

    var hdr = modal.querySelector('strong');
    if (hdr) hdr.textContent = (st.bank_name || 'Statement') + ' ' + (st.account_mask || '') + ' — ' + (st.source_file || '');

    var metaHtml =
      '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;margin-bottom:16px;">' +
      '<div style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;"><div style="font-size:11px;color:#526277;text-transform:uppercase;">Account Holder / DBA</div><div style="font-weight:700;color:#0B1B34;margin-top:2px;">' + escHtml(st.account_holder_name || '—') + (st.dba_name ? '<div style="font-size:11.5px;color:#1D5BFF;">DBA ' + escHtml(st.dba_name) + '</div>' : '') + '</div></div>' +
      '<div style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;"><div style="font-size:11px;color:#526277;text-transform:uppercase;">Statement Period</div><div style="font-weight:700;color:#0B1B34;margin-top:2px;">' + escHtml((st.statement_start || '?') + ' → ' + (st.statement_end || '?')) + '<div style="font-size:11px;color:#526277;">' + escHtml(fmtType(st.account_type)) + ' · ' + escHtml(fmtSrc(st.extraction_source)) + '</div></div></div>' +
      '<div style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:8px;padding:10px;"><div style="font-size:11px;color:#526277;text-transform:uppercase;">Opening → Closing</div><div style="font-weight:700;color:#0B1B34;margin-top:2px;">' + fmtMoney(tie.opening_balance_cents) + ' → ' + fmtMoney(tie.closing_balance_cents) + '</div></div>' +
      '<div style="background:#EEF4FF;border:1px solid #BFDBFE;border-radius:8px;padding:10px;"><div style="font-size:11px;color:#1D5BFF;text-transform:uppercase;">Tie-Out Variance</div><div style="font-weight:700;color:#0B1B34;margin-top:2px;">' + fmtMoney(tie.variance_cents) + ' <span style="font-size:11.5px;color:#526277;">(' + Number(data.row_count || 0) + ' rows)</span></div></div>' +
      '</div>';

    var sumList = Array.isArray(tie.printed_section_summaries) ? tie.printed_section_summaries : [];
    var sumHtml = sumList.length
      ? '<div style="margin-bottom:16px;"><div style="font-size:12px;font-weight:700;color:#0B1B34;text-transform:uppercase;margin-bottom:6px;">Printed Statement Summary</div><table style="width:100%;border-collapse:collapse;font-size:12.5px;border:1px solid #E2E8F0;"><thead><tr style="background:#F5F8FC;"><th style="text-align:left;padding:6px 10px;">Section</th><th style="text-align:right;padding:6px 10px;">Printed Count</th><th style="text-align:right;padding:6px 10px;">Printed Total</th></tr></thead><tbody>' +
        sumList.map(function (s) {
          return '<tr><td style="padding:6px 10px;border-top:1px solid #E2E8F0;">' + escHtml(s.label || '') + '</td><td class="num" style="text-align:right;padding:6px 10px;border-top:1px solid #E2E8F0;">' + (s.printed_count != null ? s.printed_count : '—') + '</td><td class="num" style="text-align:right;padding:6px 10px;border-top:1px solid #E2E8F0;">' + fmtMoney(s.printed_cents) + '</td></tr>';
        }).join('') + '</tbody></table></div>'
      : '';

    var secs = Array.isArray(data.sections) ? data.sections : [];
    var secsHtml = secs.map(function (sec) {
      var rowsHtml = (sec.rows || []).map(function (r) {
        var metaBits = [];
        if (r.check_number) metaBits.push('Check #' + escHtml(r.check_number));
        if (r.ach_sec_code) metaBits.push(escHtml(r.ach_sec_code));
        if (r.card_last4) metaBits.push('Card ' + escHtml(r.card_last4));
        if (r.funding_account_hint) metaBits.push('Funded by ' + escHtml(r.funding_account_hint));
        if (r.fee_cents) metaBits.push('Fee ' + fmtMoney(r.fee_cents));
        return '<tr>' +
          '<td class="num" style="padding:6px 8px;border-top:1px solid #E2E8F0;white-space:nowrap;">' + escHtml(String(r.txn_date || '').slice(0, 10)) + '</td>' +
          '<td style="padding:6px 8px;border-top:1px solid #E2E8F0;"><div>' + escHtml(r.description || '') + '</div>' + (metaBits.length ? '<div style="font-size:11px;color:#1D5BFF;margin-top:2px;">' + metaBits.join(' · ') + '</div>' : '') + '</td>' +
          '<td style="padding:6px 8px;border-top:1px solid #E2E8F0;"><span class="badge badge-slate">' + escHtml(r.tx_kind || '') + '</span></td>' +
          '<td class="num" style="text-align:right;padding:6px 8px;border-top:1px solid #E2E8F0;white-space:nowrap;font-weight:600;">' + fmtMoney(r.amount_cents) + '</td>' +
          '<td class="num" style="text-align:right;padding:6px 8px;border-top:1px solid #E2E8F0;white-space:nowrap;color:#526277;">' + fmtMoney(r.running_balance_cents) + '</td>' +
          '</tr>';
      }).join('');
      return '<div style="margin-bottom:16px;"><div style="display:flex;justify-content:space-between;align-items:center;background:#0B1B34;color:#FFFFFF;padding:7px 12px;border-radius:8px 8px 0 0;font-size:12.5px;font-weight:600;"><span>' + escHtml(sec.section || 'Transactions') + ' (' + Number(sec.count || 0) + ')</span><span>' + fmtMoney(sec.sum_cents) + '</span></div>' +
        '<table style="width:100%;border-collapse:collapse;font-size:12.5px;border:1px solid #E2E8F0;border-top:none;"><thead><tr style="background:#F5F8FC;"><th style="text-align:left;padding:6px 8px;">Date</th><th style="text-align:left;padding:6px 8px;">Description &amp; Metadata</th><th style="text-align:left;padding:6px 8px;">Kind</th><th style="text-align:right;padding:6px 8px;">Amount</th><th style="text-align:right;padding:6px 8px;">Balance</th></tr></thead><tbody>' + rowsHtml + '</tbody></table></div>';
    }).join('');

    var dbals = Array.isArray(data.daily_balances) ? data.daily_balances : [];
    var dbHtml = dbals.length
      ? '<div style="margin-bottom:14px;"><div style="font-size:12px;font-weight:700;color:#0B1B34;text-transform:uppercase;margin-bottom:6px;">Daily Ending Balances (' + dbals.length + ')</div><div style="display:flex;flex-wrap:wrap;gap:6px;">' +
        dbals.map(function (d) {
          return '<span style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:6px;padding:4px 8px;font-size:11.5px;"><strong>' + escHtml(d.date) + '</strong>: ' + fmtMoney(d.balance_cents) + '</span>';
        }).join('') + '</div></div>'
      : '';

    var proofs = Array.isArray(data.proof_pages) ? data.proof_pages : [];
    var proofHtml = proofs.length
      ? '<div><div style="font-size:12px;font-weight:700;color:#0B1B34;text-transform:uppercase;margin-bottom:6px;">Supporting Proof Pages (' + proofs.length + ')</div>' +
        proofs.map(function (p) {
          return '<div style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:6px;padding:8px 10px;font-size:12px;margin-bottom:6px;"><strong>Page ' + Number(p.page || 0) + ':</strong> ' + escHtml(p.excerpt || '') + '</div>';
        }).join('') + '</div>'
      : '';

    body.innerHTML = metaHtml + sumHtml + secsHtml + dbHtml + proofHtml;
  } catch (err) {
    var b = document.getElementById('zeb-rebuild-body');
    if (b) b.textContent = 'Error loading statement rebuild: ' + String(err);
  }
}
