function setResendVisible(show, email = '') {
    if (email) pendingConfirmEmail = email;
    document.getElementById('auth-resend-wrap').classList.toggle('hidden', !show);
  }
