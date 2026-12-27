window.addEventListener('zeb:config-ready', function () {
    if (typeof renderPlanStatus === 'function') renderPlanStatus();
  });

document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && chatState.open) {
      window.togglePortalChat(false);
    }
  });
