async function loadMcpConnections() {
    const el = document.getElementById('mcp-connections-list');
    if (!el) return;
    if (demoMode) {
      renderMcpConnections(_mcpDemoConnections);
      return;
    }
    el.innerHTML = '<p style="font-size:13.5px;color:var(--muted);">Loading connected clients&hellip;</p>';
    try {
      const res = await apiFetch('/api/me/mcp-connections');
      if (!res.ok) throw new Error('Unable to load MCP connections');
      const d = await res.json();
      renderMcpConnections(d.connections || []);
    } catch (err) {
      el.innerHTML = `<p style="font-size:13.5px;color:var(--red);">Could not load connections: ${_escMcp(err.message)}</p>`;
    }
  }
