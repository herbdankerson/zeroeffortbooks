function populateAccountTab() {
    if (!clientProfile) return;
    const prefs = clientProfile.preferences || {};
    document.getElementById('p-name').value = clientProfile.full_name || '';
    document.getElementById('p-biz').value = clientProfile.business_name || '';
    document.getElementById('p-notify').value = prefs.notification_channel || 'email';
    document.getElementById('p-tab').value = prefs.default_tab || 'overview';
    document.getElementById('p-export').value = prefs.default_export_format || 'xlsx';
    document.getElementById('p-autopurge').checked = prefs.auto_purge_on_approval !== false;

    const legal = clientProfile.legal_acceptance || {};
    const legalEl = document.getElementById('legal-status');
    if (legal.terms_version) {
      legalEl.innerHTML = `<span class="badge badge-teal">Accepted</span> Terms &amp; Privacy <strong>v${escHtml(legal.terms_version)}</strong> on ${escHtml(legal.accepted_at ? new Date(legal.accepted_at).toLocaleString() : 'signup')}.`;
    } else {
      legalEl.innerHTML = `No recorded version yet. <button type="button" class="btn btn-blue btn-sm" style="margin-left:8px;" onclick="acceptCurrentLegal()">Accept v${LEGAL_VERSION} Now</button>`;
    }

    const srcEl = document.getElementById('sources-list');
    if (!connectedSources.length) {
      srcEl.innerHTML = '<p style="color:var(--muted);font-size:14px;margin:0;">No external bank feeds or cloud folders connected yet.</p>';
    } else {
      srcEl.innerHTML = connectedSources.map(s => `
        <div class="id-row">
          <div><strong>${escHtml(s.provider)}</strong> <span style="color:var(--muted);font-size:13px;">${escHtml(s.account_label || '')}</span></div>
          <button type="button" class="btn btn-outline btn-sm" onclick="disconnectSource('${escHtml(s.id)}')">Disconnect</button>
        </div>
      `).join('');
    }
  }
