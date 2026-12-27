function handleFallbackFolderPicked(fileList) {
    const arr = Array.from(fileList || []).filter(f => ZEB_ALLOWED_SYNC_EXT.test(f.name || ''));
    _localSyncHandle = null;
    _localSyncFolderName = arr[0] && arr[0].webkitRelativePath ? arr[0].webkitRelativePath.split('/')[0] : 'Selected Folder';
    _localSyncEntries = arr.sort((a, b) => a.name.localeCompare(b.name)).map(f => ({ name: f.name, size: f.size, handle: null, file: f }));
    _updateFolderButtons('fallback');
    const statusEl = document.getElementById('mcp-folder-status');
    if (statusEl) statusEl.innerHTML = `Session folder: <strong>${_escMcp(_localSyncFolderName)}</strong> &middot; ${_localSyncEntries.length} supported file(s) detected.`;
    _renderLocalSyncFiles();
  }
