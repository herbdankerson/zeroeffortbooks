function openForgotMode(e) {
    if (e) e.preventDefault();
    switchAuthMode('forgot', { preserveEmail: true });
  }
