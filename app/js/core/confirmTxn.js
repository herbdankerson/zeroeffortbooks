async function confirmTxn(txnId) {
    const category = document.getElementById(`cat-${txnId}`).value;
    if (demoMode) { toast('Demo mode rule saved.'); return; }
    const res = await apiFetch(`/api/jobs/${currentJobId}/confirm`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transaction_id: txnId, category })
    });
    if (res.ok) { const d = await res.json(); toast(`Saved rule: ${d.vendor_rule_saved} -> ${d.category}`); await refreshCurrentJob(); }
  }
