async function resendConfirmationEmail() {
    const email = (pendingConfirmEmail || document.getElementById('a-email').value || '').trim().toLowerCase();
    if (!email) { showAuthAlert('Enter your email address first so we can resend the link.'); return; }
    const btns = [document.getElementById('resend-confirm-btn'), document.getElementById('inbox-resend-btn')].filter(Boolean);
    btns.forEach(b => { b.disabled = true; b.textContent = 'Sending...'; });
    try {
      const redirectTo = window.location.origin + window.location.pathname;
      const { error } = await authClient.resendSignup(email, redirectTo);
      if (error) throw error;
      showAuthAlert(`Confirmation email resent to ${email}. Check your inbox (and spam folder).`, 'ok');
      toast('Confirmation email sent');
      let secs = 30;
      clearInterval(resendCooldownTimer);
      resendCooldownTimer = setInterval(() => {
        secs -= 1;
        if (secs <= 0) {
          clearInterval(resendCooldownTimer);
          btns.forEach(b => { b.disabled = false; b.textContent = 'Resend confirmation email'; });
        } else {
          btns.forEach(b => { b.disabled = true; b.textContent = `Resend in ${secs}s`; });
        }
      }, 1000);
    } catch (err) {
      btns.forEach(b => { b.disabled = false; b.textContent = 'Resend confirmation email'; });
      showAuthAlert(err.message || 'Could not resend confirmation email.');
    }
  }
