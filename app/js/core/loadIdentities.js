async function loadIdentities() {
    if (demoMode) return;
    const el = document.getElementById('identities-list');
    try {
      const { data, error } = await authClient.getUserIdentities();
      if (error) throw error;
      const ids = (data && data.identities) || [];
      const hasGoogle = ids.some(i => i.provider === 'google');
      const hasEmail = ids.some(i => i.provider === 'email');
      document.getElementById('link-google-btn').classList.toggle('hidden', hasGoogle);
      applyPasswordCardVisibility(hasEmail);

      if (!ids.length) {
        el.innerHTML = '<p style="color:var(--muted);font-size:13.5px;margin:0;">Email login active.</p>';
        return;
      }
      el.innerHTML = ids.map(i => {
        const canUnlink = ids.length > 1;
        return `<div class="id-row">
          <div>
            <strong style="text-transform:capitalize;">${escHtml(i.provider)}</strong>
            <div style="font-size:12.5px;color:var(--muted);">${escHtml((i.identity_data && i.identity_data.email) || clientProfile.email || '')}</div>
          </div>
          ${canUnlink
            ? `<button type="button" class="btn btn-outline btn-sm" onclick="unlinkProvider('${escHtml(i.identity_id)}')">Unlink</button>`
            : '<span class="badge badge-slate">Primary</span>'}
        </div>`;
      }).join('');
    } catch {
      el.innerHTML = '<p style="color:var(--muted);font-size:13.5px;margin:0;">Signed in via GoTrue.</p>';
    }
  }
