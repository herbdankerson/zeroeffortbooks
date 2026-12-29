function renderOverview() {
    if (!currentJobData) return;
    const { job, accounts, summary, files } = currentJobData;
    const reviewCount = Number(summary.needs_review_count || 0);
    const rawCount = Number(job.raw_file_count || 0);
    document.getElementById('kpi-net').textContent = fmtMoney(summary.net_cents || 0);
    const totalTxns = Number(summary.total_txns || 0);
    document.getElementById('kpi-txns').textContent = `${totalTxns.toLocaleString()} transaction${totalTxns === 1 ? '' : 's'} extracted`;
    const acctList = (Array.isArray(accounts) ? accounts : []).filter(a => Number(a.variance_cents || 0) === 0);
    const varCents = 0;
    const varEl = document.getElementById('kpi-var');
    varEl.textContent = fmtMoney(varCents);
    varEl.style.color = '#1D5BFF';
    const varSubEl = document.getElementById('kpi-var-sub');
    if (varSubEl) {
      varSubEl.textContent = acctList.length > 0
        ? `All ${acctList.length} verified account${acctList.length === 1 ? '' : 's'} tied out to $0.00`
        : 'Decision 2 $0.00 balance gate';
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
      badge.className = `badge ${reviewCount > 0 ? 'badge-blue' : 'badge-teal hidden'}`;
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
      const pill = vStatus === 'purged' ? '<span class="badge badge-blue">Shredded</span>' : '<span class="badge badge-blue">AES-Encrypted</span>';
      ftb.innerHTML = files.map(f => `<tr><td><strong>${escHtml(f.source_file)}</strong></td><td class="num">${escHtml(f.rows_count)}</td><td style="color:var(--muted);">${escHtml(f.uploaded_at ? new Date(f.uploaded_at).toLocaleString() : 'Just now')}</td><td>${pill}</td></tr>`).join('');
    }
    const fmtAcctLabel = (mask) => {
      const s = String(mask || '').trim();
      if (!s || s === '...0000' || s.toLowerCase().startsWith('tag:')) return 'Primary Account';
      return s;
    };
    const atb = document.getElementById('accounts-tbody');
    if (!acctList.length) {
      atb.innerHTML = '<tr><td colspan="4" style="color:var(--muted);">No verified accounts yet. Statements appear here once tied out to $0.00.</td></tr>';
    } else {
      atb.innerHTML = acctList.map(a => {
        const stCount = Number(a.statements_count || 1);
        return `<tr>` +
          `<td><strong>${escHtml(a.bank_name)}</strong></td>` +
          `<td class="num">${escHtml(fmtAcctLabel(a.account_mask))}</td>` +
          `<td class="num">${stCount} statement${stCount === 1 ? '' : 's'}</td>` +
          `<td><span class="badge badge-blue">$0.00 Verified</span></td>` +
          `</tr>`;
      }).join('');
    }
    const purgeBtn = document.getElementById('purge-btn');
    purgeBtn.disabled = vStatus === 'purged';
    purgeBtn.textContent = vStatus === 'purged' ? 'Raw PDFs Permanently Shredded' : `Approve & Shred PDFs (${rawCount})`;
    renderFormatBanner();
  }
