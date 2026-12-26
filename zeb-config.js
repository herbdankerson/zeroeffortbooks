/* ZeroEffortBooks shared live config hydration (Postgres zeb.app_config -> Valkey -> /api/config/public).
 * Non-blocking: static HTML fallback values remain intact for SEO, crawlers, and offline use.
 */
(function () {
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

  window.zebTierLabel = function (slug) {
    const key = String(slug || 'free').trim().toLowerCase();
    const map = (window.ZEB_CONFIG && window.ZEB_CONFIG.pricing && window.ZEB_CONFIG.pricing.tier_labels)
      || DEFAULT_CONFIG.pricing.tier_labels;
    if (map && Object.prototype.hasOwnProperty.call(map, key) && map[key]) {
      return String(map[key]);
    }
    return key.charAt(0).toUpperCase() + key.slice(1) + ' Plan';
  };

  function fmtDollars(cents) {
    const v = Number(cents) / 100;
    return Number.isInteger(v) ? ('$' + v.toFixed(0)) : ('$' + v.toFixed(2));
  }

  function resolvePath(obj, path) {
    return path.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
  }

  function isSafeHref(url) {
    if (typeof url !== 'string') return false;
    const u = url.trim();
    if (!u || u.includes('ops-mcp.')) return false;
    if (u.startsWith('/') && !u.startsWith('//')) return true;
    return /^https:\/\//i.test(u) || /^mailto:[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i.test(u);
  }

  function hydrateDom(cfg) {
    const p = window.zebPricing();
    const payg12Cents = p.firstCents + 11 * p.repeatCents;
    const annualSavingsCents = Math.max(0, payg12Cents - p.annualCents);
    const priceMap = {
      payg_first: fmtDollars(p.firstCents),
      payg_repeat: fmtDollars(p.repeatCents),
      annual_per_account: fmtDollars(p.annualCents),
      payg_12_total: fmtDollars(payg12Cents),
      annual_savings: fmtDollars(annualSavingsCents),
      receipts_tier1: fmtDollars(p.rcptT1Cents),
      receipts_tier2: fmtDollars(p.rcptT2Cents),
      receipts_tier1_limit: String(p.rcptT1Limit),
      payg_first_statement_cents: String(p.firstCents),
      payg_repeat_statement_cents: String(p.repeatCents),
      annual_per_account_cents: String(p.annualCents),
      receipts_tier1_cents_per_100: String(p.rcptT1Cents),
      receipts_tier2_cents_per_100: String(p.rcptT2Cents)
    };

    document.querySelectorAll('[data-zeb-price]').forEach((el) => {
      const key = el.getAttribute('data-zeb-price');
      if (key && Object.prototype.hasOwnProperty.call(priceMap, key)) {
        el.textContent = priceMap[key];
      }
    });

    document.querySelectorAll('[data-zeb-tier]').forEach((el) => {
      const slug = el.getAttribute('data-zeb-tier');
      if (slug) el.textContent = window.zebTierLabel(slug);
    });

    document.querySelectorAll('[data-zeb-config]').forEach((el) => {
      const path = el.getAttribute('data-zeb-config');
      if (!path) return;
      const val = resolvePath(cfg, path);
      if (val === undefined || val === null) return;
      // Defense-in-depth: never render private ops-mcp endpoint
      if (typeof val === 'string' && val.includes('ops-mcp.')) return;
      const text = Array.isArray(val) ? val.join(', ') : String(val);
      el.textContent = text;
      if (el.tagName === 'A') {
        if (path === 'site.support_email') {
          const mailHref = 'mailto:' + text.trim();
          if (isSafeHref(mailHref)) el.setAttribute('href', mailHref);
        }
        if (path === 'site.public_mcp_url' && isSafeHref(text)) {
          el.setAttribute('href', text.trim());
        }
      }
    });

    document.querySelectorAll('[data-zeb-href]').forEach((el) => {
      const path = el.getAttribute('data-zeb-href');
      if (!path) return;
      const val = resolvePath(cfg, path);
      if (isSafeHref(val)) {
        el.setAttribute('href', val.trim());
      }
    });
  }

  function applyConfig(data) {
    if (data && typeof data === 'object') {
      if (data.pricing && typeof data.pricing === 'object') {
        const mergedLabels = Object.assign(
          {},
          DEFAULT_CONFIG.pricing.tier_labels,
          (data.pricing.tier_labels && typeof data.pricing.tier_labels === 'object') ? data.pricing.tier_labels : {}
        );
        window.ZEB_CONFIG.pricing = Object.assign({}, DEFAULT_CONFIG.pricing, data.pricing, { tier_labels: mergedLabels });
      }
      if (data.site && typeof data.site === 'object') {
        window.ZEB_CONFIG.site = Object.assign({}, DEFAULT_CONFIG.site, data.site);
      }
      if (data.terms && typeof data.terms === 'object') {
        window.ZEB_CONFIG.terms = Object.assign({}, DEFAULT_CONFIG.terms, data.terms);
      }
      if (data.irs_rules && typeof data.irs_rules === 'object') {
        window.ZEB_CONFIG.irs_rules = Object.assign({}, DEFAULT_CONFIG.irs_rules, data.irs_rules);
      }
      window.ZEB_CONFIG.loaded = true;
    }
    hydrateDom(window.ZEB_CONFIG);
    window.dispatchEvent(new CustomEvent('zeb:config-ready', { detail: window.ZEB_CONFIG }));
  }

  window.zebHydrateDom = function () { hydrateDom(window.ZEB_CONFIG); };

  fetch(API_CONFIG_URL, { credentials: 'omit' })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => { if (data) applyConfig(data); })
    .catch(() => { /* keep static HTML fallbacks */ });
})();
