function captureRouteTargetFromUrl() {
    try {
      const qp = new URLSearchParams(window.location.search || '');
      const rawHash = (window.location.hash || '').replace(/^#/, '');
      const isOAuthHash = rawHash.includes('access_token=') || rawHash.includes('error=') || rawHash.includes('error_description=');
      const hashTab = (!isOAuthHash && rawHash) ? rawHash.toLowerCase() : '';
      const qTab = (qp.get('tab') || '').toLowerCase();
      const qPlan = (qp.get('plan') || '').toLowerCase();

      const validPlan = VALID_BILLING_PLANS.includes(qPlan) ? qPlan : null;
      if (validPlan) sessionStorage.setItem(ZEB_TARGET_PLAN_KEY, validPlan);

      const validTab = VALID_PORTAL_TABS.includes(qTab) ? qTab : (VALID_PORTAL_TABS.includes(hashTab) ? hashTab : (validPlan ? 'billing' : null));
      if (validTab) sessionStorage.setItem(ZEB_TARGET_TAB_KEY, validTab);
    } catch (_) {}
  }
