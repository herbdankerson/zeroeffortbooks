async function uploadSelectedLocalFolderFiles() {
    const checked = Array.from(document.querySelectorAll('.mcp-folder-file-cb:checked'))
      .map(cb => Number(cb.getAttribute('data-idx')))
      .filter(i => Number.isInteger(i) && _localSyncEntries[i]);
    if (!checked.length) { toast('Select at least one file to upload.'); return; }
    if (demoMode) { toast('Sign up to upload real encrypted PDFs and receipts.'); return; }
    if (!requireActivePlan('upload')) return;
    const files = [];
    for (const idx of checked) {
      const entry = _localSyncEntries[idx];
      const f = entry.file || await entry.handle.getFile();
      files.push(f);
    }
    switchTab('uploads');
    await handleFilesSelected(files);
  }
