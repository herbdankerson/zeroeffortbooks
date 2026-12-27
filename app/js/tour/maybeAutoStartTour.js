function maybeAutoStartTour() {
    if (demoMode) return;
    if (!_tourIsCompleted()) {
      setTimeout(() => startOnboardingTour(false), 350);
    }
  }
