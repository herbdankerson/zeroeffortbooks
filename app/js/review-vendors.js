  /* =====================================================================
     Smart Review: Grouped Vendor Lumping, Scoped Rule Builder & OCR Zoom
     ===================================================================== */
  let reviewViewMode = 'grouped';
  let currentVendorGroups = [];
  let currentVendorLocations = [];
  let _zoomTxnId = null;
  let _zoomPageNum = 1;

  const ZEB_TX_TAGS = ['Business', 'Personal', 'Transfer / Repayment', 'Ignore / Temp Hold'];
  const ZEB_KIND_LABELS = {
    temp_auth_hold: 'Temp Auth Hold',
    repayment: 'Repayment',
    p2p_transfer: 'P2P Transfer',
    utility_bill: 'Utility Bill',
    purchase: 'Purchase'
  };

  function _fmtCents(c) {
    const n = Number(c || 0) / 100;
    return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function showCropHover(ev, imgEl) {
    if (!imgEl || !imgEl.src) return;
    const pop = document.getElementById('ocr-hover-preview');
    const hi = document.getElementById('ocr-hover-img');
    if (!pop || !hi) return;
    hi.src = imgEl.src;
    pop.style.display = 'block';
    moveCropHover(ev);
  }
  function moveCropHover(ev) {
    const pop = document.getElementById('ocr-hover-preview');
    if (!pop || pop.style.display === 'none') return;
    const pad = 18;
    let x = ev.clientX + pad;
    let y = ev.clientY + pad;
    if (x + 700 > window.innerWidth) x = Math.max(12, window.innerWidth - 716);
    if (y + 180 > window.innerHeight) y = Math.max(12, ev.clientY - 170);
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
  }
  function hideCropHover() {
    const pop = document.getElementById('ocr-hover-preview');
    if (pop) pop.style.display = 'none';
  }
  function openOcrZoomModal(txnId, pageNum, srcUrl, label) {
    if (!srcUrl) return;
    hideCropHover();
    _zoomTxnId = txnId;
    _zoomPageNum = pageNum || 1;
    const modal = document.getElementById('ocr-zoom-modal');
    const zi = document.getElementById('ocr-zoom-img');
    const zt = document.getElementById('ocr-zoom-title');
    if (zi) zi.src = srcUrl;
    if (zt) zt.textContent = label ? `Source OCR Crop — ${label}` : `Source OCR Crop (p.${_zoomPageNum})`;
    if (modal) modal.classList.add('open');
  }
  function closeOcrZoomModal() {
    const modal = document.getElementById('ocr-zoom-modal');
    if (modal) modal.classList.remove('open');
  }
  function openFullPageFromZoom() {
    closeOcrZoomModal();
    if (_zoomTxnId) openOcrPageModal(_zoomTxnId, _zoomPageNum);
  }
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape') {
      closeOcrZoomModal();
      hideCropHover();
    }
  });

  function setReviewViewMode(mode) {
    reviewViewMode = (mode === 'rows') ? 'rows' : 'grouped';
    const gBtn = document.getElementById('view-grouped-btn');
    const rBtn = document.getElementById('view-rows-btn');
    const gWrap = document.getElementById('vendor-groups-container');
    const gSum = document.getElementById('vendor-groups-summary');
    const rWrap = document.getElementById('rows-table-wrap');
    if (gBtn) gBtn.className = reviewViewMode === 'grouped' ? 'seg-btn is-active' : 'seg-btn';
    if (rBtn) rBtn.className = reviewViewMode === 'rows' ? 'seg-btn is-active' : 'seg-btn';
    if (gWrap) gWrap.classList.toggle('hidden', reviewViewMode !== 'grouped');
    if (gSum) gSum.classList.toggle('hidden', reviewViewMode !== 'grouped');
    if (rWrap) rWrap.classList.toggle('hidden', reviewViewMode !== 'rows');
    if (reviewViewMode === 'grouped') {
      const _tb = document.getElementById('txns-tbody');
      if (_tb) _tb.innerHTML = '';
      const _tp = document.getElementById('txns-pager');
      if (_tp) _tp.innerHTML = '';
    }
    renderReviewActive();
  }

  function renderReviewActive() {
    if (reviewViewMode === 'grouped') {
      renderVendorGroups();
    } else {
      renderTransactions();
    }
  }

  async function loadVendorGroups() {
    if (typeof window.loadMyReviewNotes === 'function' && !window._zebNotesState.loaded) window.loadMyReviewNotes(false);
    if (demoMode || !currentJobId) return;
    try {
      const res = await apiFetch(`/api/jobs/${currentJobId}/vendors?only_review=${onlyReview ? 'true' : 'false'}`);
      if (!res.ok) return;
      const d = await res.json();
      currentVendorGroups = d.vendors || [];
      currentVendorLocations = d.locations || [];
      renderVendorGroups();
    } catch (_) {}
  }

  function _onScopeChange(idx) {
    const sel = document.getElementById(`vg-scope-${idx}`);
    const dWrap = document.getElementById(`vg-dates-${idx}`);
    const cWrap = document.getElementById(`vg-city-${idx}`);
    if (!sel) return;
    const v = sel.value;
    if (dWrap) dWrap.style.display = (v === 'date_range') ? 'inline-flex' : 'none';
    if (cWrap) cWrap.style.display = (v === 'in_city' || v === 'outside_city') ? 'inline-flex' : 'none';
  }

  function renderVendorGroups() {
    const box = document.getElementById('vendor-groups-container');
    const sumEl = document.getElementById('vendor-groups-summary');
    if (!box) return;
    if (demoMode && !currentVendorGroups.length) {
      box.innerHTML = '<div style="color:var(--muted);font-size:13.5px;padding:12px;">Switch to Individual Rows in Demo mode, or sign in to view live grouped vendor clusters.</div>';
      return;
    }
    const q = (document.getElementById('txn-search')?.value || '').trim().toLowerCase();
    const yrSel = document.getElementById('review-year-filter');
    if (yrSel) {
      const prevY = yrSel.value;
      const yrs = new Set();
      currentVendorGroups.forEach(g => {
        if (g.min_date && String(g.min_date).length >= 4) yrs.add(String(g.min_date).slice(0, 4));
        if (g.max_date && String(g.max_date).length >= 4) yrs.add(String(g.max_date).slice(0, 4));
      });
      const maxPlausibleYear = new Date().getFullYear() + 1;
      const validYrs = [];
      const outlierYrs = [];
      [...yrs].sort().reverse().forEach(y => {
        const n = parseInt(y, 10);
        if (!Number.isNaN(n) && n >= 2010 && n <= maxPlausibleYear) validYrs.push(y);
        else outlierYrs.push(y);
      });
      let optsHtml = '<option value="">All Years</option>' + validYrs.map(y => `<option value="${escHtml(y)}">${escHtml(y)}</option>`).join('');
      if (outlierYrs.length) {
        optsHtml += '<optgroup label="Flagged OCR Years (Check Date)">' + outlierYrs.map(y => `<option value="${escHtml(y)}">${escHtml(y)} (check date)</option>`).join('') + '</optgroup>';
      }
      yrSel.innerHTML = optsHtml;
      if (validYrs.includes(prevY) || outlierYrs.includes(prevY)) yrSel.value = prevY;
    }
    const yrFilter = (yrSel && yrSel.value) || '';
    const acctFilter = ((document.getElementById('review-account-filter') && document.getElementById('review-account-filter').value) || '').toLowerCase();
    const cats = (currentJobData && currentJobData.categories && currentJobData.categories.length) ? currentJobData.categories : DEFAULT_CATEGORIES;
    let groups = currentVendorGroups.slice();
    if (q) {
      groups = groups.filter(g =>
        (g.vendor_norm || '').toLowerCase().includes(q) ||
        (g.locations || []).some(l => l.toLowerCase().includes(q)) ||
        (g.sample_description || '').toLowerCase().includes(q)
      );
    }
    if (yrFilter) {
      groups = groups.filter(g =>
        (g.min_date && String(g.min_date).slice(0, 4) <= yrFilter) &&
        (g.max_date && String(g.max_date).slice(0, 4) >= yrFilter)
      );
    }
    if (acctFilter) {
      groups = groups.filter(g => {
        const bns = (g.bank_names || g.accounts || []).map(x => String(x || '').toLowerCase());
        if (bns.length) return bns.some(b => b.includes(acctFilter));
        return String(g.sample_description || '').toLowerCase().includes(acctFilter);
      });
    }

    // Update progress bar
    const progWrap = document.getElementById('review-progress-wrap');
    if (progWrap && currentJobData && currentJobData.summary) {
      const totT = Number(currentJobData.summary.total_txns || 0);
      const revT = Number(currentJobData.summary.needs_review_count || 0);
      if (totT > 0) {
        const pct = Math.max(0, Math.min(100, Math.round(((totT - revT) / totT) * 100)));
        progWrap.classList.remove('hidden');
        document.getElementById('review-progress-label').textContent = `${pct}% sorted — ${groups.length} vendor${groups.length === 1 ? '' : 's'} shown`;
        document.getElementById('review-progress-sub').textContent = `${totT - revT} of ${totT} transactions categorized (${revT} left)`;
        document.getElementById('review-progress-fill').style.width = `${pct}%`;
      } else {
        progWrap.classList.add('hidden');
      }
    }

    const totalTxns = groups.reduce((s, g) => s + Number(g.txn_count || 0), 0);
    if (sumEl) {
      const openN = (window._zebNotesState && window._zebNotesState.openCount) || 0;
      const noteAction = openN > 0
        ? ` &nbsp;&middot;&nbsp; <button type="button" class="btn btn-outline btn-sm" style="padding:2px 9px;font-size:12px;" onclick="openPortalChatWithPrompt('Read my notes', true)">${openN} note${openN === 1 ? '' : 's'} queued &mdash; Read with Assistant</button>`
        : '';
      sumEl.innerHTML = `${groups.length} vendor cluster(s) covering ${totalTxns} transaction(s) &mdash; apply a rule or send a note directly to the assistant.${noteAction}`;
    }
    if (!groups.length) {
      box.innerHTML = '<div style="color:var(--muted);font-size:13.5px;padding:14px;">No vendor clusters match the current filter.</div>';
      return;
    }

    const VENDOR_PAGE_SIZE = 20;
    const totalPages = Math.max(1, Math.ceil(groups.length / VENDOR_PAGE_SIZE));
    if (!window._vendorGroupPage || window._vendorGroupPage < 1) window._vendorGroupPage = 1;
    if (window._vendorGroupPage > totalPages) window._vendorGroupPage = totalPages;
    const pageStart = (window._vendorGroupPage - 1) * VENDOR_PAGE_SIZE;
    const visibleGroups = groups.slice(pageStart, pageStart + VENDOR_PAGE_SIZE);

    const locOptions = currentVendorLocations.map(l => `<option value="${escHtml(l)}">${escHtml(l)}</option>`).join('');
    const pagerHtml = totalPages > 1
      ? `<div class="review-pager">
           <span>Showing <strong>${pageStart + 1}&ndash;${Math.min(pageStart + VENDOR_PAGE_SIZE, groups.length)}</strong> of <strong>${groups.length}</strong> vendors</span>
           <div style="display:flex;gap:8px;align-items:center;">
             <button type="button" class="btn btn-outline btn-sm" ${window._vendorGroupPage <= 1 ? 'disabled' : ''} onclick="window._vendorGroupPage=Math.max(1,(window._vendorGroupPage||1)-1);renderVendorGroups();">&larr; Prev</button>
             <span style="font-size:12.5px;font-weight:600;">Page ${window._vendorGroupPage} of ${totalPages}</span>
             <button type="button" class="btn btn-outline btn-sm" ${window._vendorGroupPage >= totalPages ? 'disabled' : ''} onclick="window._vendorGroupPage=Math.min(${totalPages},(window._vendorGroupPage||1)+1);renderVendorGroups();">Next &rarr;</button>
           </div>
         </div>`
      : '';
    box.innerHTML = visibleGroups.map((g, localIdx) => {
      const idx = pageStart + localIdx;
      const curCat = (g.categories && g.categories[0]) || 'Uncategorized';
      const catOpts = (cats.includes(curCat) ? cats : [curCat, ...cats]).map(c =>
        `<option value="${escHtml(c)}" ${c === curCat ? 'selected' : ''}>${escHtml(c)}</option>`
      ).join('');
      const curTag = (g.tx_tags && g.tx_tags[0]) || '';
      const tagOpts = '<option value="">Tag (optional)</option>' + ZEB_TX_TAGS.map(t =>
        `<option value="${escHtml(t)}" ${t === curTag ? 'selected' : ''}>${escHtml(t)}</option>`
      ).join('');
      const kindBadges = (g.tx_kinds || []).map(k =>
        `<span class="kind-badge kind-${escHtml(k)}">${escHtml(ZEB_KIND_LABELS[k] || k)}</span>`
      ).join('');
      const locBadges = (g.locations || []).slice(0, 5).map(l =>
        `<span class="badge badge-slate" style="font-size:11px;">${escHtml(l)}</span>`
      ).join('') + ((g.locations || []).length > 5 ? `<span style="font-size:11px;color:var(--muted);">+${g.locations.length - 5} more</span>` : '');
      const statusBadge = g.pending_count === 0
        ? `<span class="badge badge-teal">All ${g.approved_count} Approved</span>`
        : `<span class="badge" style="background:#FEF3C7;color:#92400E;">${g.pending_count} Pending / ${g.approved_count} Approved</span>`;
      const netColor = Number(g.net_total_cents || 0) >= 0 ? '#1D5BFF' : '#1E293B';
      const cropId = `vgroup-crop-${idx}`;
      const cropBtn = g.sample_crop_available && g.sample_txn_id
        ? `<div style="display:flex;flex-direction:column;gap:5px;align-items:flex-end;">
             <img id="${cropId}" data-txn-id="${escHtml(g.sample_txn_id)}" class="zeb-crop-thumb" alt="Sample OCR crop" title="Hover to zoom · Click to enlarge" onmouseenter="showCropHover(event, this)" onmousemove="moveCropHover(event)" onmouseleave="hideCropHover()" onclick="openOcrZoomModal('${escHtml(g.sample_txn_id)}', ${Number(g.sample_source_page||1)}, this.src, '${escHtml(g.vendor_norm)}')">
             <button type="button" class="btn btn-outline btn-sm" style="font-size:11px;padding:2px 8px;" onclick="openOcrPageModal('${escHtml(g.sample_txn_id)}', ${Number(g.sample_source_page||1)})">Full Page p.${Number(g.sample_source_page||1)}</button>
           </div>`
        : '';

      return `<div class="vendor-cluster-card" data-vendor="${escHtml(g.vendor_norm)}">
        <div class="vendor-cluster-top">
          <div style="flex:1;min-width:260px;">
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <strong style="font-size:15.5px;color:var(--navy);">${escHtml(g.vendor_norm)}</strong>
              <span class="badge badge-blue">${Number(g.txn_count)} txn${Number(g.txn_count) === 1 ? '' : 's'}</span>
              <span style="font-family:var(--mono,monospace);font-weight:700;font-size:14.5px;color:${netColor};">${_fmtCents(g.net_total_cents)}</span>
              ${statusBadge}
            </div>
            <div class="vendor-meta-row">
              ${kindBadges}
              ${locBadges}
              <span style="color:var(--muted);">${escHtml(g.min_date)} &rarr; ${escHtml(g.max_date)}</span>
            </div>
          </div>
          ${cropBtn}
        </div>
        <div class="vendor-rule-bar">
          <select id="vg-cat-${idx}" aria-label="Category">${catOpts}</select>
          <select id="vg-tag-${idx}" aria-label="Tag">${tagOpts}</select>
          <select id="vg-scope-${idx}" aria-label="Rule scope" onchange="_onScopeChange(${idx})">
            <option value="all">All matching vendor (${Number(g.txn_count)})</option>
            <option value="date_range">Within date range</option>
            <option value="in_city">In city / state</option>
            <option value="outside_city">Outside city / state</option>
          </select>
          <span id="vg-dates-${idx}" style="display:none;gap:4px;align-items:center;">
            <input type="date" id="vg-dfrom-${idx}" aria-label="Rule start date" value="${escHtml(g.min_date)}">
            <span style="font-size:12px;color:var(--muted);">to</span>
            <input type="date" id="vg-dto-${idx}" aria-label="Rule end date" value="${escHtml(g.max_date)}">
          </span>
          <span id="vg-city-${idx}" style="display:none;gap:4px;align-items:center;">
            <select id="vg-loc-${idx}" aria-label="Rule city and state"><option value="">Pick city, state…</option>${locOptions}</select>
          </span>
          <button type="button" class="btn btn-blue btn-sm" onclick="applyVendorClusterRule(${idx}, '${escHtml(g.vendor_norm.replace(/'/g, "\\'"))}')">Apply &amp; Approve</button>
        </div>
        ${typeof renderVendorCardNoteBar === 'function' ? renderVendorCardNoteBar(idx, g.vendor_norm) : ''}
      </div>`;
    }).join('') + pagerHtml;

    // Lazily load sample crop PNGs for the 20 visible vendor clusters on this page
    visibleGroups.forEach((g, localIdx) => {
      const idx = pageStart + localIdx;
      if (!g.sample_crop_available || !g.sample_txn_id) return;
      const el = document.getElementById(`vgroup-crop-${idx}`);
      if (!el) return;
      if (cropBlobCache[g.sample_txn_id]) {
        el.src = cropBlobCache[g.sample_txn_id];
        el.style.display = 'block';
      } else {
        apiFetch(`/api/transactions/${g.sample_txn_id}/crop`).then(async r => {
          if (!r.ok) return;
          const url = URL.createObjectURL(await r.blob());
          cropBlobCache[g.sample_txn_id] = url;
          el.src = url;
          el.style.display = 'block';
        }).catch(() => {});
      }
    });
  }

  async function applyVendorClusterRule(idx, vendorNorm) {
    if (demoMode || !currentJobId) { toast('Sign in to save vendor rules.'); return; }
    const cat = document.getElementById(`vg-cat-${idx}`)?.value || 'Uncategorized';
    const tag = document.getElementById(`vg-tag-${idx}`)?.value || null;
    const scope = document.getElementById(`vg-scope-${idx}`)?.value || 'all';
    const payload = {
      vendor_norm: vendorNorm,
      category: cat,
      tx_tag: tag || null,
      scope_type: scope,
      approve: true
    };
    if (scope === 'date_range') {
      payload.date_from = document.getElementById(`vg-dfrom-${idx}`)?.value || null;
      payload.date_to = document.getElementById(`vg-dto-${idx}`)?.value || null;
    } else if (scope === 'in_city' || scope === 'outside_city') {
      const loc = document.getElementById(`vg-loc-${idx}`)?.value || '';
      if (!loc) { toast('Select a city/state first.'); return; }
      const parts = loc.split(',').map(s => s.trim());
      payload.city_filter = parts[0] || null;
      payload.state_filter = parts[1] || null;
    }
    const res = await apiFetch(`/api/jobs/${currentJobId}/rules/bulk-apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const out = await res.json().catch(() => ({}));
    if (res.ok) {
      toast(`Rule saved — updated ${out.matched_count} transaction(s) for ${vendorNorm}.`);
      await loadVendorGroups();
      if (typeof refreshCurrentJob === 'function') await refreshCurrentJob();
    } else {
      toast(out.detail || 'Could not apply rule.');
    }
  }

  // Hook loadVendorGroups right into setTxnFilter & job refresh seamlessly
  const _origSetTxnFilter = (typeof setTxnFilter === 'function') ? setTxnFilter : null;
  if (_origSetTxnFilter) {
    setTxnFilter = function(flag) {
      _origSetTxnFilter(flag);
      if (reviewViewMode === 'grouped') loadVendorGroups();
    };
  }
  const _origRefreshCurrentJob = (typeof refreshCurrentJob === 'function') ? refreshCurrentJob : null;
  if (_origRefreshCurrentJob) {
    refreshCurrentJob = async function() {
      const out = await _origRefreshCurrentJob();
      try { await loadVendorGroups(); } catch (_) {}
      return out;
    };
  }
