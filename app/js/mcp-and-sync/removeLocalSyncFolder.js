async function removeLocalSyncFolder() {
    await _clearFolderHandle();
    _localSyncHandle = null;
    _localSyncFolderName = '';
    _localSyncEntries = [];
    const inp = document.getElementById('mcp-folder-fallback-input');
    if (inp) inp.value = '';
    const statusEl = document.getElementById('mcp-folder-status');
    const wrap = document.getElementById('mcp-folder-files-wrap');
    if (wrap) wrap.classList.add('hidden');
    if (statusEl) statusEl.textContent = 'Folder removed. ZeroEffortBooks no longer holds a reference to it.';
    _updateFolderButtons('none');
    toast('Approved folder removed.');
  }
