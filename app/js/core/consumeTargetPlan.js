function consumeTargetPlan() {
    try {
      const p = (sessionStorage.getItem(ZEB_TARGET_PLAN_KEY) || '').toLowerCase();
      sessionStorage.removeItem(ZEB_TARGET_PLAN_KEY);
      return VALID_BILLING_PLANS.includes(p) ? p : null;
    } catch (_) {
      return null;
    }
  }
