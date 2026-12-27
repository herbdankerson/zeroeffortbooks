function toggleAllLocalFolderFiles(checked) {
    document.querySelectorAll('.mcp-folder-file-cb').forEach(cb => { cb.checked = !!checked; });
  }
