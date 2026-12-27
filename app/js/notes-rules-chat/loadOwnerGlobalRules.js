window.loadOwnerGlobalRules = async function () {
    var forb = document.getElementById('gr-forbidden-card');
    var card = document.getElementById('gr-content-card');
    var errEl = document.getElementById('gr-error-banner');
    if (errEl) errEl.classList.add('hidden');
    try {
      var res = await apiFetch('/api/admin/global-rules?limit=1000&offset=0');
      if (res && res.status === 403) {
        if (forb) forb.classList.remove('hidden');
        if (card) card.classList.add('hidden');
        return;
      }
      if (!res || !res.ok) throw new Error('Unable to load global rules (' + (res ? res.status : '') + ')');
      if (forb) forb.classList.add('hidden');
      if (card) card.classList.remove('hidden');
      grState.data = await res.json();
      var c = grState.data.counts || {};
      var b = grState.data.alias_confidence_bands || {};
      document.getElementById('gr-cnt-rails').textContent = String(c.global_rail_patterns ?? 0);
      document.getElementById('gr-cnt-aliases').textContent = String(c.global_vendor_aliases ?? 0);
      document.getElementById('gr-cnt-formats').textContent = String(c.learned_formats ?? 0);
      document.getElementById('gr-band-all').textContent = '(' + (c.global_vendor_aliases ?? 0) + ')';
      document.getElementById('gr-band-high').textContent = '(' + (b.high_85_plus ?? 0) + ')';
      document.getElementById('gr-band-mid').textContent = '(' + (b.mid_72_84 ?? 0) + ')';
      document.getElementById('gr-band-low').textContent = '(' + (b.low_50_71 ?? 0) + ')';
      document.getElementById('gr-band-under50').textContent = '(' + (b.under_50_or_null ?? 0) + ')';
      window.renderOwnerGlobalRules();
    } catch (e) {
      if (errEl) { errEl.textContent = e.message || 'Failed to load global rules.'; errEl.classList.remove('hidden'); }
    }
  };
