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
