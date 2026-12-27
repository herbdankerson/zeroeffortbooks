  // ============================================================================
  // MCP & Connections Tab (Hosted Client MCP + Approved Local Folder Sync)
  // ============================================================================
  const ZEB_MCP_ENDPOINT = 'https://mcp.zeroeffortbooks.com/mcp';
  const ZEB_IDB_NAME = 'zeb_local_sync';
  const ZEB_IDB_STORE = 'folders';
  const ZEB_IDB_KEY = 'approved_folder';
  const ZEB_ALLOWED_SYNC_EXT = /\.(pdf|csv|jpg|jpeg|png|webp|heic)$/i;

  let _mcpDemoConnections = [
    {
      id: 'demo-gemini-001',
      client_name: 'Gemini',
      client_id: 'demo-gemini-oauth-client',
      scopes: ['openid', 'email', 'profile'],
      connected_at: '2026-12-23T19:30:00Z',
      last_used_at: '2026-12-23T20:15:00Z',
      revoked_at: null,
      status: 'active'
    }
  ];
  let _localSyncHandle = null;
  let _localSyncFolderName = '';
  let _localSyncEntries = []; // [{ name, size, file?, handle? }]

  function _formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes < 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function _formatMcpDate(iso) {
    if (!iso) return '—';
    try {
      return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
    } catch (_) {
      return String(iso);
    }
  }

  function _escMcp(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  async function copyMcpEndpoint() {
    try {
      await navigator.clipboard.writeText(ZEB_MCP_ENDPOINT);
      toast('Copied Client MCP endpoint URL.');
    } catch (_) {
      const ta = document.createElement('textarea');
      ta.value = ZEB_MCP_ENDPOINT;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
      toast('Copied Client MCP endpoint URL.');
    }
  }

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

  async function loadMcpConnections() {
    const el = document.getElementById('mcp-connections-list');
    if (!el) return;
    if (demoMode) {
      renderMcpConnections(_mcpDemoConnections);
      return;
    }
    el.innerHTML = '<p style="font-size:13.5px;color:var(--muted);">Loading connected clients&hellip;</p>';
    try {
      const res = await apiFetch('/api/me/mcp-connections');
      if (!res.ok) throw new Error('Unable to load MCP connections');
      const d = await res.json();
      renderMcpConnections(d.connections || []);
    } catch (err) {
      el.innerHTML = `<p style="font-size:13.5px;color:var(--red);">Could not load connections: ${_escMcp(err.message)}</p>`;
    }
  }

  function renderMcpConnections(rows) {
    const el = document.getElementById('mcp-connections-list');
    if (!el) return;
    if (!rows || !rows.length) {
      el.innerHTML = '<p style="font-size:13.5px;color:var(--muted);">No AI clients connected yet. Copy the endpoint above and add it in Gemini, Claude, or ChatGPT to authorize access.</p>';
      return;
    }
    el.innerHTML = rows.map(r => {
      const isActive = r.status === 'active';
      const badgeClass = isActive ? 'badge-green' : 'badge-amber';
      const badgeLabel = isActive ? 'Active' : 'Revoked';
      const scopes = (r.scopes || []).map(s => `<code style="background:#F1F5F9;color:#334155;padding:2px 6px;border-radius:5px;font-size:11.5px;">${_escMcp(s)}</code>`).join(' ');
      const actionBtn = isActive
        ? `<button type="button" class="btn btn-outline btn-sm" style="border-color:#FCA5A5;color:var(--red);" onclick="revokeMcpConnection('${_escMcp(r.id)}','${_escMcp(r.client_name)}')">Disconnect / Revoke</button>`
        : `<span style="font-size:12px;color:var(--muted);">Revoked ${_escMcp(_formatMcpDate(r.revoked_at))}</span>`;
      return `
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;flex-wrap:wrap;padding:12px 14px;border:1px solid var(--border);border-radius:10px;margin-bottom:8px;background:#fff;">
          <div style="min-width:220px;flex:1;">
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="color:var(--navy);font-size:14.5px;">${_escMcp(r.client_name || 'AI Connector')}</strong>
              <span class="badge ${badgeClass}">${badgeLabel}</span>
            </div>
            <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
              <span style="font-size:12px;color:var(--muted);">Scopes:</span> ${scopes || '<span style="font-size:12px;color:var(--muted);">openid</span>'}
            </div>
            <div style="margin-top:6px;font-size:12px;color:var(--muted);">
              Connected: ${_escMcp(_formatMcpDate(r.connected_at))} &middot; Last used: ${_escMcp(_formatMcpDate(r.last_used_at))}
            </div>
          </div>
          <div style="display:flex;align-items:center;">${actionBtn}</div>
        </div>
      `;
    }).join('');
  }

  async function revokeMcpConnection(id, name) {
    if (!confirm(`Disconnect and revoke "${name || 'this AI client'}" from your ZeroEffortBooks account?\n\nYou can reconnect anytime by re-authorizing the connector.`)) return;
    if (demoMode) {
      _mcpDemoConnections = _mcpDemoConnections.map(c =>
        c.id === id ? { ...c, status: 'revoked', revoked_at: new Date().toISOString() } : c
      );
      renderMcpConnections(_mcpDemoConnections);
      toast(`${name || 'Client'} disconnected (Demo Mode).`);
      return;
    }
    try {
      const res = await apiFetch(`/api/me/mcp-connections/${encodeURIComponent(id)}/revoke`, { method: 'POST' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Failed to revoke connection');
      toast(`${name || 'Client'} disconnected.`);
      await loadMcpConnections();
    } catch (err) {
      toast(`Could not revoke: ${err.message}`);
    }
  }

  // --- IndexedDB helpers for persisting FileSystemDirectoryHandle ---
  function _openSyncDb() {
    return new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('IndexedDB unavailable')); return; }
      const req = indexedDB.open(ZEB_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(ZEB_IDB_STORE)) {
          req.result.createObjectStore(ZEB_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function _saveFolderHandle(name, handle) {
    try {
      const db = await _openSyncDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(ZEB_IDB_STORE, 'readwrite');
        tx.objectStore(ZEB_IDB_STORE).put({ name, handle, savedAt: new Date().toISOString() }, ZEB_IDB_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (_) {}
  }

  async function _loadFolderHandle() {
    try {
      const db = await _openSyncDb();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(ZEB_IDB_STORE, 'readonly');
        const g = tx.objectStore(ZEB_IDB_STORE).get(ZEB_IDB_KEY);
        g.onsuccess = () => resolve(g.result || null);
        g.onerror = () => reject(g.error);
      });
      db.close();
      return rec;
    } catch (_) {
      return null;
    }
  }

  async function _clearFolderHandle() {
    try {
      const db = await _openSyncDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(ZEB_IDB_STORE, 'readwrite');
        tx.objectStore(ZEB_IDB_STORE).delete(ZEB_IDB_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (_) {}
  }

  function _updateFolderButtons(state) {
    // state: 'none' | 'prompt' | 'granted' | 'fallback'
    const regrant = document.getElementById('mcp-regrant-folder-btn');
    const rescan = document.getElementById('mcp-rescan-folder-btn');
    const remove = document.getElementById('mcp-remove-folder-btn');
    if (regrant) regrant.classList.toggle('hidden', state !== 'prompt');
    if (rescan) rescan.classList.toggle('hidden', state !== 'granted');
    if (remove) remove.classList.toggle('hidden', state === 'none');
  }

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

  async function regrantLocalSyncFolder() {
    if (!_localSyncHandle) { await chooseLocalSyncFolder(); return; }
    try {
      const perm = await _localSyncHandle.requestPermission({ mode: 'read' });
      if (perm === 'granted') {
        _updateFolderButtons('granted');
        await rescanLocalSyncFolder();
        toast(`Access restored for ${_localSyncFolderName}`);
      } else {
        toast('Read permission was not granted.');
      }
    } catch (err) {
      toast(`Permission request failed: ${err.message}`);
    }
  }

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

  function toggleAllLocalFolderFiles(checked) {
    document.querySelectorAll('.mcp-folder-file-cb').forEach(cb => { cb.checked = !!checked; });
  }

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
