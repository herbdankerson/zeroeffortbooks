window.labelUxTrip = async function(tripKey, label) {
    const autoEl = document.getElementById('trip-auto-' + tripKey.replace(/[^a-zA-Z0-9]/g,'_'));
    const autoTag = autoEl ? autoEl.checked : true;
    const res = await apiFetch(`/api/trips/${encodeURIComponent(tripKey)}/label`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ label, auto_tag_expenses: autoTag }),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };
