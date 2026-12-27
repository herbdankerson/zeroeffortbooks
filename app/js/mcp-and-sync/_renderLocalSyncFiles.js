function _renderLocalSyncFiles() {
    const wrap = document.getElementById('mcp-folder-files-wrap');
    const list = document.getElementById('mcp-folder-files-list');
    const count = document.getElementById('mcp-folder-file-count');
    const selAll = document.getElementById('mcp-folder-select-all');
    if (!wrap || !list) return;
    if (count) count.textContent = String(_localSyncEntries.length);
    if (!_localSyncEntries.length) {
      wrap.classList.add('hidden');
      return;
    }
    wrap.classList.remove('hidden');
    if (selAll) selAll.checked = true;
    list.innerHTML = _localSyncEntries.map((item, idx) => `
      <label style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 12px;border-bottom:1px solid #F1F5F9;cursor:pointer;font-size:13px;">
        <span style="display:inline-flex;align-items:center;gap:8px;min-width:0;">
          <input type="checkbox" class="mcp-folder-file-cb" data-idx="${idx}" checked>
          <span style="color:var(--navy);font-weight:500;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${_escMcp(item.name)}</span>
        </span>
        <span style="color:var(--muted);font-size:12px;white-space:nowrap;">${_formatBytes(item.size)}</span>
      </label>
    `).join('');
  }
