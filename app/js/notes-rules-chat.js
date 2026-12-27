(function () {
  /* =====================================================================
   * Integrated Portal Modules:
   *  1. Quick Cluster Review Cards (GET /api/review/clusters + POST /api/rules/my)
   *  2. My Rules Audit (GET /api/rules/my + DELETE /api/rules/my/{rule_id})
   *  3. Owner-Only Global Rules Audit (GET /api/admin/global-rules, 403-safe)
   *  4. Portal Assistant Chat Drawer (/api/chat/conversations & /api/chat/messages)
   * Zero MCP URLs or API keys in browser; uses /app/ apiFetch() & currentJobId.
   * ===================================================================== */

  function escHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMoney(cents) {
    var v = Number(cents || 0) / 100;
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(v);
  }

  function fmtDate(iso) {
    if (!iso) return '—';
    var d = new Date(String(iso).length === 10 ? iso + 'T00:00:00' : iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 10);
    return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(d);
  }

  /* ---------- 1. UNIFIED REVIEW NOTES QUEUE (VENDOR CARDS & ROWS) ---------- */
  window._zebNotesState = { notes: [], openCount: 0, loaded: false };

  function updateNotesBadges() {
    var count = window._zebNotesState.openCount || 0;
    var fabBadge = document.getElementById('zeb-fab-notes-badge');
    var sideBadge = document.getElementById('zeb-side-notes-badge');
    var headBtn = document.getElementById('zeb-chat-read-notes-btn');
    var toolbarBtn = document.getElementById('review-read-notes-btn');
    if (fabBadge) {
      fabBadge.textContent = count + (count === 1 ? ' note' : ' notes');
      fabBadge.classList.toggle('hidden', count === 0);
    }
    if (sideBadge) {
      sideBadge.textContent = String(count);
      sideBadge.classList.toggle('hidden', count === 0);
    }
    if (headBtn) {
      headBtn.textContent = count > 0 ? ('Read notes (' + count + ')') : 'Read notes';
      headBtn.classList.toggle('btn-blue', count > 0);
      headBtn.classList.toggle('btn-outline', count === 0);
    }
    if (toolbarBtn) {
      toolbarBtn.textContent = count > 0 ? ('Read My Notes (' + count + ')') : 'Read My Notes';
      toolbarBtn.classList.toggle('btn-blue', count > 0);
      toolbarBtn.classList.toggle('btn-outline', count === 0);
    }
  }

  window.renderVendorCardNoteBar = function (idx, vendorNorm) {
    var vn = String(vendorNorm || '').trim().toLowerCase();
    var vNotes = (window._zebNotesState.notes || []).filter(function (n) {
      return n.status === 'open' && n.scope_type === 'vendor' && String(n.vendor_norm || '').trim().toLowerCase() === vn;
    });
    var chips = vNotes.length
      ? '<div class="vendor-note-chips">' + vNotes.map(function (n) {
          return '<span class="vendor-note-chip">' +
            '<span><strong>Note:</strong> ' + escHtml(n.note_text) + '</span>' +
            '<button type="button" class="vendor-note-chip-del" aria-label="Delete note" title="Delete note" onclick="deleteReviewNote(\'' + escHtml(n.id) + '\')">&times;</button>' +
          '</span>';
        }).join('') + '</div>'
      : '';
    var safeVn = encodeURIComponent(String(vendorNorm || ''));
    return '<div class="vendor-note-bar">' +
      chips +
      '<div class="vendor-note-form">' +
        '<input type="text" id="vg-note-input-' + idx + '" class="vendor-note-input" placeholder="Tell the assistant how to sort this vendor (e.g. Personal, or Business in Sarasota)…" aria-label="Note for ' + escHtml(vendorNorm || 'vendor') + '" onkeydown="if(event.key===\'Enter\'){event.preventDefault();sendVendorReviewNote(' + idx + ',decodeURIComponent(\'' + safeVn + '\'));}">' +
        '<button type="button" class="btn btn-blue btn-sm vendor-note-send-btn" onclick="sendVendorReviewNote(' + idx + ',decodeURIComponent(\'' + safeVn + '\'))">Send</button>' +
        '<button type="button" class="btn btn-outline btn-sm" title="Queue note for later without sending immediately" onclick="saveVendorReviewNote(' + idx + ',decodeURIComponent(\'' + safeVn + '\'))">Queue</button>' +
      '</div>' +
    '</div>';
  };

  window.renderTxnRowNoteBlock = function (txnId, vendorNorm) {
    var tid = String(txnId || '');
    var tNotes = (window._zebNotesState.notes || []).filter(function (n) {
      return n.status === 'open' && n.scope_type === 'transaction' && String(n.transaction_id || '') === tid;
    });
    var chips = tNotes.length
      ? '<div class="vendor-note-chips">' + tNotes.map(function (n) {
          return '<span class="vendor-note-chip">' +
            '<span><strong>Note:</strong> ' + escHtml(n.note_text) + '</span>' +
            '<button type="button" class="vendor-note-chip-del" aria-label="Delete note" title="Delete note" onclick="deleteReviewNote(\'' + escHtml(n.id) + '\')">&times;</button>' +
          '</span>';
        }).join('') + '</div>'
      : '';
    var safeVn = encodeURIComponent(String(vendorNorm || ''));
    return '<div class="txn-note-inline">' +
      chips +
      '<div id="txn-note-form-' + escHtml(tid) + '" class="txn-note-form hidden">' +
        '<input type="text" id="txn-note-input-' + escHtml(tid) + '" placeholder="Note for this transaction…" aria-label="Transaction note" onkeydown="if(event.key===\'Enter\'){event.preventDefault();sendTxnReviewNote(\'' + escHtml(tid) + '\',decodeURIComponent(\'' + safeVn + '\'));}">' +
        '<button type="button" class="btn btn-blue btn-sm" style="padding:4px 9px;font-size:11.5px;" onclick="sendTxnReviewNote(\'' + escHtml(tid) + '\',decodeURIComponent(\'' + safeVn + '\'))">Send</button>' +
        '<button type="button" class="btn btn-outline btn-sm" style="padding:4px 8px;font-size:11.5px;" onclick="saveTxnReviewNote(\'' + escHtml(tid) + '\',decodeURIComponent(\'' + safeVn + '\'))">Queue</button>' +
      '</div>' +
    '</div>';
  };

  window.toggleTxnNoteInput = function (txnId) {
    var wrap = document.getElementById('txn-note-form-' + txnId);
    if (!wrap) return;
    wrap.classList.toggle('hidden');
    if (!wrap.classList.contains('hidden')) {
      var inp = document.getElementById('txn-note-input-' + txnId);
      if (inp) inp.focus();
    }
  };

  window.loadMyReviewNotes = async function (rerenderCards) {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    try {
      var qs = (typeof currentJobId !== 'undefined' && currentJobId)
        ? ('?job_id=' + encodeURIComponent(currentJobId) + '&status=open')
        : '?status=open';
      var res = await apiFetch('/api/notes/my' + qs);
      if (!res || !res.ok) return;
      var data = await res.json();
      window._zebNotesState.notes = data.notes || [];
      window._zebNotesState.openCount = Number(data.open_count || 0);
      window._zebNotesState.loaded = true;
      updateNotesBadges();
      if (rerenderCards !== false) {
        if (typeof renderVendorGroups === 'function' && document.getElementById('vendor-groups-container')) {
          renderVendorGroups();
        }
        if (typeof renderTransactions === 'function' && document.getElementById('txns-tbody') && !document.getElementById('rows-table-wrap')?.classList.contains('hidden')) {
          renderTransactions();
        }
      }
      if (chatState && chatState.open && !chatState.messages.length) {
        renderPortalChatMessages();
      }
    } catch (_) {}
  };

  window.saveVendorReviewNote = async function (idx, vendorNorm) {
    var inp = document.getElementById('vg-note-input-' + idx);
    if (!inp) return;
    var text = (inp.value || '').trim();
    if (!text) { inp.focus(); return; }
    if (typeof demoMode !== 'undefined' && demoMode) {
      if (typeof toast === 'function') toast('Sign in to save live notes to your assistant queue.');
      return;
    }
    inp.disabled = true;
    try {
      var res = await apiFetch('/api/notes/my', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: (typeof currentJobId !== 'undefined' ? currentJobId : null),
          scope_type: 'vendor',
          vendor_norm: vendorNorm,
          note_text: text
        })
      });
      if (!res || !res.ok) {
        if (typeof toast === 'function') toast('Could not save note.');
        return;
      }
      var data = await res.json();
      if (data.note) window._zebNotesState.notes.push(data.note);
      window._zebNotesState.openCount = Number(data.open_count || window._zebNotesState.notes.length);
      updateNotesBadges();
      if (typeof toast === 'function') toast('Note queued for assistant (' + window._zebNotesState.openCount + ' waiting).');
      if (typeof renderVendorGroups === 'function') renderVendorGroups();
    } finally {
      inp.disabled = false;
    }
  };

  window.saveTxnReviewNote = async function (txnId, vendorNorm) {
    var inp = document.getElementById('txn-note-input-' + txnId);
    if (!inp) return;
    var text = (inp.value || '').trim();
    if (!text) { inp.focus(); return; }
    if (typeof demoMode !== 'undefined' && demoMode) {
      if (typeof toast === 'function') toast('Sign in to save live notes to your assistant queue.');
      return;
    }
    inp.disabled = true;
    try {
      var res = await apiFetch('/api/notes/my', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_id: (typeof currentJobId !== 'undefined' ? currentJobId : null),
          scope_type: 'transaction',
          transaction_id: txnId,
          vendor_norm: vendorNorm || null,
          note_text: text
        })
      });
      if (!res || !res.ok) {
        if (typeof toast === 'function') toast('Could not save note.');
        return;
      }
      var data = await res.json();
      if (data.note) window._zebNotesState.notes.push(data.note);
      window._zebNotesState.openCount = Number(data.open_count || window._zebNotesState.notes.length);
      updateNotesBadges();
      if (typeof toast === 'function') toast('Row note queued (' + window._zebNotesState.openCount + ' waiting).');
      if (typeof renderTransactions === 'function') renderTransactions();
    } finally {
      inp.disabled = false;
    }
  };

  window.sendVendorReviewNote = async function (idx, vendorNorm) {
    var inp = document.getElementById('vg-note-input-' + idx);
    if (!inp) return;
    var text = (inp.value || '').trim();
    if (!text) { inp.focus(); return; }
    await saveVendorReviewNote(idx, vendorNorm);
    if (typeof openPortalChatWithPrompt === 'function') {
      openPortalChatWithPrompt('Read my notes', true);
    }
  };

  window.sendTxnReviewNote = async function (txnId, vendorNorm) {
    var inp = document.getElementById('txn-note-input-' + txnId);
    if (!inp) return;
    var text = (inp.value || '').trim();
    if (!text) { inp.focus(); return; }
    await saveTxnReviewNote(txnId, vendorNorm);
    if (typeof openPortalChatWithPrompt === 'function') {
      openPortalChatWithPrompt('Read my notes', true);
    }
  };

  window.deleteReviewNote = async function (noteId) {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    var qs = (typeof currentJobId !== 'undefined' && currentJobId) ? ('?job_id=' + encodeURIComponent(currentJobId)) : '';
    var res = await apiFetch('/api/notes/my/' + encodeURIComponent(noteId) + qs, { method: 'DELETE' });
    if (!res || !res.ok) return;
    var data = await res.json();
    window._zebNotesState.notes = (window._zebNotesState.notes || []).filter(function (n) { return n.id !== noteId; });
    window._zebNotesState.openCount = Number(data.open_count || 0);
    updateNotesBadges();
    if (typeof renderVendorGroups === 'function') renderVendorGroups();
    if (typeof renderTransactions === 'function' && !document.getElementById('rows-table-wrap')?.classList.contains('hidden')) {
      renderTransactions();
    }
  };

  /* ---------- 2. MY RULES AUDIT TAB ---------- */
  var mrState = { rules: [], params: null, confirmingId: null, deletingId: null };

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

  window.renderMyRulesAudit = function () {
    var tb = document.getElementById('mr-tbody');
    var pill = document.getElementById('mr-count-pill');
    if (!tb) return;
    var q = (document.getElementById('mr-search')?.value || '').trim().toLowerCase();
    var sf = document.getElementById('mr-scope-filter')?.value || '';
    var cf = document.getElementById('mr-cat-filter')?.value || '';

    var rows = mrState.rules.filter(function (r) {
      if (sf && r.scope_type !== sf) return false;
      if (cf && r.schedule_c_category !== cf) return false;
      if (!q) return true;
      return [r.vendor_norm, r.schedule_c_category, r.scope_type, r.city_filter, r.state_filter, r.travel_window_name, r.tx_tag, r.source]
        .filter(Boolean).join(' ').toLowerCase().indexOf(q) !== -1;
    });

    if (pill) pill.textContent = 'Showing ' + rows.length + ' of ' + mrState.rules.length;

    if (!rows.length) {
      tb.innerHTML = '<tr><td colspan="5" style="color:var(--muted);text-align:center;padding:24px;">' +
        (mrState.rules.length ? 'No rules match your filter.' : 'No vendor rules saved yet.') + '</td></tr>';
      return;
    }

    tb.innerHTML = rows.map(function (r) {
      var details = [];
      if (r.date_from || r.date_to) details.push((r.date_from || '…') + ' to ' + (r.date_to || '…'));
      if (r.city_filter) details.push('City: ' + r.city_filter);
      if (r.state_filter) details.push('State: ' + r.state_filter);
      if (r.travel_window_name) details.push('Trip: ' + r.travel_window_name);
      if (r.apply_all_accounts) details.push('All accounts');
      var confirming = String(mrState.confirmingId) === String(r.id);
      var deleting = String(mrState.deletingId) === String(r.id);
      var actionHtml = confirming
        ? '<span style="display:inline-flex;gap:6px;">' +
            '<button type="button" class="btn btn-danger btn-sm" ' + (deleting ? 'disabled ' : '') + 'onclick="confirmDeleteMyRule(\'' + escHtml(r.id) + '\')">' + (deleting ? 'Deleting…' : 'Confirm Delete') + '</button>' +
            '<button type="button" class="btn btn-outline btn-sm" ' + (deleting ? 'disabled ' : '') + 'onclick="cancelDeleteMyRule()">Cancel</button>' +
          '</span>'
        : '<button type="button" class="btn btn-outline btn-sm" onclick="askDeleteMyRule(\'' + escHtml(r.id) + '\')">Delete</button>';
      return '<tr>' +
        '<td><strong style="color:var(--navy);">' + escHtml(r.vendor_norm) + '</strong>' +
          (r.source ? '<div style="font-size:12px;color:var(--light);">Source: ' + escHtml(r.source) + ' · Priority ' + escHtml(r.priority) + '</div>' : '') +
        '</td>' +
        '<td><span class="badge badge-slate">' + escHtml(r.scope_type || 'all') + '</span>' +
          (details.length ? '<div style="font-size:12px;color:var(--muted);margin-top:4px;">' + escHtml(details.join(' · ')) + '</div>' : '') +
        '</td>' +
        '<td><span class="badge badge-blue">' + escHtml(r.schedule_c_category) + '</span></td>' +
        '<td class="num" style="white-space:nowrap;color:var(--muted);">' + escHtml(fmtDate(r.created_at)) + '</td>' +
        '<td style="text-align:right;white-space:nowrap;">' + actionHtml + '</td>' +
      '</tr>';
    }).join('');
  };

  window.askDeleteMyRule = function (id) { mrState.confirmingId = id; window.renderMyRulesAudit(); };
  window.cancelDeleteMyRule = function () { mrState.confirmingId = null; window.renderMyRulesAudit(); };
  window.confirmDeleteMyRule = async function (id) {
    mrState.deletingId = id;
    window.renderMyRulesAudit();
    var stEl = document.getElementById('mr-status-banner');
    var errEl = document.getElementById('mr-error-banner');
    if (errEl) errEl.classList.add('hidden');
    try {
      var res = await apiFetch('/api/rules/my/' + encodeURIComponent(id), { method: 'DELETE' });
      if (!res || !res.ok) throw new Error('Delete failed (' + (res ? res.status : '') + ')');
      var removed = mrState.rules.find(function (r) { return String(r.id) === String(id); });
      mrState.rules = mrState.rules.filter(function (r) { return String(r.id) !== String(id); });
      mrState.confirmingId = null;
      if (stEl) {
        stEl.textContent = 'Deleted rule' + (removed ? ' for "' + removed.vendor_norm + '"' : '') + '.';
        stEl.classList.remove('hidden');
      }
    } catch (e) {
      if (errEl) { errEl.textContent = e.message || 'Could not delete rule.'; errEl.classList.remove('hidden'); }
    } finally {
      mrState.deletingId = null;
      window.renderMyRulesAudit();
    }
  };

  /* ---------- 3. OWNER-ONLY GLOBAL RULES AUDIT ---------- */
  var grState = { data: null, subTab: 'aliases', band: 'all', expandedFormats: {} };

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

  window.setGlobalAliasBand = function (band) {
    grState.band = band;
    document.querySelectorAll('#gr-band-pills .zeb-band-pill').forEach(function (el) {
      el.classList.toggle('active', el.getAttribute('data-band') === band);
    });
    window.renderOwnerGlobalRules();
  };

  window.toggleGlobalFormatJson = function (id) {
    grState.expandedFormats[id] = !grState.expandedFormats[id];
    window.renderOwnerGlobalRules();
  };

  window.renderOwnerGlobalRules = function () {
    var box = document.getElementById('gr-table-container');
    var pill = document.getElementById('gr-shown-pill');
    if (!box || !grState.data) return;
    var q = (document.getElementById('gr-search')?.value || '').trim().toLowerCase();

    if (grState.subTab === 'rails') {
      var rails = (grState.data.global_rail_patterns || []).filter(function (r) {
        if (!q) return true;
        return [r.rail_name, r.pattern_type, r.pattern, r.tx_kind_default, r.notes].filter(Boolean).join(' ').toLowerCase().indexOf(q) !== -1;
      });
      if (pill) pill.textContent = rails.length + ' / ' + (grState.data.counts?.global_rail_patterns ?? rails.length) + ' rows';
      box.innerHTML = '<table><thead><tr><th>Rail</th><th>Type &amp; Pattern</th><th>Defaults</th><th>Priority</th><th>Status</th><th>Notes</th></tr></thead><tbody>' +
        rails.map(function (r) {
          return '<tr><td><strong>' + escHtml(r.rail_name) + '</strong></td>' +
            '<td><span class="badge badge-slate" style="margin-right:6px;">' + escHtml(r.pattern_type) + '</span><code>' + escHtml(r.pattern) + '</code></td>' +
            '<td>' + (r.tx_kind_default ? '<span class="badge badge-blue">' + escHtml(r.tx_kind_default) + '</span> ' : '') + (r.is_transfer_default ? '<span class="badge badge-slate">Transfer</span>' : '') + '</td>' +
            '<td class="num">' + escHtml(r.priority) + '</td>' +
            '<td><span class="badge ' + (r.active ? 'badge-blue' : 'badge-slate') + '">' + (r.active ? 'Active' : 'Inactive') + '</span></td>' +
            '<td style="font-size:13px;color:var(--muted);">' + escHtml(r.notes || '—') + '</td></tr>';
        }).join('') + '</tbody></table>';
      return;
    }

    if (grState.subTab === 'aliases') {
      var items = (grState.data.global_vendor_aliases?.items || []).filter(function (a) {
        var c = a.confidence;
        if (grState.band === 'high' && !(c != null && c >= 0.85)) return false;
        if (grState.band === 'mid' && !(c != null && c >= 0.72 && c < 0.85)) return false;
        if (grState.band === 'low' && !(c != null && c >= 0.50 && c < 0.72)) return false;
        if (grState.band === 'under50' && !(c == null || c < 0.50)) return false;
        if (!q) return true;
        return [a.canonical_vendor, a.match_pattern, a.match_type, a.category_hint, a.created_by].filter(Boolean).join(' ').toLowerCase().indexOf(q) !== -1;
      });
      if (pill) pill.textContent = items.length + ' / ' + (grState.data.counts?.global_vendor_aliases ?? items.length) + ' rows';
      box.innerHTML = '<table><thead><tr><th>Canonical Vendor</th><th>Match Pattern</th><th>Category Hint</th><th style="text-align:right;">Confidence</th><th>Status</th><th>Updated</th></tr></thead><tbody>' +
        items.slice(0, 250).map(function (a) {
          return '<tr><td><strong>' + escHtml(a.canonical_vendor) + '</strong>' + (a.created_by ? '<div style="font-size:11.5px;color:var(--light);">' + escHtml(a.created_by) + '</div>' : '') + '</td>' +
            '<td><span class="badge badge-slate" style="margin-right:6px;">' + escHtml(a.match_type) + '</span><code>' + escHtml(a.match_pattern) + '</code></td>' +
            '<td>' + (a.category_hint ? '<span class="badge badge-blue">' + escHtml(a.category_hint) + '</span>' : '—') + '</td>' +
            '<td class="num" style="text-align:right;">' + (a.confidence != null ? Number(a.confidence).toFixed(2) : 'null') + '</td>' +
            '<td><span class="badge ' + (a.verified ? 'badge-blue' : 'badge-amber') + '">' + (a.verified ? 'Verified' : 'Unverified') + '</span></td>' +
            '<td class="num" style="white-space:nowrap;color:var(--muted);">' + escHtml(fmtDate(a.updated_at)) + '</td></tr>';
        }).join('') +
        (items.length > 250 ? '<tr><td colspan="6" style="color:var(--muted);text-align:center;">Showing first 250 matching rows — narrow your search or confidence band to inspect further.</td></tr>' : '') +
        '</tbody></table>';
      return;
    }

    var vf = document.getElementById('gr-fmt-verified')?.value || 'all';
    var fmts = (grState.data.learned_formats || []).filter(function (f) {
      if (vf === 'verified' && !f.verified) return false;
      if (vf === 'unverified' && f.verified) return false;
      if (!q) return true;
      return [f.bank_name, f.fingerprint, f.sample_file, f.verified_by].filter(Boolean).join(' ').toLowerCase().indexOf(q) !== -1;
    });
    if (pill) pill.textContent = fmts.length + ' / ' + (grState.data.counts?.learned_formats ?? fmts.length) + ' rows';
    box.innerHTML = '<table><thead><tr><th>Bank / Format</th><th>Fingerprint</th><th>Verification</th><th style="text-align:right;">Samples</th><th>Updated</th><th>Parser Spec</th></tr></thead><tbody>' +
      fmts.map(function (f) {
        var key = String(f.id);
        var open = Boolean(grState.expandedFormats[key]);
        return '<tr><td><strong>' + escHtml(f.bank_name || 'Unnamed Format') + '</strong>' + (f.sample_file ? '<div style="font-size:12px;color:var(--light);">' + escHtml(f.sample_file) + '</div>' : '') + '</td>' +
          '<td><code>' + escHtml(f.fingerprint) + '</code></td>' +
          '<td><span class="badge ' + (f.verified ? 'badge-blue' : 'badge-amber') + '">' + (f.verified ? 'Verified' : 'Pending') + '</span></td>' +
          '<td class="num" style="text-align:right;">' + Number(f.sample_count || 0) + '</td>' +
          '<td class="num" style="white-space:nowrap;color:var(--muted);">' + escHtml(fmtDate(f.updated_at)) + '</td>' +
          '<td><button type="button" class="btn btn-outline btn-sm" onclick="toggleGlobalFormatJson(\'' + escHtml(key) + '\')">' + (open ? 'Hide JSON' : 'Inspect JSON') + '</button></td></tr>' +
          (open ? '<tr><td colspan="6" style="background:var(--bg-mist);"><pre class="zeb-json-pre">' + escHtml(JSON.stringify(f.parser_spec || {}, null, 2)) + '</pre></td></tr>' : '');
      }).join('') + '</tbody></table>';
  };

  /* ---------- 4. PORTAL ASSISTANT CHAT DRAWER ---------- */
  var chatState = { open: false, conversations: [], activeConvId: null, messages: [], sending: false };
  var CHAT_STARTERS = [
    'Summarize what needs review',
    'Show top uncategorized vendors',
    'Check my billing summary',
    'List my active vendor rules'
  ];

  function renderPortalChatMessages() {
    var box = document.getElementById('zeb-chat-messages');
    if (!box) return;
    if (!chatState.messages.length) {
      box.innerHTML = '<div style="margin:auto 0;">' +
        '<h3 style="font-size:15.5px;margin-bottom:6px;">Ask about your books or rules</h3>' +
        '<p style="margin:0;font-size:13px;color:var(--muted);">Threads persist automatically to your account.</p>' +
        '<div class="zeb-chat-starters">' +
          (function () {
            var nCount = (window._zebNotesState && window._zebNotesState.openCount) || 0;
            var notesBadge = nCount > 0
              ? '<span class="badge badge-blue">' + nCount + ' waiting</span>'
              : '<span class="badge badge-slate">Queue</span>';
            var items = [
              { label: 'Read my notes', badge: notesBadge, sub: 'Work through your review notes one by one', send: 'Read my notes', featured: true },
              { label: 'Summarize what needs review', sub: 'Exact review count and top vendor groups', send: 'Summarize what needs review' },
              { label: 'Show top uncategorized vendors', sub: 'Highest-volume vendors still needing a rule', send: 'Show top uncategorized vendors' },
              { label: 'Check my billing summary', sub: 'Current plan, usage, and billed periods', send: 'Check my billing summary' },
              { label: 'List my active vendor rules', sub: 'Your saved Schedule C and personal rules', send: 'List my active vendor rules' }
            ];
            return items.map(function (item) {
              return '<button type="button" class="zeb-chat-starter' + (item.featured ? ' zeb-chat-starter-featured' : '') + '" onclick="sendPortalChatText(\'' + escHtml(item.send).replace(/'/g, '&#39;') + '\')">' +
                '<span class="zeb-chat-starter-main">' +
                  '<span class="zeb-chat-starter-title">' + escHtml(item.label) + (item.badge || '') + '</span>' +
                  (item.sub ? '<span class="zeb-chat-starter-sub">' + escHtml(item.sub) + '</span>' : '') +
                '</span>' +
                '<span class="zeb-chat-starter-chev" aria-hidden="true">&#8250;</span>' +
              '</button>';
            }).join('');
          })() +
        '</div></div>';
      return;
    }
    function renderChatMarkdown(raw) {
      var safe = escHtml(raw == null ? '' : String(raw));
      safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      safe = safe.replace(/`([^`]+)`/g, '<code style="background:rgba(15,23,42,0.06);padding:1px 4px;border-radius:4px;font-size:12.5px;">$1</code>');
      safe = safe.replace(/(^|\s)_([^_\n]+)_(?=\s|[.,;:!?]|$)/g, '$1<em>$2</em>');
      return safe;
    }
    box.innerHTML = chatState.messages.map(function (m) {
      var cls = m.role === 'user' ? 'zeb-chat-msg zeb-chat-msg-user' : 'zeb-chat-msg zeb-chat-msg-asst';
      var body = m.role === 'user' ? escHtml(m.content) : renderChatMarkdown(m.content);
      return '<div class="' + cls + '">' + body + '</div>';
    }).join('') + (chatState.sending ? '<div class="zeb-chat-msg zeb-chat-msg-asst" style="opacity:0.7;">Thinking…</div>' : '');
    box.scrollTop = box.scrollHeight;
  }

  window.addEventListener('zeb:config-ready', function () {
    if (typeof renderPlanStatus === 'function') renderPlanStatus();
  });

  window.togglePortalChat = function (forceOpen) {
    var drawer = document.getElementById('zeb-chat-drawer');
    var fab = document.getElementById('zeb-chat-fab');
    if (!drawer) return;
    chatState.open = typeof forceOpen === 'boolean' ? forceOpen : !chatState.open;
    drawer.classList.toggle('closed', !chatState.open);
    drawer.setAttribute('aria-hidden', chatState.open ? 'false' : 'true');
    if (fab) fab.classList.toggle('hidden', chatState.open);
    if (chatState.open) {
      var badge = document.getElementById('zeb-chat-job-badge');
      var curJob = (typeof jobsList !== 'undefined' && Array.isArray(jobsList)) ? jobsList.find(function (j) { return j.id === currentJobId; }) : null;
      if (badge) badge.textContent = curJob ? ('TY ' + curJob.tax_year) : 'Active Job';
      renderPortalChatMessages();
      window.refreshPortalChatThreads();
      if (typeof window.loadMyReviewNotes === 'function') window.loadMyReviewNotes(true);
    }
  };

  window.openPortalChatWithPrompt = function (text, autoSend) {
    window.togglePortalChat(true);
    if (autoSend) {
      window.sendPortalChatText(text);
    } else {
      var inp = document.getElementById('zeb-chat-input');
      if (inp) {
        inp.value = text;
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  };

  window.refreshPortalChatThreads = async function () {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    try {
      var qs = (typeof currentJobId !== 'undefined' && currentJobId) ? ('?job_id=' + encodeURIComponent(currentJobId)) : '';
      var res = await apiFetch('/api/chat/conversations' + qs);
      if (!res || !res.ok) return;
      var data = await res.json();
      chatState.conversations = data.conversations || [];
      var sel = document.getElementById('zeb-chat-thread-select');
      if (sel) {
        sel.innerHTML = '<option value="">New conversation…</option>' +
          chatState.conversations.map(function (c) {
            return '<option value="' + escHtml(c.id) + '">' + escHtml(c.title || ('Thread ' + String(c.id).slice(0, 8))) + '</option>';
          }).join('');
        sel.value = chatState.activeConvId || '';
      }
    } catch (_) {}
  };

  window.startNewPortalChatThread = function () {
    chatState.activeConvId = null;
    chatState.messages = [];
    var sel = document.getElementById('zeb-chat-thread-select');
    if (sel) sel.value = '';
    renderPortalChatMessages();
  };

  window.onSelectPortalChatThread = async function (convId) {
    if (!convId) { window.startNewPortalChatThread(); return; }
    var errEl = document.getElementById('zeb-chat-error');
    if (errEl) errEl.classList.add('hidden');
    try {
      var res = await apiFetch('/api/chat/conversations/' + encodeURIComponent(convId));
      if (!res || !res.ok) throw new Error('Could not load conversation.');
      var data = await res.json();
      chatState.activeConvId = data.conversation.id;
      chatState.messages = (data.messages || []).map(function (m) { return { role: m.role, content: m.content }; });
      renderPortalChatMessages();
    } catch (e) {
      if (errEl) { errEl.textContent = e.message || 'Unable to load thread.'; errEl.classList.remove('hidden'); }
    }
  };

  window.sendPortalChatText = async function (text) {
    var trimmed = String(text || '').trim();
    if (!trimmed || chatState.sending) return;
    var errEl = document.getElementById('zeb-chat-error');
    var btn = document.getElementById('zeb-chat-send-btn');
    if (errEl) errEl.classList.add('hidden');
    chatState.sending = true;
    if (btn) btn.disabled = true;
    chatState.messages.push({ role: 'user', content: trimmed });
    renderPortalChatMessages();
    try {
      var res = await apiFetch('/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          conversation_id: chatState.activeConvId,
          job_id: (typeof currentJobId !== 'undefined' ? currentJobId : null)
        })
      });
      if (!res || !res.ok) {
        var msg = 'Unable to send message (' + (res ? res.status : '') + ')';
        try { var ej = await res.json(); if (ej && ej.detail) msg = ej.detail; } catch (_) {}
        throw new Error(msg);
      }
      var data = await res.json();
      chatState.activeConvId = data.conversation_id;
      chatState.messages.push({ role: 'assistant', content: data.reply || '' });
      var note = document.getElementById('zeb-chat-usage-note');
      if (note && data.usage) {
        var cr = data.usage.cache_read_tokens || 0;
        note.textContent = cr > 0 ? ('Persisted thread · ' + cr.toLocaleString() + ' cached tokens') : 'Persisted thread';
      }
      window.refreshPortalChatThreads();
    } catch (e) {
      chatState.messages.pop();
      if (errEl) { errEl.textContent = e.message || 'Unable to send message.'; errEl.classList.remove('hidden'); }
    } finally {
      chatState.sending = false;
      if (btn) btn.disabled = false;
      renderPortalChatMessages();
    }
  };

  window.submitPortalChatForm = function (e) {
    e.preventDefault();
    var inp = document.getElementById('zeb-chat-input');
    if (!inp) return;
    var txt = inp.value;
    inp.value = '';
    window.sendPortalChatText(txt);
  };

  window.handlePortalChatKeydown = function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      window.submitPortalChatForm(e);
    }
  };

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && chatState.open) {
      window.togglePortalChat(false);
    }
  });
})();
