async function pollJobUntilDone(row, filename) {
    const maxPolls = 240; // ~6 min cap at 1.5s interval
    let sawActive = false;
    let lastRefresh = Date.now();
    for (let i = 0; i < maxPolls; i++) {
      await new Promise(r => setTimeout(r, 1500));
      const sr = await apiFetch(`/api/jobs/${currentJobId}/status`);
      if (!sr.ok) continue;
      const st = await sr.json();
      const stage = st.stage || 'processing';
      const detail = st.stage_detail || '';
      const pct = Number(st.progress || 0);
      const stageLabel = stage.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());

      if (stage !== 'ready_for_review' && stage !== 'failed' && stage !== 'quarantined_qc') {
        sawActive = true;
      }

      // Live-refresh Verified Accounts & counts every 6s during multi-file uploads
      if (Date.now() - lastRefresh > 6000) {
        lastRefresh = Date.now();
        try { await refreshCurrentJob(); } catch (_) {}
      }

      if (stage === 'failed') {
        renderUploadProgressRow(row, filename, 100, 'Failed', st.error_message || detail, 'badge-red', 'Error');
        try { await refreshCurrentJob(); } catch (_) {}
        return;
      }
      if (stage === 'quarantined_qc') {
        renderUploadProgressRow(row, filename, 100, 'Held by Quality Gate', st.error_message || detail, 'badge-amber', 'Quarantined');
        try { await refreshCurrentJob(); } catch (_) {}
        return;
      }
      if (stage === 'ready_for_review' && (sawActive || i >= 2)) {
        const isPendingFmt = st.format_status === 'new_pending_verification';
        renderUploadProgressRow(
          row, filename, 100,
          isPendingFmt ? 'Ready (New Format Pending Confirmation)' : 'Ready for Review',
          detail,
          isPendingFmt ? 'badge-amber' : 'badge-blue',
          isPendingFmt ? 'Verify Format' : 'Verified'
        );
        try { await refreshCurrentJob(); } catch (_) {}
        return;
      }
      renderUploadProgressRow(row, filename, pct, stageLabel, detail, 'badge-blue', `${pct}%`);
    }
    try { await refreshCurrentJob(); } catch (_) {}
    renderUploadProgressRow(row, filename, 95, 'Still processing in background', 'Refresh the page in a moment to see final results.', 'badge-amber', 'Background');
  }
