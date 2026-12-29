async function selectJob(jobId) {
    if (currentJobId && currentJobId !== jobId && typeof closeJobEventStream === 'function') {
      closeJobEventStream();
    }
    currentJobId = jobId;
    await refreshCurrentJob();
  }
