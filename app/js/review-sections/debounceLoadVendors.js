window.debounceLoadVendors = function() {
    clearTimeout(uxVendorTimer);
    uxVendorTimer = setTimeout(() => loadVendorsDirectory(), 250);
  };
