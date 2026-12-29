async function handleFilesSelected(fileList) {
    if (demoMode) { toast('Sign up to upload real encrypted PDFs.'); return; }
    if (!requireActivePlan('upload')) return;
    const log = document.getElementById('upload-log');
    const files = Array.from(fileList || []);
    if (!files.length) return;

    await openJobEventStream(currentJobId);

    for (const file of files) {
      if (_RECEIPT_EXT_RE.test(file.name || '') || (file.type && file.type.startsWith('image/'))) {
        await uploadSingleReceiptPhoto(file, log);
        continue;
      }
      const row = document.createElement('div');
      row.className = 'upload-row';
      renderUploadProgressRow(row, file.name, 5, 'Encrypting & queueing', 'Uploading to encrypted vault...', 'badge-blue', 'Queueing');
      log.prepend(row);
      _uploadRowsByFile[file.name] = { row, filename: file.name, settled: false };
      try {
        let res, d;
        for (let attempt = 0; attempt < 3; attempt++) {
          const fd = new FormData(); fd.append('file', file);
          res = await apiFetch(`/api/jobs/${currentJobId}/upload-async`, { method: 'POST', body: fd });
          d = await res.json();
          if (res.status === 429 && attempt < 2) {
            renderUploadProgressRow(row, file.name, 5, 'Pacing upload queue', 'Waiting briefly before retrying...', 'badge-blue', 'Retrying');
            await new Promise(r => setTimeout(r, 3000));
            continue;
          }
          break;
        }
        if (!res.ok) throw new Error(d.detail || 'Upload failed');
        const fname = d.filename || file.name;
        _uploadRowsByFile[fname] = { row, filename: fname, settled: false };
        renderUploadProgressRow(row, fname, d.progress || 5, 'Queued', 'Streaming live progress...', 'badge-blue', 'Queued');
      } catch (err) {
        _uploadRowsByFile[file.name] = { row, filename: file.name, settled: true };
        renderUploadProgressRow(row, file.name, 100, 'Upload rejected', err.message, 'badge-red', 'Error');
      }
    }
    document.getElementById('file-input').value = '';
  }
