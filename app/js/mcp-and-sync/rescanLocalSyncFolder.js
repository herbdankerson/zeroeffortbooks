async function rescanLocalSyncFolder() {
    if (!_localSyncHandle) return;
    const statusEl = document.getElementById('mcp-folder-status');
    const entries = [];
    try {
      for await (const [name, entry] of _localSyncHandle.entries()) {
        if (entry.kind === 'file' && ZEB_ALLOWED_SYNC_EXT.test(name)) {
          // Read metadata only (size) without reading full file bytes
          const f = await entry.getFile();
          entries.push({ name: f.name, size: f.size, handle: entry, file: null });
        }
      }
      entries.sort((a, b) => a.name.localeCompare(b.name));
      _localSyncEntries = entries;
      if (statusEl) statusEl.innerHTML = `Approved folder: <strong>${_escMcp(_localSyncFolderName)}</strong> &middot; ${entries.length} supported file(s) detected (no contents read until you click Upload Selected / Sync Folder).`;
      _renderLocalSyncFiles();
    } catch (err) {
      _updateFolderButtons('prompt');
      if (statusEl) statusEl.innerHTML = `Could not scan <strong>${_escMcp(_localSyncFolderName)}</strong>: ${_escMcp(err.message)}`;
    }
  }
