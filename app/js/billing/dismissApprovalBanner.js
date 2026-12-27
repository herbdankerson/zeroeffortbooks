function dismissApprovalBanner() {
  const el = document.getElementById('approval-confirm-banner');
  if (el) el.classList.add('hidden');
}
