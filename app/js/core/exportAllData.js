async function exportAllData() {
    if (demoMode) { toast('Sign in to export your data.'); return; }
    const res = await apiFetch('/api/me/export-data');
    if (!res.ok) { toast('Export failed'); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ZeroEffortBooks_MyData.json';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }
