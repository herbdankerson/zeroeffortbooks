function isPortalVisible() {
    var el = document.getElementById('app-view');
    return Boolean(el && !el.classList.contains('hidden'));
  }
