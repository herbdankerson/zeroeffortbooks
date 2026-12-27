async function acceptLegalGate() {
    const chk = document.getElementById('gate-legal-check');
    const errEl = document.getElementById('gate-legal-err');
    const btn = document.getElementById('gate-agree-btn');
    if (!chk.checked) {
      errEl.textContent = 'Please check the box to accept the Terms of Service and Privacy Policy.';
      errEl.classList.remove('hidden');
      return;
    }
    errEl.classList.add('hidden');
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      const res = await apiFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ terms_version: LEGAL_VERSION, privacy_version: LEGAL_VERSION })
      });
      if (!res.ok) throw new Error('Could not record your acceptance. Please try again.');
      document.getElementById('legal-gate-modal').classList.remove('open');
      await bootPortal();
    } catch (err) {
      errEl.textContent = err.message || 'Could not save acceptance.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'I Agree & Continue';
    }
  }
