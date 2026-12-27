function renderMcpConnections(rows) {
    const el = document.getElementById('mcp-connections-list');
    if (!el) return;
    if (!rows || !rows.length) {
      el.innerHTML = '<p style="font-size:13.5px;color:var(--muted);">No AI clients connected yet. Copy the endpoint above and add it in Gemini, Claude, or ChatGPT to authorize access.</p>';
      return;
    }
    el.innerHTML = rows.map(r => {
      const isActive = r.status === 'active';
      const badgeClass = isActive ? 'badge-green' : 'badge-amber';
      const badgeLabel = isActive ? 'Active' : 'Revoked';
      const scopes = (r.scopes || []).map(s => `<code style="background:#F1F5F9;color:#334155;padding:2px 6px;border-radius:5px;font-size:11.5px;">${_escMcp(s)}</code>`).join(' ');
      const actionBtn = isActive
        ? `<button type="button" class="btn btn-outline btn-sm" style="border-color:#FCA5A5;color:var(--red);" onclick="revokeMcpConnection('${_escMcp(r.id)}','${_escMcp(r.client_name)}')">Disconnect / Revoke</button>`
        : `<span style="font-size:12px;color:var(--muted);">Revoked ${_escMcp(_formatMcpDate(r.revoked_at))}</span>`;
      return `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding:12px 14px;border:1px solid var(--border);border-radius:10px;margin-bottom:8px;background:#fff;">
          <div style="min-width:220px;flex:1;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:var(--navy);font-size:14.5px;">${_escMcp(r.client_name || 'AI Connector')}</strong>
              <span class="badge ${badgeClass}">${badgeLabel}</span>
            </div>
            <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <span style="font-size:12px;color:var(--muted);">Scopes:</span> ${scopes || '<span style="font-size:12px;color:var(--muted);">openid</span>'}
            </div>
            <div style="margin-top:6px;font-size:12px;color:var(--muted);">
              Connected: ${_escMcp(_formatMcpDate(r.connected_at))} &middot; Last used: ${_escMcp(_formatMcpDate(r.last_used_at))}
            </div>
          </div>
          <div style="display:flex;align-items:center;">${actionBtn}</div>
        </div>
      `;
    }).join('');
  }
