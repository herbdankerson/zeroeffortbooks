function renderTransactions() {
    const tb = document.getElementById('txns-tbody');
    const pagerEl = document.getElementById('txns-pager');
    const rWrap = document.getElementById('rows-table-wrap');
    if (!tb) return;
    if (rWrap && rWrap.classList.contains('hidden')) {
      tb.innerHTML = '';
      if (pagerEl) pagerEl.innerHTML = '';
      return;
    }
    const q = (document.getElementById('txn-search')?.value || '').trim().toLowerCase();
    const cats = (currentJobData && currentJobData.categories && currentJobData.categories.length) ? currentJobData.categories : DEFAULT_CATEGORIES;
    let rows = currentTxns.slice();
    if (demoMode && onlyReview) rows = rows.filter(t => t.needs_review);
    if (q) rows = rows.filter(t => (t.description||'').toLowerCase().includes(q) || (t.vendor_norm||'').toLowerCase().includes(q));
    if (!rows.length) {
      tb.innerHTML = '<tr><td colspan="5" style="color:var(--muted);">No transactions to display.</td></tr>';
      if (pagerEl) pagerEl.innerHTML = '';
      return;
    }
    const TXN_PAGE_SIZE = 50;
    const totalPages = Math.max(1, Math.ceil(rows.length / TXN_PAGE_SIZE));
    if (!window._txnRowPage || window._txnRowPage < 1) window._txnRowPage = 1;
    if (window._txnRowPage > totalPages) window._txnRowPage = totalPages;
    const pStart = (window._txnRowPage - 1) * TXN_PAGE_SIZE;
    const pageRows = rows.slice(pStart, pStart + TXN_PAGE_SIZE);
    tb.innerHTML = pageRows.map(t => {
      const curCat = t.schedule_c_category || 'Uncategorized';
      const opts = (cats.includes(curCat) ? cats : [curCat, ...cats]).map(c => `<option value="${escHtml(c)}" ${c===curCat?'selected':''}>${escHtml(c)}</option>`).join('');
      const st = t.ocr_status || 'pending_review';
      const stBadge = st === 'approved' ? '<span class="badge badge-teal">Approved</span>' : (st === 'flagged' ? '<span class="badge" style="background:#FEE2E2;color:#991B1B;">Flagged</span>' : '<span class="badge badge-slate">Pending</span>');
      const amtVal = (Number(t.amount_cents || 0) / 100).toFixed(2);
      const cropHtml = t.crop_path
        ? `<img id="crop-img-${escHtml(t.id)}" class="zeb-crop-thumb" alt="Source line crop (hover or click to zoom)" title="Hover to zoom · Click to enlarge" onmouseenter="showCropHover(event, this)" onmousemove="moveCropHover(event)" onmouseleave="hideCropHover()" onclick="openOcrZoomModal('${escHtml(t.id)}', ${Number(t.source_page||1)}, this.src, '${escHtml((t.description||'').slice(0,80))}')">`
        : `<div style="font-size:11.5px;color:var(--light);margin-bottom:4px;">${demoMode ? 'Sample row (live uploads auto-crop PDF lines)' : 'No line crop'}</div>`;
      const pageBtn = (!demoMode && t.source_file)
        ? `<button type="button" class="btn btn-outline btn-sm" style="font-size:11.5px;padding:3px 8px;" onclick="openOcrPageModal('${escHtml(t.id)}', ${Number(t.source_page||1)})">Full Page p.${Number(t.source_page||1)}</button>`
        : '';
      return `<tr>
        <td style="min-width:220px;vertical-align:top;">${cropHtml}<div>${pageBtn}</div></td>
        <td style="min-width:210px;vertical-align:top;">
          <input id="ocr-date-${escHtml(t.id)}" type="date" value="${escHtml(String(t.txn_date||'').slice(0,10))}" style="padding:4px 6px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;margin-bottom:4px;">
          <input id="ocr-desc-${escHtml(t.id)}" type="text" value="${escHtml(t.description||'')}" style="width:100%;padding:5px 7px;border:1px solid var(--border-strong);border-radius:6px;font-size:13px;">
          ${typeof renderTxnRowNoteBlock === 'function' ? renderTxnRowNoteBlock(t.id, t.vendor_norm || '') : ''}
        </td>
        <td style="vertical-align:top;white-space:nowrap;">
          <input id="ocr-amt-${escHtml(t.id)}" type="number" step="0.01" value="${amtVal}" style="width:100px;padding:5px 7px;border:1px solid var(--border-strong);border-radius:6px;font-size:13px;font-family:var(--mono,monospace);">
        </td>
        <td style="vertical-align:top;">
          <select id="cat-${escHtml(t.id)}" style="padding:6px 8px;border:1px solid var(--border-strong);border-radius:7px;font-size:12.5px;max-width:200px;margin-bottom:6px;display:block;">${opts}</select>
          ${stBadge}
        </td>
        <td style="vertical-align:top;white-space:nowrap;">
          <div style="display:flex;flex-direction:column;gap:5px;">
            <button type="button" class="btn btn-blue btn-sm" onclick="saveOcrReview('${escHtml(t.id)}','approved')">Approve</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="saveOcrReview('${escHtml(t.id)}','flagged')">Flag</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="toggleTxnNoteInput('${escHtml(t.id)}')">+ Note</button>
          </div>
        </td>
      </tr>`;
    }).join('');
    if (pagerEl) {
      pagerEl.innerHTML = totalPages > 1
        ? `<div class="review-pager">
             <span>Showing <strong>${pStart + 1}&ndash;${Math.min(pStart + TXN_PAGE_SIZE, rows.length)}</strong> of <strong>${rows.length}</strong> transactions</span>
             <div style="display:flex;gap:8px;align-items:center;">
               <button type="button" class="btn btn-outline btn-sm" ${window._txnRowPage <= 1 ? 'disabled' : ''} onclick="window._txnRowPage=Math.max(1,(window._txnRowPage||1)-1);renderTransactions();">&larr; Prev</button>
               <span style="font-size:12.5px;font-weight:600;">Page ${window._txnRowPage} of ${totalPages}</span>
               <button type="button" class="btn btn-outline btn-sm" ${window._txnRowPage >= totalPages ? 'disabled' : ''} onclick="window._txnRowPage=Math.min(${totalPages},(window._txnRowPage||1)+1);renderTransactions();">Next &rarr;</button>
             </div>
           </div>`
        : '';
    }
    pageRows.forEach(t => { if (t.crop_path && !demoMode) loadCropImg(t.id); });
  }
