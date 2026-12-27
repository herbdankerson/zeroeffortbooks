function getActiveTab() {
    var activeBtn = document.querySelector('.nav-item.active[data-tab]');
    if (activeBtn) return activeBtn.getAttribute('data-tab') || 'overview';
    return isPortalVisible() ? 'overview' : 'auth';
  }
