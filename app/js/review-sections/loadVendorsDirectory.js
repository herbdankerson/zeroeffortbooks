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
