async function loadCloudImportConfig() {
    try {
      const r = await fetch(`${API_BASE}/api/config/public`);
      if (r.ok) {
        const cfg = await r.json();
        _publicIntegrations = cfg.integrations || {};
        // Hydrate every [data-zeb-config] element directly from Postgres public config
        document.querySelectorAll('[data-zeb-config]').forEach((el) => {
          const path = (el.getAttribute('data-zeb-config') || '').split('.');
          let cur = cfg;
          for (const part of path) {
            cur = cur && typeof cur === 'object' ? cur[part] : undefined;
          }
          if (typeof cur === 'string' && cur.trim()) {
            el.textContent = cur;
          }
        });
        const mcpList = document.getElementById('mcp-tools-list');
        if (mcpList && Array.isArray(cfg.mcp?.tools) && cfg.mcp.tools.length) {
          mcpList.innerHTML = cfg.mcp.tools
            .map((t) => `<code style="background:#EFF6FF;color:#1D5BFF;padding:3px 8px;border-radius:6px;">${String(t).replace(/[<>&"]/g, '')}</code>`)
            .join('');
        }
      }
    } catch (_) {
      _publicIntegrations = _publicIntegrations || {};
    }
    const driveBtn = document.getElementById('upload-drive-btn');
    const dropboxBtn = document.getElementById('upload-dropbox-btn');
    const mcpDriveBtn = document.getElementById('mcp-connect-drive-btn');
    const mcpDropboxBtn = document.getElementById('mcp-connect-dropbox-btn');
    const mcpCloudBadge = document.getElementById('mcp-cloud-status-badge');
    const ints = _publicIntegrations || {};
    const driveReady = !!(ints.google_drive_enabled || ints.google_drive_picker_api_key);
    const dropboxReady = !!ints.dropbox_enabled;

    if (driveBtn) {
      driveBtn.disabled = !driveReady;
      driveBtn.title = driveReady
        ? 'Pick PDF statements or receipt photos via Google Drive Picker (drive.file scope)'
        : 'Google Drive Picker ready — configure GOOGLE_PICKER_API_KEY and GOOGLE_CLIENT_ID in backend .env';
      driveBtn.textContent = driveReady ? 'Import from Google Drive' : 'Google Drive (setup needed)';
    }
    if (mcpDriveBtn) {
      mcpDriveBtn.disabled = !driveReady;
      mcpDriveBtn.style.opacity = driveReady ? '' : '0.65';
      mcpDriveBtn.style.cursor = driveReady ? '' : 'not-allowed';
      mcpDriveBtn.title = driveReady
        ? 'Pick PDF statements or receipt photos via Google Drive Picker (drive.file scope)'
        : 'Google Drive Picker not configured yet';
      mcpDriveBtn.textContent = driveReady ? 'Google Drive Picker (Ready)' : 'Google Drive (setup needed)';
    }
    if (dropboxBtn) {
      dropboxBtn.disabled = !dropboxReady;
      dropboxBtn.title = dropboxReady
        ? 'Import PDF statements, receipt images, or CSVs directly from Dropbox'
        : 'Dropbox Chooser ready — add DROPBOX_APP_KEY to backend .env to enable';
      dropboxBtn.textContent = dropboxReady ? 'Import from Dropbox' : 'Dropbox (add DROPBOX_APP_KEY)';
    }
    if (mcpDropboxBtn) {
      mcpDropboxBtn.disabled = !dropboxReady;
      mcpDropboxBtn.style.opacity = dropboxReady ? '' : '0.65';
      mcpDropboxBtn.style.cursor = dropboxReady ? '' : 'not-allowed';
      mcpDropboxBtn.title = dropboxReady
        ? 'Import PDF statements, receipt images, or CSVs directly from Dropbox'
        : 'Dropbox Chooser not configured yet';
      mcpDropboxBtn.textContent = dropboxReady ? 'Dropbox Chooser (Ready)' : 'Dropbox (setup needed)';
    }
    if (mcpCloudBadge) {
      if (driveReady && dropboxReady) {
        mcpCloudBadge.className = 'badge badge-green';
        mcpCloudBadge.textContent = 'Drive & Dropbox Ready';
      } else if (driveReady || dropboxReady) {
        mcpCloudBadge.className = 'badge badge-teal';
        mcpCloudBadge.textContent = driveReady ? 'Google Drive Ready' : 'Dropbox Ready';
      } else {
        mcpCloudBadge.className = 'badge badge-slate';
        mcpCloudBadge.textContent = 'Setup Pending';
      }
    }
  }
