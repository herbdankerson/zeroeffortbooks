window.approveUxSection = async function(sec) {
    const body = { job_id: (typeof currentJobId !== 'undefined' && currentJobId) ? currentJobId : null };
    const res = await apiFetch(`/api/review/sections/${encodeURIComponent(sec)}/approve`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(body),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };
