function closeJobEventStream() {
    if (_jobEventSource) {
      try { _jobEventSource.close(); } catch (_) {}
      _jobEventSource = null;
    }
    _jobStreamId = null;
    _jobStreamErrors = 0;
    if (_jobStreamRefreshTimer) {
      clearTimeout(_jobStreamRefreshTimer);
      _jobStreamRefreshTimer = null;
    }
    if (_jobFallbackTimer) {
      clearInterval(_jobFallbackTimer);
      _jobFallbackTimer = null;
    }
  }
