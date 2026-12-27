(function() {
  let uxReportData = null;
  let uxActiveSection = 'trips';
  let uxVendorTimer = null;

  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money = c => '$' + (Math.abs(Number(c || 0)) / 100).toLocaleString('en-US', {minimumFractionDigits:2, maximumFractionDigits:2});
  const smoney = c => (Number(c || 0) < 0 ? '-' : '') + money(c);

  function pillForCatBy(cb) {
    const v = String(cb || 'uncategorized');
    if (v === 'rule') return '<span class="ux-pill ux-pill-green">Rule</span>';
    if (v === 'mechanical_nlp') return '<span class="ux-pill ux-pill-blue">NLP</span>';
    if (v === 'vector_match') return '<span class="ux-pill ux-pill-purple">Vector</span>';
    if (v === 'llm_review') return '<span class="ux-pill ux-pill-amber">LLM Review</span>';
    return '<span class="ux-pill">' + esc(v) + '</span>';
  }
  function pillForConf(c) {
    const n = Number(c || 0);
    if (n >= 0.85) return '<span class="ux-pill ux-pill-green">' + Math.round(n*100) + '%</span>';
    if (n >= 0.60) return '<span class="ux-pill ux-pill-amber">' + Math.round(n*100) + '%</span>';
    return '<span class="ux-pill ux-pill-red">' + Math.round(n*100) + '%</span>';
  }

  window.toggleReviewReportCard = function(forceOpen) {
    const body = document.getElementById('ux-review-report-body');
    const btn = document.getElementById('ux-report-toggle-btn');
    if (!body) return;
    const isHidden = body.classList.contains('hidden');
    const open = (typeof forceOpen === 'boolean') ? forceOpen : isHidden;
    body.classList.toggle('hidden', !open);
    if (btn) {
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.innerHTML = open ? 'Hide Section Breakdown &#9652;' : 'Show Section Breakdown &#9662;';
    }
  };

  window.loadStructuredReviewReport = async function() {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    const sub = document.getElementById('ux-review-report-sub');
    if (sub) sub.textContent = 'Loading structured review report…';
    try {
      const q = (typeof currentJobId !== 'undefined' && currentJobId) ? `?job_id=${encodeURIComponent(currentJobId)}` : '';
      const res = await apiFetch('/api/review/report' + q);
      if (!res || !res.ok) { if (sub) sub.textContent = 'Unable to load report.'; return; }
      uxReportData = await res.json();
      const s = uxReportData.summary || {};
      const secs = uxReportData.sections || {};
      if (sub) sub.textContent = `${Number(s.total_txns || 0).toLocaleString()} txns · ${Number(s.needs_review_count || 0).toLocaleString()} needs review · ${Number(s.internal_transfer_count || 0).toLocaleString()} internal transfers · ${Number(s.confirmed_count || 0).toLocaleString()} approved`;
      const cards = [
        {key:'trips', title:'Auto-Detected Trips', count:(secs.trips||{}).count||0, sub:'Out-of-state clusters'},
        {key:'p2p_transfers', title:'P2P & Transfers', count:(secs.p2p_transfers||{}).count||0, sub:'Label counterparties'},
        {key:'duplicates', title:'Duplicates', count:(secs.duplicates||{}).count||0, sub:'Exact match groups'},
        {key:'recurring', title:'Recurring Bills', count:(secs.recurring||{}).count||0, sub:'3+ months active'},
        {key:'fees_atm_refunds', title:'Fees / ATM / Refunds', count:(secs.fees_atm_refunds||{}).count||0, sub:'Bank & hold items'},
        {key:'ambiguous', title:'Low-Conf / Ambiguous', count:(secs.ambiguous||{}).count||0, sub:'Needs confirmation'},
      ];
      document.getElementById('ux-sec-cards').innerHTML = cards.map(c =>
        `<button type="button" class="ux-sec-card ${uxActiveSection===c.key?'active':''}" onclick="selectUxSection('${c.key}')">
          <div class="ux-sec-title">${esc(c.title)}</div>
          <div class="ux-sec-count">${c.count}</div>
          <div class="ux-sec-sub">${esc(c.sub)}</div>
        </button>`
      ).join('');
      renderUxSectionDetail();
    } catch (e) {
      if (sub) sub.textContent = 'Error loading review report.';
    }
  };

  window.selectUxSection = function(key) {
    uxActiveSection = key;
    document.querySelectorAll('.ux-sec-card').forEach(el => {
      el.classList.toggle('active', el.getAttribute('onclick')?.includes(`'${key}'`));
    });
    renderUxSectionDetail();
  };

  window.approveUxSection = async function(sec) {
    const body = { job_id: (typeof currentJobId !== 'undefined' && currentJobId) ? currentJobId : null };
    const res = await apiFetch(`/api/review/sections/${encodeURIComponent(sec)}/approve`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(body),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };

  window.confirmHomeBase = async function() {
    const res = await apiFetch('/api/me/home-location', {
      method: 'PATCH',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ confirm_only: true }),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };

  window.toggleHomeBaseEdit = function() {
    const f = document.getElementById('ux-home-edit-form');
    if (f) f.style.display = f.style.display === 'none' ? 'flex' : 'none';
  };

  window.saveHomeBaseOverride = async function() {
    const cityEl = document.getElementById('ux-home-city-input');
    const stEl = document.getElementById('ux-home-state-input');
    const btn = document.getElementById('ux-home-save-btn');
    const home_city = cityEl ? cityEl.value.trim() : '';
    const home_state = stEl ? stEl.value.trim().toUpperCase().slice(0, 2) : '';
    if (!/^[A-Z]{2}$/.test(home_state)) { alert('Enter a 2-letter US state code (e.g. FL).'); return; }
    if (btn) { btn.disabled = true; btn.textContent = 'Re-scanning...'; }
    try {
      const res = await apiFetch('/api/me/home-location', {
        method: 'PATCH',
        headers: {'Content-Type':'application/json'},
        body: JSON.stringify({ home_city, home_state, confirm_only: false }),
      });
      if (res && res.ok) await loadStructuredReviewReport();
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save & Re-Scan Trips'; }
    }
  };

  window.labelUxTrip = async function(tripKey, label) {
    const autoEl = document.getElementById('trip-auto-' + tripKey.replace(/[^a-zA-Z0-9]/g,'_'));
    const autoTag = autoEl ? autoEl.checked : true;
    const res = await apiFetch(`/api/trips/${encodeURIComponent(tripKey)}/label`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ label, auto_tag_expenses: autoTag }),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };

  window.labelUxP2P = async function(cp, cls) {
    const res = await apiFetch('/api/review/p2p/label', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ counterparty: cp, classification: cls, save_rule: true }),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };

  window.labelUxTxn = async function(tid, payload) {
    const res = await apiFetch(`/api/review/transactions/${encodeURIComponent(tid)}/label`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(Object.assign({confirmed:true}, payload)),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };

  function renderUxSectionDetail() {
    const box = document.getElementById('ux-sec-detail');
    if (!box || !uxReportData) return;
    const secs = uxReportData.sections || {};
    const sec = secs[uxActiveSection] || {items:[]};
    const items = sec.items || [];

    if (uxActiveSection === 'trips') {
      const hl = (uxReportData && uxReportData.home_location) || {};
      const hCity = hl.home_city || '';
      const hState = hl.home_state || '';
      const hLabel = (hCity && hState) ? `${hCity}, ${hState}` : (hState || 'Not detected yet');
      const hSrc = hl.home_source === 'user_override'
        ? 'Manual override ✓'
        : hl.home_source === 'statement_header'
          ? `Detected from ${hl.home_detected_from || 'statement header'}`
          : 'Inferred from transactions';
      const hStatusPill = hl.home_confirmed
        ? '<span class="ux-pill ux-pill-green">Confirmed</span>'
        : '<span class="ux-pill ux-pill-amber">Please confirm</span>';
      const homeBar = `<div id="ux-home-base-bar" style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;margin-bottom:12px;border:1px solid #CBD5E1;border-radius:10px;background:#F8FAFC;">
        <div style="font-size:13px;color:#0F172A;">
          <strong>Home Base:</strong> ${esc(hLabel)} ${hStatusPill}
          <span style="font-size:12px;color:#64748B;margin-left:6px;">(${esc(hSrc)} — moved without updating your bank address? Override here.)</span>
        </div>
        <div class="ux-btn-row">
          ${(!hl.home_confirmed && hState) ? '<button type="button" class="btn btn-navy btn-sm" onclick="confirmHomeBase()">Confirm</button>' : ''}
          <button type="button" class="btn btn-outline btn-sm" onclick="toggleHomeBaseEdit()">Change / Override</button>
        </div>
        <div id="ux-home-edit-form" style="display:none;width:100%;align-items:center;gap:8px;flex-wrap:wrap;padding-top:6px;border-top:1px dashed #CBD5E1;">
          <input type="text" id="ux-home-city-input" aria-label="Home city" placeholder="City (e.g. Sarasota)" value="${esc(hCity)}" style="padding:6px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:13px;width:180px;">
          <input type="text" id="ux-home-state-input" aria-label="Home state 2-letter code" placeholder="State (e.g. FL)" maxlength="2" value="${esc(hState)}" style="padding:6px 10px;border:1px solid #CBD5E1;border-radius:6px;font-size:13px;width:72px;text-transform:uppercase;">
          <button type="button" id="ux-home-save-btn" class="btn btn-navy btn-sm" onclick="saveHomeBaseOverride()">Save &amp; Re-Scan Trips</button>
        </div>
      </div>`;
      if (!items.length) { box.innerHTML = homeBar + '<div style="color:var(--muted);font-size:13px;">No out-of-state trips detected yet.</div>'; return; }
      box.innerHTML = homeBar + items.slice(0, 25).map(t => {
        const safeId = t.trip_key.replace(/[^a-zA-Z0-9]/g,'_');
        const lblPill = t.label === 'business' ? '<span class="ux-pill ux-pill-green">Business Trip</span>'
                      : t.label === 'personal' ? '<span class="ux-pill ux-pill-amber">Personal Trip</span>'
                      : '<span class="ux-pill">Unlabeled</span>';
        return `<div class="ux-trip-card">
          <div>
            <div style="font-weight:700;font-size:14px;">${esc(t.state)} · ${esc((t.cities||[]).slice(0,5).join(', '))} ${lblPill}</div>
            <div style="font-size:12.5px;color:#475569;margin-top:3px;">${esc(t.date_from)} to ${esc(t.date_to)} (${t.trip_days}d · ${t.txn_count} txns) · Total ${money(t.total_spend_cents)}</div>
            <div style="font-size:12px;color:#64748B;margin-top:4px;">
              <span class="ux-pill ux-pill-amber">Sch C Line 24b · 50% ref</span> Meals ${money(t.meals_cents)}
              · <span class="ux-pill ux-pill-blue">Line 24a</span> Lodging ${money(t.lodging_cents)}
              · <span class="ux-pill ux-pill-blue">Line 24a</span> Transport ${money(t.travel_cents)}
              · <span class="ux-pill">Line 9</span> Fuel ${money(t.fuel_cents)}
              · Other ${money(t.other_cents)}
            </div>
            <div style="font-size:11px;color:#64748B;margin-top:3px;">${escHtml((window.ZEB_CONFIG && window.ZEB_CONFIG.irs_rules && window.ZEB_CONFIG.irs_rules.disclaimer) || 'Raw spend summaries grouped by IRS Schedule C form line for review with your tax preparer or CPA. Not tax advice or filing.')}</div>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:12px;color:#334155;margin-top:6px;">
              <input type="checkbox" id="trip-auto-${safeId}" checked> Auto-tag inside-trip meals, transport, lodging &amp; fuel
            </label>
          </div>
          <div class="ux-btn-row">
            <button type="button" class="btn btn-navy btn-sm" onclick="labelUxTrip('${esc(t.trip_key)}','business')">Business</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="labelUxTrip('${esc(t.trip_key)}','personal')">Personal</button>
          </div>
        </div>`;
      }).join('');
      return;
    }

    if (uxActiveSection === 'p2p_transfers') {
      box.innerHTML = `<div class="ux-btn-row" style="margin-bottom:8px;justify-content:space-between;">
          <div style="font-size:13px;color:#475569;">Choose Business, Personal, or Internal Transfer per counterparty:</div>
          <button type="button" class="btn btn-blue btn-sm" onclick="approveUxSection('p2p_transfers')">Approve All P2P</button>
        </div>
        <div class="table-wrap"><table class="ux-table"><thead><tr><th>Counterparty</th><th>Dates</th><th>Txns</th><th>Net</th><th>Tag</th><th>Action</th></tr></thead><tbody>` +
        (items.length ? items.slice(0,50).map(r => `<tr>
          <td><strong>${esc(r.counterparty)}</strong></td>
          <td>${esc(r.first_date)} – ${esc(r.last_date)}</td>
          <td>${r.txn_count}</td>
          <td>${smoney(r.net_cents)}</td>
          <td><span class="ux-pill ${r.current_tag==='Business'?'ux-pill-green':r.current_tag==='Personal'?'ux-pill-amber':''}">${esc(r.current_tag||'Needs Label')}</span></td>
          <td class="ux-btn-row">
            <button type="button" class="btn btn-navy btn-sm" onclick="labelUxP2P('${esc(r.counterparty)}','business')">Business</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="labelUxP2P('${esc(r.counterparty)}','personal')">Personal</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="labelUxP2P('${esc(r.counterparty)}','internal_transfer')">Internal</button>
          </td>
        </tr>`).join('') : '<tr><td colspan="6" style="color:var(--muted);">No P2P items.</td></tr>') +
        `</tbody></table></div>`;
      return;
    }

    if (uxActiveSection === 'duplicates') {
      box.innerHTML = `<div class="ux-btn-row" style="margin-bottom:8px;justify-content:space-between;">
          <div style="font-size:13px;color:#475569;">Exact same date, vendor &amp; amount groups:</div>
          <button type="button" class="btn btn-blue btn-sm" onclick="approveUxSection('duplicates')">Approve All Duplicates</button>
        </div>
        <div class="table-wrap"><table class="ux-table"><thead><tr><th>Date</th><th>Vendor</th><th>Amount</th><th>Copies</th><th>Status</th></tr></thead><tbody>` +
        (items.length ? items.slice(0,50).map(d => `<tr>
          <td>${esc(d.txn_date)}</td><td><strong>${esc(d.vendor_norm)}</strong></td><td>${smoney(d.amount_cents)}</td><td>${d.dup_count}x</td>
          <td>${d.all_confirmed?'<span class="ux-pill ux-pill-green">Approved</span>':'<span class="ux-pill ux-pill-amber">Review</span>'}</td>
        </tr>`).join('') : '<tr><td colspan="5" style="color:var(--muted);">No duplicate groups.</td></tr>') +
        `</tbody></table></div>`;
      return;
    }

    if (uxActiveSection === 'recurring') {
      box.innerHTML = `<div class="ux-btn-row" style="margin-bottom:8px;justify-content:space-between;">
          <div style="font-size:13px;color:#475569;">Active across 3+ distinct months:</div>
          <button type="button" class="btn btn-blue btn-sm" onclick="approveUxSection('recurring')">Approve All Recurring</button>
        </div>
        <div class="table-wrap"><table class="ux-table"><thead><tr><th>Vendor</th><th>Months</th><th>Txns</th><th>Avg</th><th>Flags</th></tr></thead><tbody>` +
        (items.length ? items.slice(0,50).map(r => `<tr>
          <td><strong>${esc(r.vendor_norm)}</strong><div style="font-size:11.5px;color:#64748B;">${esc(r.schedule_c_category)}</div></td>
          <td>${r.distinct_months}</td><td>${r.txn_count}</td><td>${money(r.avg_abs_cents)}</td>
          <td>${r.is_saas_or_utility?'<span class="ux-pill ux-pill-blue">SaaS/Util</span>':''}${r.potential_price_change?'<span class="ux-pill ux-pill-amber">Price Δ</span>':''}</td>
        </tr>`).join('') : '<tr><td colspan="5" style="color:var(--muted);">No recurring vendors.</td></tr>') +
        `</tbody></table></div>`;
      return;
    }

    const secBtnLabel = uxActiveSection === 'fees_atm_refunds' ? 'Approve All Fees/ATM/Refunds' : 'Approve All Ambiguous';
    box.innerHTML = `<div class="ux-btn-row" style="margin-bottom:8px;justify-content:space-between;">
        <div style="font-size:13px;color:#475569;">Showing up to 50 items — approve individual charges or the whole section:</div>
        <button type="button" class="btn btn-blue btn-sm" onclick="approveUxSection('${uxActiveSection}')">${secBtnLabel}</button>
      </div>
      <div class="table-wrap"><table class="ux-table"><thead><tr><th>Date</th><th>Vendor / Location</th><th>Amount</th><th>Badges</th><th>Action</th></tr></thead><tbody>` +
      (items.length ? items.slice(0,50).map(t => `<tr>
        <td>${esc(t.txn_date)}</td>
        <td><strong>${esc(t.vendor_norm)}</strong>${t.city?`<div style="font-size:11.5px;color:#64748B;">${esc(t.city)}, ${esc(t.state||'')}</div>`:''}</td>
        <td>${smoney(t.amount_cents)}</td>
        <td><span class="ux-pill">${esc(t.tx_kind)}</span>${pillForCatBy(t.categorized_by)}${pillForConf(t.confidence)}${t.is_transfer?'<span class="ux-pill ux-pill-purple">Transfer</span>':''}</td>
        <td class="ux-btn-row">
          <button type="button" class="btn btn-navy btn-sm" onclick="labelUxTxn('${esc(t.id)}',{tx_tag:'Business'})">Biz</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="labelUxTxn('${esc(t.id)}',{tx_tag:'Personal'})">Pers</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="labelUxTxn('${esc(t.id)}',{confirmed:true})">OK</button>
        </td>
      </tr>`).join('') : '<tr><td colspan="5" style="color:var(--muted);">All clear!</td></tr>') +
      `</tbody></table></div>`;
  }

  window.debounceLoadVendors = function() {
    clearTimeout(uxVendorTimer);
    uxVendorTimer = setTimeout(() => loadVendorsDirectory(), 250);
  };

  window.loadVendorsDirectory = async function() {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    const tb = document.getElementById('uv-tbody');
    const sub = document.getElementById('ux-vendors-sub');
    if (tb) tb.innerHTML = '<tr><td colspan="6" style="color:var(--muted);">Loading vendors…</td></tr>';
    const qs = new URLSearchParams();
    const srch = (document.getElementById('uv-search')?.value || '').trim();
    const cities = (document.getElementById('uv-cities')?.value || '').trim();
    const df = document.getElementById('uv-date-from')?.value || '';
    const dt = document.getElementById('uv-date-to')?.value || '';
    const lbl = document.getElementById('uv-label')?.value || '';
    const srt = document.getElementById('uv-sort')?.value || 'count';
    if (srch) qs.set('search', srch);
    if (cities) qs.set('cities', cities);
    if (df) qs.set('date_from', df);
    if (dt) qs.set('date_to', dt);
    if (lbl) qs.set('label', lbl);
    qs.set('sort', srt);
    const res = await apiFetch('/api/vendors?' + qs.toString());
    if (!res || !res.ok) { if (tb) tb.innerHTML = '<tr><td colspan="6" style="color:#991B1B;">Failed to load vendors.</td></tr>'; return; }
    const data = await res.json();
    const rows = data.vendors || [];
    if (sub) sub.textContent = `${rows.length} vendor(s) shown`;
    const cats = ['Travel & Lodging','Travel & Transport','Meals & Entertainment','Meals — Business Travel','Meals — Client / Business Associate','Meals — 100% Narrow Exceptions','Entertainment','Auto & Fuel','Software & Subscriptions','Utilities','Supplies','Bank & Service Fees','Contract Labor / Business P2P','Personal / Non-Business','Other / Non-Expense','Transfer / Repayment'];
    const catLabels = {
      'Travel & Lodging':'Travel — Lodging (Sch C Line 24a)',
      'Travel & Transport':'Travel — Transportation (Sch C Line 24a)',
      'Meals & Entertainment':'Meals — Travel/Client (Sch C Line 24b · ~50% ref)',
      'Meals — Business Travel':'Meals — Travel (Sch C Line 24b · ~50% ref)',
      'Meals — Client / Business Associate':'Meals — Client/Business (Sch C Line 24b · ~50% ref)',
      'Meals — 100% Narrow Exceptions':'Meals — 100% Exception Candidate (CPA Review)',
      'Entertainment':'Entertainment (Non-deductible / Excluded)',
      'Auto & Fuel':'Auto & Fuel (Sch C Line 9)',
      'Software & Subscriptions':'Software & Subscriptions (Line 18/27a)',
      'Utilities':'Utilities (Sch C Line 25)',
      'Supplies':'Supplies (Sch C Line 22)',
      'Bank & Service Fees':'Bank & Service Fees (Line 27a)',
      'Contract Labor / Business P2P':'Contract Labor / Biz P2P (Line 11)',
      'Personal / Non-Business':'Personal (Excluded)',
      'Other / Non-Expense':'Other / Non-Expense (Excluded)',
      'Transfer / Repayment':'Transfer / Repayment (Excluded)'
    };
    tb.innerHTML = rows.length ? rows.map((v, i) => `<tr>
      <td><strong>${esc(v.vendor_norm)}</strong><div style="font-size:11.5px;color:#64748B;">${esc(v.first_date)} – ${esc(v.last_date)}</div></td>
      <td>${v.top_city ? esc(v.top_city + (v.top_state ? ', '+v.top_state : '')) : '—'}</td>
      <td>${v.txn_count}</td>
      <td>${money(v.total_abs_cents)}</td>
      <td>
        <select id="uv-cat-${i}" style="padding:4px 6px;border:1px solid var(--border-strong);border-radius:6px;font-size:12px;">
          ${cats.map(c => `<option value="${esc(c)}" ${c===v.schedule_c_category?'selected':''}>${esc(catLabels[c]||c)}</option>`).join('')}
        </select>
        <div style="margin-top:3px;"><span class="ux-pill ${v.tx_tag==='Business'?'ux-pill-green':v.tx_tag==='Personal'?'ux-pill-amber':''}">${esc(v.tx_tag||'Unlabeled')}</span><span class="ux-pill">${esc(v.tx_kind)}</span></div>
      </td>
      <td class="ux-btn-row">
        <button type="button" class="btn btn-navy btn-sm" onclick="labelUxVendor('${esc(v.vendor_norm)}','business',${i})">Business</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="labelUxVendor('${esc(v.vendor_norm)}','personal',${i})">Personal</button>
        <button type="button" class="btn btn-outline btn-sm" onclick="labelUxVendor('${esc(v.vendor_norm)}','transfer',${i})">Transfer</button>
      </td>
    </tr>`).join('') : '<tr><td colspan="6" style="color:var(--muted);">No matching vendors.</td></tr>';
  };

  window.labelUxVendor = async function(vn, cls, idx) {
    const cat = document.getElementById('uv-cat-' + idx)?.value || null;
    const res = await apiFetch('/api/vendors/label', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ vendor_norm: vn, classification: cls, schedule_c_category: cat, apply_existing: true }),
    });
    if (res && res.ok) await loadVendorsDirectory();
  };
})();
