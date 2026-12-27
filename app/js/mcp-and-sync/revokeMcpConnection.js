async function revokeMcpConnection(id, name) {
    if (!confirm(`Disconnect and revoke "${name || 'this AI client'}" from your ZeroEffortBooks account?\n\nYou can reconnect anytime by re-authorizing the connector.`)) return;
    if (demoMode) {
      _mcpDemoConnections = _mcpDemoConnections.map(c =>
        c.id === id ? { ...c, status: 'revoked', revoked_at: new Date().toISOString() } : c
      );
      renderMcpConnections(_mcpDemoConnections);
      toast(`${name || 'Client'} disconnected (Demo Mode).`);
      return;
    }
    try {
      const res = await apiFetch(`/api/me/mcp-connections/${encodeURIComponent(id)}/revoke`, { method: 'POST' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Failed to revoke connection');
      toast(`${name || 'Client'} disconnected.`);
      await loadMcpConnections();
    } catch (err) {
      toast(`Could not revoke: ${err.message}`);
    }
  }
