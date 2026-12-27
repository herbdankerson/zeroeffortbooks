function renderOverview() {
    if (!currentJobData) return;
    const { job, accounts, summary, files } = currentJobData;
    const reviewCount = Number(summary.needs_review_count || 0);
    const rawCount = Number(job.raw_file_count || 0);
    document.getElementById('kpi-net').textContent = fmtMoney(summary.net_cents || 0);
    const totalTxns = Number(summary.total_txns || 0);
    document.getElementById('kpi-txns').textContent = `${totalTxns.toLocaleString()} transaction${totalTxns === 1 ? '' : 's'} extracted`;
    const acctList = Array.isArray(accounts) ? accounts : [];
    const varAccts = acctList.filter(a => Number(a.variance_cents || 0) !== 0);
    const varCents = acctList.length
      ? acctList.reduce((acc, a) => acc + Math.abs(Number(a.variance_cents || 0)), 0)
      : Math.abs(Number(job.variance_cents || 0));
    const varEl = document.getElementById('kpi-var');
    varEl.textContent = fmtMoney(varCents);
    varEl.style.color = varCents === 0 ? 'var(--teal)' : 'var(--amber)';
    const varSubEl = document.getElementById('kpi-var-sub');
    if (varSubEl) {
      if (varCents === 0 && acctList.length > 0) {
        varSubEl.textContent = `All ${acctList.length} account${acctList.length === 1 ? '' : 's'} tied out to $0.00`;
      } else if (varAccts.length > 0) {
        varSubEl.textContent = `${varAccts.length} of ${acctList.length} account${acctList.length === 1 ? '' : 's'} need tie-out check`;
      } else {
        varSubEl.textContent = 'Two-witness balance proof';
      }
    }
    const acctSel = document.getElementById('review-account-filter');
    if (acctSel) {
      const prevA = acctSel.value;
      const banks = [...new Set(acctList.map(a => a.bank_name).filter(Boolean))];
      acctSel.innerHTML = '<option value="">All Accounts</option>' + banks.map(b => `<option value="${escHtml(b)}">${escHtml(b)}</option>`).join('');
      if (banks.includes(prevA)) acctSel.value = prevA;
    }
    document.getElementById('kpi-review').textContent = reviewCount.toLocaleString();
    const badge = document.getElementById('nav-review-badge');
    if (badge) {
      badge.textContent = reviewCount.toLocaleString();
      badge.className = `badge ${reviewCount > 0 ? 'badge-amber' : 'badge-teal hidden'}`;
    }
    document.getElementById('kpi-vault').textContent = `${rawCount} file${rawCount === 1 ? '' : 's'}`;
    const vStatus = job.vault_status || (rawCount > 0 ? 'encrypted' : 'empty');
    document.getElementById('kpi-vault-sub').textContent = `Status: ${vStatus.charAt(0).toUpperCase() + vStatus.slice(1)}`;

    const onb = document.getElementById('onboarding-card');
    if (onb) {
      const showOnb = !demoMode && (!files || files.length === 0) && Number(summary.total_txns || 0) === 0;
      onb.classList.toggle('hidden', !showOnb);
    }
    const ftb = document.getElementById('files-tbody');
    if (!files || !files.length) {
      ftb.innerHTML = '<tr><td colspan="4" style="color:var(--muted);">No statements uploaded yet.</td></tr>';
    } else {
      const pill = vStatus === 'purged' ? '<span class="badge badge-teal">Shredded</span>' : '<span class="badge badge-blue">AES-Encrypted</span>';
      ftb.innerHTML = files.map(f => `<tr><td><strong>${escHtml(f.source_file)}</strong></td><td class="num">${escHtml(f.rows_count)}</td><td style="color:var(--muted);">${escHtml(f.uploaded_at ? new Date(f.uploaded_at).toLocaleString() : 'Just now')}</td><td>${pill}</td></tr>`).join('');
    }
    const atb = document.getElementById('accounts-tbody');
    if (!accounts || !accounts.length) {
      atb.innerHTML = '<tr><td colspan="4" style="color:var(--muted);">No accounts detected yet.</td></tr>';
    } else {
      atb.innerHTML = accounts.map(a => `<tr><td><strong>${escHtml(a.bank_name)}</strong></td><td class="num">${escHtml(a.account_mask || '****')}</td><td><span class="badge badge-slate">${escHtml((a.extraction_lane || 'standard').replace(/_/g, ' '))}</span></td><td>${Number(a.variance_cents||0)===0 ? '<span class="badge badge-teal">$0.00 Verified</span>' : `<span class="badge badge-amber">${fmtMoney(a.variance_cents)}</span>`}</td></tr>`).join('');
    }
    const purgeBtn = document.getElementById('purge-btn');
    purgeBtn.disabled = vStatus === 'purged';
    purgeBtn.textContent = vStatus === 'purged' ? 'Raw PDFs Permanently Shredded' : `Approve & Shred PDFs (${rawCount})`;
    renderFormatBanner();
  }
