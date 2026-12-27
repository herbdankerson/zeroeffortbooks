  /* =====================================================================
     Cloud File Imports: Google Drive Picker (drive.file) & Dropbox Chooser
     Reads public config from GET /api/config/public (zero hardcoded keys).
     ===================================================================== */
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

  async function importFromGoogleDrive() {
    if (demoMode) { toast('Sign in to import real files from Google Drive.'); return; }
    if (!_publicIntegrations) await loadCloudImportConfig();
    const logEl = document.getElementById('upload-log');
    const btn = document.getElementById('upload-drive-btn');
    try {
      if (btn) { btn.disabled = true; btn.textContent = 'Opening Google Drive...'; }
      let cfg = _publicIntegrations || {};
      if (!cfg.google_drive_picker_api_key || !cfg.google_oauth_client_id) {
        const cr = await apiFetch('/api/integrations/google-drive/config');
        if (cr.ok) {
          const d = await cr.json();
          cfg = {
            google_drive_picker_api_key: d.api_key,
            google_oauth_client_id: d.client_id,
            google_project_number: d.project_number,
            google_drive_enabled: d.enabled
          };
        }
      }
      if (!cfg.google_drive_picker_api_key || !cfg.google_oauth_client_id) {
        toast('Google Drive Picker is not configured yet.');
        return;
      }
      await Promise.all([
        loadScriptOnce('https://accounts.google.com/gsi/client'),
        loadScriptOnce('https://apis.google.com/js/api.js')
      ]);
      await new Promise((resolve, reject) => gapi.load('picker', { callback: resolve, onerror: reject }));
      const tokenClient = google.accounts.oauth2.initTokenClient({
        client_id: cfg.google_oauth_client_id,
        scope: 'https://www.googleapis.com/auth/drive.file',
        callback: async (tokResp) => {
          if (tokResp.error || !tokResp.access_token) {
            toast('Google Drive authorization cancelled.');
            return;
          }
          const docsView = new google.picker.DocsView()
            .setIncludeFolders(true)
            .setSelectFolderEnabled(false)
            .setMimeTypes('application/pdf,image/jpeg,image/png,image/webp,text/csv');
          const picker = new google.picker.PickerBuilder()
            .setAppId(cfg.google_project_number || '317045978779')
            .setOAuthToken(tokResp.access_token)
            .setDeveloperKey(cfg.google_drive_picker_api_key)
            .enableFeature(google.picker.Feature.MULTISELECT_ENABLED)
            .addView(docsView)
            .setCallback(async (data) => {
              if (data.action !== google.picker.Action.PICKED) return;
              const docs = (data.docs || []).map(doc => ({
                file_id: doc.id,
                name: doc.name,
                mime_type: doc.mimeType
              }));
              if (!docs.length) return;
              const row = document.createElement('div');
              row.style.cssText = 'font-size:13px;padding:6px 0;color:var(--muted);';
              row.textContent = `Importing ${docs.length} file(s) from Google Drive...`;
              if (logEl) logEl.prepend(row);
              try {
                const res = await apiFetch('/api/uploads/import/google-drive', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    job_id: currentJobId || null,
                    access_token: tokResp.access_token,
                    files: docs
                  })
                });
                const out = await res.json().catch(() => ({}));
                if (!res.ok) throw new Error(out.detail || 'Drive import failed.');
                const okCount = (out.imported || []).length;
                const errCount = (out.errors || []).length;
                row.style.color = errCount ? '#B45309' : '#1D5BFF';
                row.textContent = `Google Drive: imported ${okCount} file(s)${errCount ? `, ${errCount} skipped` : ''}.`;
                await loadPendingApprovals();
                if (typeof loadJob === 'function' && currentJobId) await loadJob();
              } catch (err) {
                row.style.color = '#DC2626';
                row.textContent = `Google Drive import failed: ${err.message}`;
              }
            })
            .build();
          picker.setVisible(true);
        }
      });
      tokenClient.requestAccessToken({ prompt: '' });
    } catch (err) {
      toast('Could not open Google Drive Picker: ' + (err.message || err));
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Import from Google Drive'; }
    }
  }

  function _loadDropboxScript(appKey) {
    if (window.Dropbox && typeof window.Dropbox.choose === 'function') return Promise.resolve();
    if (_dropboxScriptPromise) return _dropboxScriptPromise;
    _dropboxScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://www.dropbox.com/static/api/2/dropins.js';
      s.id = 'dropboxjs';
      s.setAttribute('data-app-key', appKey);
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed to load Dropbox Chooser script.'));
      document.head.appendChild(s);
    });
    return _dropboxScriptPromise;
  }

  async function importFromDropbox() {
    if (demoMode) { toast('Sign in to import real files from Dropbox.'); return; }
    if (!_publicIntegrations) await loadCloudImportConfig();
    const ints = _publicIntegrations || {};
    if (!ints.dropbox_enabled || !ints.dropbox_app_key) {
      toast('Dropbox Chooser is not configured yet — add DROPBOX_APP_KEY to backend .env.');
      return;
    }
    const logEl = document.getElementById('upload-log');
    try {
      await _loadDropboxScript(ints.dropbox_app_key);
      window.Dropbox.choose({
        linkType: 'direct',
        multiselect: true,
        extensions: ['.pdf', '.jpg', '.jpeg', '.png', '.webp', '.heic', '.csv'],
        success: async (files) => {
          if (!files || !files.length) return;
          const row = document.createElement('div');
          row.style.cssText = 'font-size:13px;padding:6px 0;color:var(--muted);';
          row.textContent = `Importing ${files.length} file(s) from Dropbox...`;
          if (logEl) logEl.prepend(row);
          try {
            const payloadFiles = files.map(f => ({ url: f.link, name: f.name, size: f.bytes || null }));
            const res = await apiFetch('/api/uploads/import/dropbox', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ job_id: currentJobId || null, files: payloadFiles })
            });
            const out = await res.json().catch(() => ({}));
            if (!res.ok) throw new Error(out.detail || 'Dropbox import failed.');
            const okCount = (out.imported || []).length;
            const errCount = (out.errors || []).length;
            row.style.color = errCount ? '#B45309' : '#1D5BFF';
            row.textContent = `Dropbox: imported ${okCount} file(s)${errCount ? `, ${errCount} skipped` : ''}.`;
            await loadPendingApprovals();
            if (typeof loadJob === 'function' && currentJobId) await loadJob();
          } catch (err) {
            row.style.color = '#DC2626';
            row.textContent = `Dropbox import failed: ${err.message}`;
          }
        },
        cancel: () => {}
      });
    } catch (err) {
      toast('Could not open Dropbox Chooser: ' + (err.message || err));
    }
  }

  // Hydrate integration button states and pending badge gently after page load
  window.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => { try { loadCloudImportConfig(); } catch (_) {} }, 250);
  });

  async function viewReceiptImage(id, title) {
    const modal = document.getElementById('ocr-page-modal');
    const body = document.getElementById('ocr-page-body');
    const ttl = document.getElementById('ocr-page-title');
    if (ttl) ttl.textContent = title || 'Normalized Receipt Photo';
    if (body) body.innerHTML = 'Decrypting normalized PNG...';
    if (modal) modal.classList.add('open');
    try {
      const res = await apiFetch(`/api/receipts/${id}/image`);
      if (!res.ok) throw new Error('Receipt image unavailable');
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      body.innerHTML = `<img src="${url}" alt="Normalized receipt photo" style="max-width:100%;border-radius:8px;">`;
    } catch (err) {
      if (body) body.textContent = err.message;
    }
  }
