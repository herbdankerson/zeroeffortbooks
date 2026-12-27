function resolveJobId(args) {
    var requested = (args && typeof args.job_id === 'string' && args.job_id.trim()) ? args.job_id.trim() : null;
    if (requested) return requested;
    var cur = getCurrentJobId();
    if (cur) return cur;
    var jobs = getJobsArray();
    return (jobs.length > 0 && jobs[0] && jobs[0].id) ? String(jobs[0].id) : null;
  }
