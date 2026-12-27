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
