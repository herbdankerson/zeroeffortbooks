async function chooseLocalSyncFolder() {
    if (typeof window.showDirectoryPicker !== 'function') {
      const inp = document.getElementById('mcp-folder-fallback-input');
      if (inp) inp.click();
      return;
    }
    try {
      const handle = await window.showDirectoryPicker({ mode: 'read' });
      _localSyncHandle = handle;
      _localSyncFolderName = handle.name || 'Approved Folder';
      await _saveFolderHandle(_localSyncFolderName, handle);
      _updateFolderButtons('granted');
      await rescanLocalSyncFolder();
      toast(`Approved folder: ${_localSyncFolderName}`);
    } catch (err) {
      if (err && err.name !== 'AbortError') toast(`Could not open folder: ${err.message}`);
    }
  }
