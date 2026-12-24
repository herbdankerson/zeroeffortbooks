/* ZeroEffortBooks shared live config hydration (Valkey-backed via /api/config/public).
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
      auto_bill_monthly_default: false
    },
    site: {
      support_email: 'hello@zeroeffortbooks.com',
      public_mcp_url: 'https://mcp.zeroeffortbooks.com/mcp',
      client_mcp_tools: [
        'list_my_jobs',
        'get_my_receipts',
        'get_my_review_queue',
        'get_my_billing_summary',
        'create_upload_link'
      ],
      matching_window_days: 3,
      schedule_c_category_count: 35,
      brand_name: 'ZeroEffortBooks'
    }
  };

  window.ZEB_CONFIG = {
    pricing: Object.assign({}, DEFAULT_CONFIG.pricing),
    site: Object.assign({}, DEFAULT_CONFIG.site),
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

  function fmtDollars(cents) {
    const v = Number(cents) / 100;
    return Number.isInteger(v) ? ('$' + v.toFixed(0)) : ('$' + v.toFixed(2));
  }

  function resolvePath(obj, path) {
    return path.split('.').reduce((acc, k) => (acc && acc[k] !== undefined ? acc[k] : undefined), obj);
  }

  function hydrateDom(cfg) {
    const p = window.zebPricing();
    const priceMap = {
      payg_first: fmtDollars(p.firstCents),
      payg_repeat: fmtDollars(p.repeatCents),
      annual_per_account: fmtDollars(p.annualCents),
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
        if (path === 'site.support_email') el.setAttribute('href', 'mailto:' + text);
        if (path === 'site.public_mcp_url') el.setAttribute('href', text);
      }
    });
  }

  function applyConfig(data) {
    if (data && typeof data === 'object') {
      if (data.pricing && typeof data.pricing === 'object') {
        window.ZEB_CONFIG.pricing = Object.assign({}, DEFAULT_CONFIG.pricing, data.pricing);
      }
      if (data.site && typeof data.site === 'object') {
        window.ZEB_CONFIG.site = Object.assign({}, DEFAULT_CONFIG.site, data.site);
      }
      window.ZEB_CONFIG.loaded = true;
    }
    hydrateDom(window.ZEB_CONFIG);
    window.dispatchEvent(new CustomEvent('zeb:config-ready', { detail: window.ZEB_CONFIG }));
  }

  fetch(API_CONFIG_URL, { credentials: 'omit' })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => { if (data) applyConfig(data); })
    .catch(() => { /* keep static HTML fallbacks */ });
})();
