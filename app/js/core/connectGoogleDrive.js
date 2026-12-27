async function connectGoogleDrive() {
    if (demoMode) { toast('Sign in to connect Google Drive.'); return; }
    const btn = document.getElementById('connect-drive-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Opening Drive Picker...'; }
    try {
      if (!_driveCfgCache) {
        const cr = await apiFetch('/api/integrations/google-drive/config');
        if (!cr.ok) throw new Error('Could not load Google Drive config');
        _driveCfgCache = await cr.json();
      }
      const cfg = _driveCfgCache;
      if (!cfg.enabled || !cfg.client_id || !cfg.api_key) {
        toast('Google Drive Picker API key is still being configured on the server.');
        return;
      }
      await ensureGooglePickerLibs();
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: cfg.client_id,
        scope: cfg.scope || 'https://www.googleapis.com/auth/drive.file',
        callback: async (tokenResp) => {
          if (!tokenResp || tokenResp.error || !tokenResp.access_token) {
            toast((tokenResp && tokenResp.error_description) || 'Google Drive access was cancelled.');
            return;
          }
          const docsView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
            .setIncludeFolders(true)
            .setSelectFolderEnabled(true)
            .setMimeTypes('application/pdf,text/csv,application/vnd.google-apps.spreadsheet,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.google-apps.folder');
          const picker = new window.google.picker.PickerBuilder()
            .setAppId(cfg.project_number || '317045978779')
            .setDeveloperKey(cfg.api_key)
            .setOAuthToken(tokenResp.access_token)
            .addView(docsView)
            .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
            .setTitle('Select bank statements or folders for ZeroEffortBooks')
            .setCallback(async (data) => {
              if (data.action !== window.google.picker.Action.PICKED) return;
              const docs = data.docs || [];
              let added = 0;
              for (const doc of docs) {
                const isFolder = doc.mimeType === 'application/vnd.google-apps.folder';
                const sr = await apiFetch('/api/me/connected-sources', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    provider: 'google_drive',
                    account_label: doc.name || doc.id,
                    metadata: {
                      file_id: doc.id,
                      mime_type: doc.mimeType || '',
                      url: doc.url || '',
                      is_folder: isFolder,
                    },
                  }),
                });
                if (sr.ok) {
                  const sj = await sr.json();
                  if (sj.source && !connectedSources.some(x => x.id === sj.source.id)) {
                    connectedSources.unshift(sj.source);
                  }
                  if (!sj.duplicate) added += 1;
                }
              }
              populateAccountTab();
              toast(added ? `Connected ${added} Google Drive item${added === 1 ? '' : 's'}.` : 'Selected items were already connected.');
            })
            .build();
          picker.setVisible(true);
        },
      });
      tokenClient.requestAccessToken({ prompt: '' });
    } catch (err) {
      toast(err.message || 'Could not open Google Drive Picker.');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '+ Connect Google Drive'; }
    }
  }
