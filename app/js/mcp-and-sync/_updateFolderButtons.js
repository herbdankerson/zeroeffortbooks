function _updateFolderButtons(state) {
    // state: 'none' | 'prompt' | 'granted' | 'fallback'
    const regrant = document.getElementById('mcp-regrant-folder-btn');
    const rescan = document.getElementById('mcp-rescan-folder-btn');
    const remove = document.getElementById('mcp-remove-folder-btn');
    if (regrant) regrant.classList.toggle('hidden', state !== 'prompt');
    if (rescan) rescan.classList.toggle('hidden', state !== 'granted');
    if (remove) remove.classList.toggle('hidden', state === 'none');
  }
