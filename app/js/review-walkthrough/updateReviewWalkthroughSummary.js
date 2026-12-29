function updateReviewWalkthroughSummary() {
  var el = document.getElementById('wt-step1-stats');
  if (!el) return;
  var jd = (typeof currentJobData !== 'undefined' && currentJobData) ? currentJobData : {};
  var accts = Array.isArray(jd.accounts) ? jd.accounts : [];
  var txList = (typeof currentTxns !== 'undefined' && Array.isArray(currentTxns)) ? currentTxns : [];
  var total = Number(jd.total_transactions || jd.txn_count || txList.length || 0);
  var needRev = (jd.needs_review_count != null) ? Number(jd.needs_review_count) : 0;
  if (jd.needs_review_count == null) {
    for (var i = 0; i < txList.length; i++) {
      if (txList[i] && txList[i].needs_review) needRev++;
    }
  }
  var cleanAccts = 0;
  var acctRows = accts.map(function (a) {
    var vc = Number(a.variance_cents || 0);
    if (vc === 0) cleanAccts++;
    var vBadge = (vc === 0)
      ? '<span class="badge badge-blue">$0.00 Tie-Out</span>'
      : '<span class="badge badge-amber">Variance $' + (Math.abs(vc) / 100).toFixed(2) + '</span>';
    return '<tr><td><strong>' + escHtml(a.bank_name || 'Bank Account') + '</strong> <span style="color:#526277;font-size:12px;">' + escHtml(a.account_mask || '') + '</span></td>' +
      '<td class="num">' + Number(a.statements_count || 1) + '</td>' +
      '<td>' + vBadge + '</td></tr>';
  }).join('');

  var acctTable = accts.length
    ? '<div style="margin-top:14px;border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;"><table style="width:100%;border-collapse:collapse;font-size:13px;"><thead><tr style="background:#F5F8FC;"><th style="text-align:left;padding:8px 12px;color:#0B1B34;">Account &amp; Bank</th><th style="text-align:right;padding:8px 12px;color:#0B1B34;">Files</th><th style="text-align:left;padding:8px 12px;color:#0B1B34;">Balance Check</th></tr></thead><tbody>' + acctRows + '</tbody></table></div>'
    : '<div style="margin-top:12px;font-size:13px;color:#526277;">Upload statements in the Uploads tab to see detected accounts and balance checks here.</div>';

  el.innerHTML =
    '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(160px,1fr));gap:10px;margin-top:10px;">' +
    '<div style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:10px;padding:12px;"><div style="font-size:11.5px;color:#526277;font-weight:600;text-transform:uppercase;">Detected Accounts</div><div style="font-size:20px;font-weight:700;color:#0B1B34;margin-top:2px;">' + accts.length + ' <span style="font-size:12px;font-weight:500;color:#1D5BFF;">(' + cleanAccts + ' tied out)</span></div></div>' +
    '<div style="background:#F5F8FC;border:1px solid #E2E8F0;border-radius:10px;padding:12px;"><div style="font-size:11.5px;color:#526277;font-weight:600;text-transform:uppercase;">Total Transactions</div><div style="font-size:20px;font-weight:700;color:#0B1B34;margin-top:2px;">' + total.toLocaleString() + '</div></div>' +
    '<div style="background:#EEF4FF;border:1px solid #BFDBFE;border-radius:10px;padding:12px;"><div style="font-size:11.5px;color:#1D5BFF;font-weight:600;text-transform:uppercase;">Needs Review</div><div style="font-size:20px;font-weight:700;color:#0B1B34;margin-top:2px;">' + needRev.toLocaleString() + '</div></div>' +
    '</div>' + acctTable +
    '<div id="wt-step1-statements" style="margin-top:14px;"></div>';

  if (typeof apiFetch === 'function') {
    apiFetch('/api/jobs/all/statements').then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
      var box = document.getElementById('wt-step1-statements');
      if (!box || !d || !Array.isArray(d.statements) || !d.statements.length) return;
      var fmtM = function (c) {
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
      box.innerHTML =
        '<div style="border:1px solid #E2E8F0;border-radius:10px;overflow:hidden;"><div style="max-height:420px;overflow-y:auto;"><table style="width:100%;border-collapse:collapse;font-size:12.5px;"><thead style="position:sticky;top:0;z-index:1;"><tr style="background:#F5F8FC;"><th style="text-align:left;padding:8px 10px;color:#0B1B34;">Extracted Statement (' + d.statements.length + ')</th><th style="text-align:left;padding:8px 10px;color:#0B1B34;">Period &amp; Source</th><th style="text-align:right;padding:8px 10px;color:#0B1B34;">Opening → Closing</th><th style="text-align:right;padding:8px 10px;color:#0B1B34;">Rows</th><th style="text-align:right;padding:8px 10px;color:#0B1B34;">Rebuild</th></tr></thead><tbody>' +
        d.statements.map(function (s) {
          return '<tr>' +
            '<td style="padding:8px 10px;border-top:1px solid #E2E8F0;"><strong>' + escHtml(s.bank_name || '') + '</strong> ' + escHtml(s.account_mask || '') + '<div style="font-size:11px;color:#526277;">' + escHtml(s.source_file || '') + (s.account_holder_name ? ' · ' + escHtml(s.account_holder_name) : '') + '</div></td>' +
            '<td style="padding:8px 10px;border-top:1px solid #E2E8F0;">' + escHtml((s.statement_start || '?') + ' → ' + (s.statement_end || '?')) + '<div style="font-size:11px;color:#526277;">' + escHtml(fmtType(s.account_type)) + ' · ' + escHtml(fmtSrc(s.extraction_source)) + '</div></td>' +
            '<td class="num" style="text-align:right;padding:8px 10px;border-top:1px solid #E2E8F0;white-space:nowrap;">' + fmtM(s.opening_balance_cents) + ' → ' + fmtM(s.closing_balance_cents) + '</td>' +
            '<td class="num" style="text-align:right;padding:8px 10px;border-top:1px solid #E2E8F0;">' + Number(s.row_count || 0) + '</td>' +
            '<td style="text-align:right;padding:8px 10px;border-top:1px solid #E2E8F0;"><button type="button" class="btn btn-outline btn-sm" onclick="openRebuiltStatement(\'' + escHtml(s.id) + '\')">Rebuild Statement</button></td>' +
            '</tr>';
        }).join('') + '</tbody></table></div></div>';
    }).catch(function () {});
  }
}
