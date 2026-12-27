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
