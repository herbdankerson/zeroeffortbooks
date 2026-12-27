function onReviewFilterChange() {
  window._vendorGroupPage = 1;
  if (typeof renderVendorGroups === 'function') renderVendorGroups();
}
