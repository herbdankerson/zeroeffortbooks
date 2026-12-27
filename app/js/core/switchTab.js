function switchTab(tab) {
    ['overview','uploads','review','vendors','exports','billing','account','mcp','my-rules','global-rules'].forEach(t => {
      document.getElementById(`panel-${t}`).classList.toggle('hidden', t !== tab);
      const btn = document.querySelector(`.nav-item[data-tab="${t}"]`);
      if (btn) btn.classList.toggle('active', t === tab);
    });
    const titles = {
      overview: ['Overview & Documents', 'Encrypted bookkeeping workspace with penny-exact balance verification.'],
      uploads: ['Upload Statements', 'Drop PDF statements for instant extraction and reconciliation.'],
      review: ['Needs Review', 'Confirm flagged vendors once so future statements categorize automatically.'],
      vendors: ['Vendors Directory', 'Filter vendors by city and date range, then toggle Business vs Personal rules in one click.'],
      exports: ['Exports & Vault', 'Download CPA-ready packs and shred raw PDFs upon approval.'],
      billing: ['Billing & Payments', 'Choose your billing mode, see what you paid for, and review itemized quotes before paying.'],
      account: ['Account & Data', 'Manage your profile, Postgres preferences, linked logins, legal agreements, and data deletion.'],
      mcp: ['MCP & Connections', 'Connect AI assistants via hosted Client MCP or sync an approved local folder right in your browser.'],
      'my-rules': ['My Rules', 'Audit your saved cross-account vendor rules and remove any that no longer apply.'],
      'global-rules': ['Backend Global Rules Audit', 'Owner-only read-only audit of global rail patterns, vendor aliases, and learned statement formats.']
    };
    document.getElementById('page-title').textContent = titles[tab][0];
    document.getElementById('page-subtitle').textContent = titles[tab][1];
    if (tab === 'billing' && typeof loadBillingTab === 'function') loadBillingTab();
    if (tab === 'review' && typeof loadReceipts === 'function') loadReceipts();
    if (tab === 'review' && typeof loadStructuredReviewReport === 'function') loadStructuredReviewReport();
    if (tab === 'vendors' && typeof loadVendorsDirectory === 'function') loadVendorsDirectory();
    if (tab === 'mcp' && typeof loadMcpTab === 'function') loadMcpTab();
    if (tab === 'review' && typeof loadMyReviewNotes === 'function') loadMyReviewNotes();
    if (tab === 'my-rules' && typeof loadMyRulesAudit === 'function') loadMyRulesAudit();
    if (tab === 'global-rules' && typeof loadOwnerGlobalRules === 'function') loadOwnerGlobalRules();
  }
