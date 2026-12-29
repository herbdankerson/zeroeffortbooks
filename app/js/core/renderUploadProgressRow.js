function renderUploadProgressRow(row, filename, pct, stageLabel, detail, badgeClass, badgeText) {
    const safePct = Math.max(0, Math.min(100, Number(pct || 0)));
    const barColor = badgeClass === 'badge-red' ? 'var(--red)' : (badgeClass === 'badge-amber' ? 'var(--amber)' : 'var(--blue)');
    row.innerHTML = `<div style="flex:1;min-width:220px;">
        <strong>${escHtml(filename)}</strong>
        <div style="font-size:12px;color:var(--muted);margin-top:2px;">${escHtml(stageLabel)}${detail ? ' &mdash; ' + escHtml(detail) : ''}</div>
        <div style="height:6px;background:var(--border);border-radius:999px;overflow:hidden;margin-top:6px;">
          <div style="height:100%;width:${safePct}%;background:${barColor};transition:width .25s ease;"></div>
        </div>
      </div><span class="badge ${badgeClass}">${escHtml(badgeText)}</span>`;
  }
