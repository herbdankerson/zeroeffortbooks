async function applyVendorClusterRule(idx, vendorNorm) {
    if (demoMode || !currentJobId) { toast('Sign in to save vendor rules.'); return; }
    const cat = document.getElementById(`vg-cat-${idx}`)?.value || 'Uncategorized';
    const tag = document.getElementById(`vg-tag-${idx}`)?.value || null;
    const scope = document.getElementById(`vg-scope-${idx}`)?.value || 'all';
    const payload = {
      vendor_norm: vendorNorm,
      category: cat,
      tx_tag: tag || null,
      scope_type: scope,
      approve: true
    };
    if (scope === 'date_range') {
      payload.date_from = document.getElementById(`vg-dfrom-${idx}`)?.value || null;
      payload.date_to = document.getElementById(`vg-dto-${idx}`)?.value || null;
    } else if (scope === 'in_city' || scope === 'outside_city') {
      const loc = document.getElementById(`vg-loc-${idx}`)?.value || '';
      if (!loc) { toast('Select a city/state first.'); return; }
      const parts = loc.split(',').map(s => s.trim());
      payload.city_filter = parts[0] || null;
      payload.state_filter = parts[1] || null;
    }
    const res = await apiFetch(`/api/jobs/${currentJobId}/rules/bulk-apply`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const out = await res.json().catch(() => ({}));
    if (res.ok) {
      toast(`Rule saved — updated ${out.matched_count} transaction(s) for ${vendorNorm}.`);
      await loadVendorGroups();
      if (typeof refreshCurrentJob === 'function') await refreshCurrentJob();
    } else {
      toast(out.detail || 'Could not apply rule.');
    }
  }
