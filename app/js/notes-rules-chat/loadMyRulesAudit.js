window.loadMyRulesAudit = async function () {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    var errEl = document.getElementById('mr-error-banner');
    if (errEl) errEl.classList.add('hidden');
    try {
      var res = await apiFetch('/api/rules/my');
      if (!res || !res.ok) throw new Error('Unable to load vendor rules (' + (res ? res.status : '') + ')');
      var data = await res.json();
      mrState.rules = data.rules || [];
      mrState.params = data.categorization_params || null;

      // Populate scope & category filters
      var scopeSel = document.getElementById('mr-scope-filter');
      var catSel = document.getElementById('mr-cat-filter');
      var scopes = Array.from(new Set(mrState.rules.map(function (r) { return r.scope_type; }).filter(Boolean))).sort();
      var cats = Array.from(new Set(mrState.rules.map(function (r) { return r.schedule_c_category; }).filter(Boolean))).sort();
      if (scopeSel) {
        var curS = scopeSel.value;
        scopeSel.innerHTML = '<option value="">All scopes</option>' + scopes.map(function (s) { return '<option value="' + escHtml(s) + '">' + escHtml(s) + '</option>'; }).join('');
        scopeSel.value = curS;
      }
      if (catSel) {
        var curC = catSel.value;
        catSel.innerHTML = '<option value="">All categories</option>' + cats.map(function (c) { return '<option value="' + escHtml(c) + '">' + escHtml(c) + '</option>'; }).join('');
        catSel.value = curC;
      }

      var pGrid = document.getElementById('mr-params-grid');
      if (pGrid && mrState.params && (mrState.params.home_city || mrState.params.home_state || mrState.params.confidence_threshold != null)) {
        var loc = [mrState.params.home_city, mrState.params.home_state].filter(Boolean).join(', ') || 'Not set';
        var thr = mrState.params.confidence_threshold != null ? Math.round(Number(mrState.params.confidence_threshold) * 100) + '%' : 'Default';
        pGrid.innerHTML =
          '<div class="card" style="box-shadow:none;"><div class="kpi-label">Active Rules</div><div class="kpi-val num">' + mrState.rules.length + '</div></div>' +
          '<div class="card" style="box-shadow:none;"><div class="kpi-label">Home Location</div><div class="kpi-val" style="font-size:18px;">' + escHtml(loc) + '</div></div>' +
          '<div class="card" style="box-shadow:none;"><div class="kpi-label">Confidence Threshold</div><div class="kpi-val num" style="font-size:18px;">' + escHtml(thr) + '</div></div>';
        pGrid.classList.remove('hidden');
      }
      window.renderMyRulesAudit();
    } catch (e) {
      if (errEl) { errEl.textContent = e.message || 'Could not load rules.'; errEl.classList.remove('hidden'); }
    }
  };
