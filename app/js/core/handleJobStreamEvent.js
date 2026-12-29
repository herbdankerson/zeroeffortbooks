function handleJobStreamEvent(evt) {
    if (!evt || typeof evt !== 'object') return;
    if (evt.event === 'connected') {
      if (evt.snapshot && typeof evt.snapshot === 'object' && evt.snapshot.filename) {
        handleJobStreamEvent(evt.snapshot);
      }
      return;
    }
    const fname = evt.filename || '';
    let entry = fname ? _uploadRowsByFile[fname] : null;
    if (!entry) {
      const unsettled = Object.entries(_uploadRowsByFile).filter(([, v]) => v && !v.settled);
      if (unsettled.length === 1) entry = unsettled[0][1];
    }

    const stage = evt.stage || 'processing';
    const detail = evt.error_message || evt.stage_detail || '';
    const pct = Number(evt.progress || 0);
    const stageLabel = stage.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    const evtType = evt.event || '';

    const isFailed = evtType === 'job_failed' || stage === 'failed';
    const isQuarantined = evtType === 'job_quarantined' || stage === 'quarantined_qc';
    const isCompleted = evtType === 'job_completed' || stage === 'ready_for_review';

    if (entry && entry.row) {
      const displayName = fname || entry.filename || 'Statement';
      if (isFailed) {
        entry.settled = true;
        renderUploadProgressRow(entry.row, displayName, 100, 'Failed', detail, 'badge-red', 'Error');
      } else if (isQuarantined) {
        entry.settled = true;
        renderUploadProgressRow(entry.row, displayName, 100, 'Held by Quality Check', detail, 'badge-amber', 'Quarantined');
      } else if (isCompleted) {
        entry.settled = true;
        const isPendingFmt = evt.format_status === 'new_pending_verification';
        renderUploadProgressRow(
          entry.row,
          displayName,
          100,
          isPendingFmt ? 'Ready (New Format Pending Confirmation)' : 'Ready for Review',
          detail,
          isPendingFmt ? 'badge-amber' : 'badge-blue',
          isPendingFmt ? 'Verify Format' : 'Verified'
        );
      } else {
        renderUploadProgressRow(entry.row, displayName, pct, stageLabel, detail, 'badge-blue', `${pct}%`);
      }
    }

    if (isCompleted || isQuarantined || isFailed) {
      if (_jobStreamRefreshTimer) clearTimeout(_jobStreamRefreshTimer);
      _jobStreamRefreshTimer = setTimeout(() => {
        _jobStreamRefreshTimer = null;
        if (typeof refreshCurrentJob === 'function') {
          refreshCurrentJob().catch(() => {});
        }
      }, 500);
    }
  }
