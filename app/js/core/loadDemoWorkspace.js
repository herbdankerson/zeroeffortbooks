function loadDemoWorkspace() {
    document.getElementById('sidebar-name').textContent = 'Sample Services LLC';
    document.getElementById('sidebar-email').textContent = 'demo@zeroeffortbooks.com';
    jobsList = [{ id: 'demo-2026', tax_year: 2026, cadence: 'annual', vault_status: 'encrypted', raw_file_count: 2, variance_cents: 0 }];
    renderJobSelector();
    currentJobData = {
      job: jobsList[0],
      accounts: [{ bank_name: 'Chase Business Checking', account_mask: '4821', extraction_lane: 'learned_format_zero_llm', variance_cents: 0 }],
      summary: { net_cents: 4285000, total_txns: 84, needs_review_count: 1 },
      files: [{ source_file: 'Chase_Checking_2026_Q1.pdf', rows_count: 84, uploaded_at: new Date().toISOString() }],
      categories: DEFAULT_CATEGORIES
    };
    currentTxns = [{ id: 'd1', txn_date: '2026-03-14', description: 'THE HOME DEPOT #0241 SARASOTA FL', vendor_norm: 'THE HOME DEPOT', amount_cents: -41825, schedule_c_category: 'Supplies & Materials', needs_review: true }];
    renderOverview(); renderTransactions();
  }
