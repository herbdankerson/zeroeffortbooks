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
