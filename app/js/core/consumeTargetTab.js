function consumeTargetTab() {
    try {
      const t = (sessionStorage.getItem(ZEB_TARGET_TAB_KEY) || '').toLowerCase();
      sessionStorage.removeItem(ZEB_TARGET_TAB_KEY);
      return VALID_PORTAL_TABS.includes(t) ? t : null;
    } catch (_) {
      return null;
    }
  }
