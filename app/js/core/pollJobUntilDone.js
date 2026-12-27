async function pollJobUntilDone(row, filename) {
    const maxPolls = 180; // ~4.5 min cap at 1.5s interval
    for (let i = 0; i < maxPolls; i++) {
      await new Promise(r => setTimeout(r, 1500));
      const sr = await apiFetch(`/api/jobs/${currentJobId}/status`);
      if (!sr.ok) continue;
      const st = await sr.json();
      const stage = st.stage || 'processing';
      const detail = st.stage_detail || '';
      const pct = Number(st.progress || 0);
      const stageLabel = stage.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      if (stage === 'failed') {
        renderUploadProgressRow(row, filename, 100, 'Failed', st.error_message || detail, 'badge-red', 'Error');
        return;
      }
      if (stage === 'ready_for_review') {
        const isPendingFmt = st.format_status === 'new_pending_verification';
        renderUploadProgressRow(
          row, filename, 100,
          isPendingFmt ? 'Ready (New Format Pending Confirmation)' : 'Ready for Review',
          detail,
          isPendingFmt ? 'badge-amber' : 'badge-teal',
          isPendingFmt ? 'Verify Format' : 'Done'
        );
        return;
      }
      renderUploadProgressRow(row, filename, pct, stageLabel, detail, 'badge-blue', `${pct}%`);
    }
    renderUploadProgressRow(row, filename, 95, 'Still processing in background', 'Refresh the page in a moment to see final results.', 'badge-amber', 'Background');
  }
