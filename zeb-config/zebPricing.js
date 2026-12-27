window.zebPricing = function () {
    const p = (window.ZEB_CONFIG && window.ZEB_CONFIG.pricing) || DEFAULT_CONFIG.pricing;
    return {
      firstCents: Number(p.payg_first_statement_cents ?? 1000),
      repeatCents: Number(p.payg_repeat_statement_cents ?? 600),
      annualCents: Number(p.annual_per_account_cents ?? 5900),
      rcptT1Cents: Number(p.receipts_tier1_cents_per_100 ?? 1500),
      rcptT1Limit: Number(p.receipts_tier1_limit ?? 200),
      rcptT2Cents: Number(p.receipts_tier2_cents_per_100 ?? 1000),
      currency: p.currency || 'USD',
      autoBillMonthlyDefault: Boolean(p.auto_bill_monthly_default)
    };
  };
