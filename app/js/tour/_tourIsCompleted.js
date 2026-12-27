function _tourIsCompleted() {
    if (!demoMode && clientProfile) {
      return !!(clientProfile.preferences && clientProfile.preferences.onboarding_tour_completed === true);
    }
    try { return localStorage.getItem(ZEB_TOUR_STORAGE_KEY) === 'true'; } catch (_) { return false; }
  }
