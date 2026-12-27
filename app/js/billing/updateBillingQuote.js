function updateBillingQuote() {
    const mode = _getSelectedBillingMode();
    const accts = Math.max(1, parseInt(document.getElementById('bm-accounts')?.value || '1', 10));
    const rcpts = Math.max(0, parseInt(document.getElementById('bm-receipts')?.value || '0', 10));
    const yrCount = 1;
    const p = _getPortalPricing();
    const rcptCents = _calcTieredReceiptsCents(rcpts);
    const stmtCents = mode === 'annual' ? (accts * yrCount * p.annualCents) : (accts * p.firstCents);
    const totalEl = document.getElementById('bm-quote-total');
    const detailEl = document.getElementById('bm-quote-detail');
    if (totalEl) totalEl.textContent = fmtMoney(stmtCents + rcptCents);
    if (detailEl) {
      detailEl.textContent = mode === 'annual'
        ? `${accts} acct × ${yrCount} yr × ${fmtMoney(p.annualCents)} + ${fmtMoney(rcptCents)} receipts`
        : `${accts} first stmt × ${fmtMoney(p.firstCents)} (${fmtMoney(p.repeatCents)} each repeat) + ${fmtMoney(rcptCents)} receipts`;
    }
  }
