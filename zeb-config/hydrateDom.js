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
