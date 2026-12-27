async function copyMcpEndpoint() {
    try {
      await navigator.clipboard.writeText(ZEB_MCP_ENDPOINT);
      toast('Copied Client MCP endpoint URL.');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = ZEB_MCP_ENDPOINT;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      toast('Copied Client MCP endpoint URL.');
    }
  }
