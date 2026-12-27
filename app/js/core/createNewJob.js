async function createNewJob(e) {
    e.preventDefault();
    const res = await apiFetch('/api/me/jobs', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tax_year: Number(document.getElementById('nj-year').value), cadence: document.getElementById('nj-cadence').value })
    });
    if (res.ok) {
      const j = (await res.json()).job;
      jobsList.unshift(j); renderJobSelector(); currentJobId = j.id;
      const _js2 = document.getElementById('job-select'); if (_js2) _js2.value = currentJobId;
      closeNewJobModal(); await refreshCurrentJob();
    }
  }
