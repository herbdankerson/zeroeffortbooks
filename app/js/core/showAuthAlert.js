function showAuthAlert(msg, type = 'err') {
    const el = document.getElementById('auth-alert');
    el.className = `alert alert-${type}`;
    el.textContent = msg;
    el.classList.remove('hidden');
  }
