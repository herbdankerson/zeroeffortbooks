async function downloadExport(fmt) {
    if (demoMode) { toast('Sign in to export files.'); return; }
    const res = await apiFetch(`/api/jobs/${currentJobId}/export/${fmt}`);
    if (!res.ok) { toast('Export failed'); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `ZeroEffortBooks_${currentJobData.job.tax_year}.${fmt}`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }
