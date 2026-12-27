function openDeleteModal() {
    if (demoMode) { toast('Demo mode.'); return; }
    document.getElementById('del-confirm-input').value = '';
    document.getElementById('delete-modal').classList.add('open');
  }
