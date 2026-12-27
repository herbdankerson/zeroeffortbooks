window.probeOwnerGlobalRules = async function () {
    var navBtn = document.getElementById('nav-global-rules');
    if (!navBtn) return;
    navBtn.classList.add('hidden');
    if (typeof demoMode !== 'undefined' && demoMode) return;
    try {
      var res = await apiFetch('/api/admin/global-rules?limit=1&offset=0');
      if (res && res.ok) {
        navBtn.classList.remove('hidden');
      }
    } catch (_) {
      navBtn.classList.add('hidden');
    }
  };
