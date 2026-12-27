function renderFormatBanner() {
    const banner = document.getElementById('new-format-banner');
    if (!banner) return;
    if (demoMode || !currentJobData || !currentJobData.job) { banner.classList.add('hidden'); return; }
    const job = currentJobData.job;
    if (job.format_id && job.format_status === 'new_pending_verification') {
      banner.classList.remove('hidden');
      const det = document.getElementById('new-format-banner-detail');
      if (det) det.textContent = job.stage_detail || 'Compare the cropped lines below against your PDF, then confirm to save this layout for zero-AI future runs.';
    } else {
      banner.classList.add('hidden');
    }
  }
