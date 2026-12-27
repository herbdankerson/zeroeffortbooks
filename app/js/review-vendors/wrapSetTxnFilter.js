const _origSetTxnFilter = (typeof setTxnFilter === 'function') ? setTxnFilter : null;
if (_origSetTxnFilter) {
    setTxnFilter = function(flag) {
      _origSetTxnFilter(flag);
      if (reviewViewMode === 'grouped') loadVendorGroups();
    };
  }
