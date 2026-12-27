const API_CONFIG_URL = 'https://api.zeroeffortbooks.com/api/config/public';

const DEFAULT_CONFIG = {
    pricing: {
      payg_first_statement_cents: 1000,
      payg_repeat_statement_cents: 600,
      annual_per_account_cents: 5900,
      receipts_tier1_cents_per_100: 1500,
      receipts_tier1_limit: 200,
      receipts_tier2_cents_per_100: 1000,
      currency: 'USD',
      auto_bill_monthly_default: false,
      tier_labels: {
        free: 'Free Preview',
        payg: 'Pay-As-You-Go',
        annual: 'Annual Plan',
        solo: 'Solo Plan',
        pro: 'Pro Plan',
        firm: 'Firm Plan',
        enterprise: 'Enterprise Plan'
      },
      plan_selector_subtitle: 'Choose your billing mode below. Nothing is charged until you explicitly approve a job quote.',
      payg_label: 'Pay-As-You-Go',
      payg_summary: '$10 first statement per account, then $6 repeat statement. Duplicate periods are never double-charged.',
      annual_label: 'Annual ($59 / account / year)',
      annual_summary: 'Saves $17/yr vs. 12 monthly PAYG statements ($76/yr). Covers each detected tax year you approve.',
      receipts_summary: 'receipts: $15/100 first 200, then $10/100',
      billing_policy_note: 'Zero surprise charges — every job shows an itemized quote before payment.'
    },
    site: {
      support_email: 'hello@zeroeffortbooks.com',
      public_mcp_url: 'https://mcp.zeroeffortbooks.com/mcp',
      client_mcp_tools: [
        'list_my_jobs',
        'get_my_receipts',
        'get_my_review_queue',
        'get_my_billing_summary'
      ],
      matching_window_days: 3,
      schedule_c_category_count: 35,
      brand_name: 'ZeroEffortBooks'
    },
    terms: {
      effective_date: '2026-12-26',
      terms_url: '/terms.html',
      privacy_url: '/privacy.html',
      pricing_url: '/pricing.html',
      refund_window_days: 14,
      data_retention_days: 365,
      billing_terms_summary: 'Explicit approval required before any charge. Duplicate statement periods are never double-charged.',
      tax_disclaimer: 'ZeroEffortBooks provides bookkeeping organization and IRS Schedule C form-line summaries for CPA review — not personalized tax or legal advice.'
    },
    irs_rules: {
      framing: 'tax_prep_only',
      authority: 'IRC § 274 & IRS Pub 463',
      disclaimer: 'Raw spend summaries grouped by IRS Schedule C form line for review with your tax preparer or CPA. Not tax advice or filing.'
    }
  };

window.ZEB_CONFIG = {
    pricing: Object.assign({}, DEFAULT_CONFIG.pricing, { tier_labels: Object.assign({}, DEFAULT_CONFIG.pricing.tier_labels) }),
    site: Object.assign({}, DEFAULT_CONFIG.site),
    terms: Object.assign({}, DEFAULT_CONFIG.terms),
    irs_rules: Object.assign({}, DEFAULT_CONFIG.irs_rules),
    loaded: false
  };
