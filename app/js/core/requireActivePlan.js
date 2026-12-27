function requireActivePlan(action) {
    if (demoMode) return true;
    if (clientEntitlement && clientEntitlement.active) return true;
    toast(`Active paid plan required to ${action} live statements. Check Account & Data → Plan & Package.`);
    return false;
  }
