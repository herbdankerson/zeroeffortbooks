async function openJobEventStream(jobId) {
    if (!jobId || demoMode || typeof EventSource === 'undefined') return null;
    if (_jobEventSource && _jobStreamId === jobId && _jobEventSource.readyState !== EventSource.CLOSED) {
      return _jobEventSource;
    }
    closeJobEventStream();
    const { data } = await authClient.getSession();
    const token = data && data.session && data.session.access_token;
    if (!token) return null;
    const url = `${API_BASE}/api/jobs/${encodeURIComponent(jobId)}/stream?token=${encodeURIComponent(token)}`;
    const es = new EventSource(url);
    _jobEventSource = es;
    _jobStreamId = jobId;
    _jobStreamErrors = 0;

    es.onopen = () => {
      _jobStreamErrors = 0;
      if (_jobFallbackTimer) {
        clearInterval(_jobFallbackTimer);
        _jobFallbackTimer = null;
      }
    };
    es.onmessage = (e) => {
      try {
        handleJobStreamEvent(JSON.parse(e.data));
      } catch (_) {}
    };
    es.onerror = () => {
      _jobStreamErrors += 1;
      if (_jobStreamErrors >= 3 && !_jobFallbackTimer) {
        _jobFallbackTimer = setInterval(() => {
          const hasActive = Object.values(_uploadRowsByFile).some(x => x && !x.settled);
          if (!hasActive) {
            clearInterval(_jobFallbackTimer);
            _jobFallbackTimer = null;
            return;
          }
          if (typeof refreshCurrentJob === 'function') {
            refreshCurrentJob().catch(() => {});
          }
        }, 10000);
      }
    };
    return es;
  }
