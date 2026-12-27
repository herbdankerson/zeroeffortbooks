async function loadMcpTab() {
    const badge = document.getElementById('mcp-folder-support-badge');
    if (badge) {
      if (typeof window.showDirectoryPicker === 'function') {
        badge.textContent = 'Persistent Folder Access';
        badge.className = 'badge badge-green';
      } else {
        badge.textContent = 'Session Folder Picker';
        badge.className = 'badge badge-amber';
      }
    }
    await loadMcpConnections();
    await restoreLocalSyncFolder();
  }
