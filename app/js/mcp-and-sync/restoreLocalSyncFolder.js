async function restoreLocalSyncFolder() {
    const statusEl = document.getElementById('mcp-folder-status');
    const wrapEl = document.getElementById('mcp-folder-files-wrap');
    if (typeof window.showDirectoryPicker !== 'function') {
      if (!_localSyncEntries.length) {
        _updateFolderButtons('none');
        if (wrapEl) wrapEl.classList.add('hidden');
        if (statusEl) statusEl.innerHTML = 'Your browser does not support persistent folder handles (Chrome/Edge recommended). Clicking <strong>Choose &amp; Approve Folder</strong> uses a standard session folder picker instead.';
      }
      return;
    }
    const rec = await _loadFolderHandle();
    if (!rec || !rec.handle) {
      _localSyncHandle = null;
      _localSyncFolderName = '';
      _updateFolderButtons('none');
      if (wrapEl) wrapEl.classList.add('hidden');
      return;
    }
    _localSyncHandle = rec.handle;
    _localSyncFolderName = rec.name || rec.handle.name || 'Approved Folder';
    try {
      const perm = await rec.handle.queryPermission({ mode: 'read' });
      if (perm === 'granted') {
        _updateFolderButtons('granted');
        await rescanLocalSyncFolder();
      } else {
        _updateFolderButtons('prompt');
        if (wrapEl) wrapEl.classList.add('hidden');
        if (statusEl) statusEl.innerHTML = `Saved folder: <strong>${_escMcp(_localSyncFolderName)}</strong>. Click <strong>Re-grant Access</strong> to let this browser tab read file names again.`;
      }
    } catch (_) {
      _updateFolderButtons('prompt');
    }
  }
