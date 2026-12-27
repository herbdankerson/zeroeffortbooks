async function handleFilesSelected(fileList) {
    if (demoMode) { toast('Sign up to upload real encrypted PDFs.'); return; }
    if (!requireActivePlan('upload')) return;
    const log = document.getElementById('upload-log');
    for (const file of Array.from(fileList || [])) {
      if (_RECEIPT_EXT_RE.test(file.name || '') || (file.type && file.type.startsWith('image/'))) {
        await uploadSingleReceiptPhoto(file, log);
        continue;
      }
      const row = document.createElement('div');
      row.className = 'upload-row';
      renderUploadProgressRow(row, file.name, 5, 'Encrypting & queueing', 'Uploading to encrypted vault...', 'badge-blue', 'Queueing');
      log.prepend(row);
      try {
        const fd = new FormData(); fd.append('file', file);
        const res = await apiFetch(`/api/jobs/${currentJobId}/upload-async`, { method: 'POST', body: fd });
        const d = await res.json();
        if (!res.ok) throw new Error(d.detail || 'Upload failed');
        renderUploadProgressRow(row, d.filename || file.name, d.progress || 5, 'Queued', 'Waiting for background worker...', 'badge-blue', 'Queued');
        await pollJobUntilDone(row, d.filename || file.name);
      } catch (err) {
        renderUploadProgressRow(row, file.name, 100, 'Upload rejected', err.message, 'badge-red', 'Error');
      }
    }
    document.getElementById('file-input').value = '';
    await refreshCurrentJob();
  }
