async function saveBillingModeChoice() {
    if (demoMode) { toast('Sign in to save your billing choice.'); return; }
    const mode = _getSelectedBillingMode();
    const accts = Math.max(1, parseInt(document.getElementById('bm-accounts').value || '1', 10));
    const rcpts = Math.max(0, parseInt(document.getElementById('bm-receipts').value || '0', 10));
    const btn = document.getElementById('bm-save-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    try {
      const res = await apiFetch('/api/me/billing-mode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          billing_mode: mode,
          tax_years: [],
          annual_accounts: accts,
          receipts_estimate: rcpts,
          auto_bill_monthly: false
        })
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.detail || 'Could not save plan choice');
      }
      const d = await res.json();
      if (d.client) clientProfile = d.client;
      if (d.entitlement) clientEntitlement = d.entitlement;
      const label = (window.ZEB_CONFIG && window.ZEB_CONFIG.pricing)
        ? (mode === 'annual' ? (window.ZEB_CONFIG.pricing.annual_label || 'Annual Plan') : (window.ZEB_CONFIG.pricing.payg_label || 'Pay-As-You-Go'))
        : (mode === 'annual' ? 'Annual Plan' : 'Pay-As-You-Go');
      toast(`Saved ${label} preference.`);
      await loadBillingTab();
    } catch (err) {
      toast(err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Save Plan Choice'; }
    }
  }
