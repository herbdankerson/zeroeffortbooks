const _origRefreshCurrentJob = (typeof refreshCurrentJob === 'function') ? refreshCurrentJob : null;
if (_origRefreshCurrentJob) {
    refreshCurrentJob = async function() {
      const out = await _origRefreshCurrentJob();
      try { await loadVendorGroups(); } catch (_) {}
      return out;
    };
  }
