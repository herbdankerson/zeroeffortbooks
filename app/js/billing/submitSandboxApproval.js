async function submitSandboxApproval(paymentMethod) {
    const selected = _pendingApprovals.filter(a => _selectedPendingIds.has(a.job_id));
    if (!selected.length) return;
    const errEl = document.getElementById('sbx-modal-error');
    if (errEl) { errEl.classList.add('hidden'); errEl.textContent = ''; }

    // Validate fake card inputs strictly client-side; NEVER transmit PAN, expiry, or CVC
    let last4 = '4242';
    if (paymentMethod === 'sandbox_card') {
      const digits = (document.getElementById('sbx-card-num')?.value || '').replace(/\D/g, '');
      const exp = (document.getElementById('sbx-card-exp')?.value || '').trim();
      const cvc = (document.getElementById('sbx-card-cvc')?.value || '').replace(/\D/g, '');
      if (digits.length < 4) {
        if (errEl) { errEl.textContent = 'Enter any test card number (at least 4 digits).'; errEl.classList.remove('hidden'); }
        return;
      }
      if (!/^\d{2}\/\d{2}$/.test(exp)) {
        if (errEl) { errEl.textContent = 'Use MM/YY format for the test expiry date.'; errEl.classList.remove('hidden'); }
        return;
      }
      if (cvc.length < 3 || cvc.length > 4) {
        if (errEl) { errEl.textContent = 'Enter a 3 or 4 digit test CVC.'; errEl.classList.remove('hidden'); }
        return;
      }
      last4 = digits.slice(-4);
    } else if (paymentMethod === 'sandbox_google_pay') {
      last4 = '0001';
    } else if (paymentMethod === 'sandbox_apple_pay') {
      last4 = '0002';
    }

    const sandboxToken = _makeSandboxToken();
    const btns = ['sbx-card-submit', 'sbx-gpay-btn', 'sbx-apay-btn'].map(id => document.getElementById(id)).filter(Boolean);
    btns.forEach(b => { b.disabled = true; });

    try {
      const totalCents = selected.reduce((s, a) => s + Number(a.quoted_cents || 0), 0);
      let labelMethod = paymentMethod === 'sandbox_google_pay'
        ? 'Google Pay (Sandbox)'
        : (paymentMethod === 'sandbox_apple_pay' ? 'Apple Pay (Sandbox)' : `Test Card •••• ${last4}`);

      if (demoMode) {
        const doneIds = new Set(selected.map(a => a.job_id));
        _pendingApprovals = _pendingApprovals.filter(a => !doneIds.has(a.job_id));
        _selectedPendingIds.clear();
        renderPendingApprovals();
        closeSandboxCheckoutModal();
        const banner = document.getElementById('approval-confirm-banner');
        const text = document.getElementById('approval-confirm-text');
        if (banner && text) {
          text.innerHTML = `<strong>Demo Approval Confirmed!</strong> Approved ${selected.length} item${selected.length === 1 ? '' : 's'} totaling <strong>${fmtMoney(totalCents)}</strong> via ${escHtml(labelMethod)}. (Local demo simulation — no charge.)`;
          banner.classList.remove('hidden');
        }
        toast(`Approved ${selected.length} demo item${selected.length === 1 ? '' : 's'}.`);
        return;
      }

      const res = await apiFetch('/api/sandbox/approve-charge', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          job_ids: selected.map(a => a.job_id),
          payment_method: paymentMethod,
          test_last4: last4,
          sandbox_token: sandboxToken,
          billing_mode: _getSelectedBillingMode()
        })
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.detail || 'Sandbox approval failed.');

      closeSandboxCheckoutModal();
      const banner = document.getElementById('approval-confirm-banner');
      const text = document.getElementById('approval-confirm-text');
      if (banner && text) {
        text.innerHTML = `<strong>Sandbox Payment Approved!</strong> Approved ${(d.approved_job_ids || selected).length} job${selected.length === 1 ? '' : 's'} totaling <strong>${fmtMoney(d.total_cents || totalCents)}</strong> via ${escHtml(labelMethod)} (ref: <code>${escHtml(d.payment_id || '')}</code>).`;
        banner.classList.remove('hidden');
      }
      _selectedPendingIds.clear();
      toast('Sandbox charge approved — refreshing workspace...');
      try {
        const meRes = await apiFetch('/api/me');
        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.client) clientProfile = meData.client;
          if (meData.entitlement) clientEntitlement = meData.entitlement;
          if (Array.isArray(meData.jobs)) jobsList = meData.jobs;
          if (typeof renderPlanStatus === 'function') renderPlanStatus();
        }
      } catch (_meErr) {}
      if (typeof loadJob === 'function' && currentJobId) await loadJob();
      await loadBillingTab();
    } catch (err) {
      if (errEl) { errEl.textContent = err.message || 'Could not approve charge.'; errEl.classList.remove('hidden'); }
    } finally {
      btns.forEach(b => { b.disabled = false; });
    }
  }
