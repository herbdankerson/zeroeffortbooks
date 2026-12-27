window.setGlobalRulesSubTab = function (tab) {
    grState.subTab = tab;
    ['rails', 'aliases', 'formats'].forEach(function (t) {
      var btn = document.getElementById('gr-subtab-' + t);
      if (btn) btn.classList.toggle('active', t === tab);
    });
    document.getElementById('gr-band-pills')?.classList.toggle('hidden', tab !== 'aliases');
    document.getElementById('gr-fmt-verified')?.classList.toggle('hidden', tab !== 'formats');
    window.renderOwnerGlobalRules();
  };
