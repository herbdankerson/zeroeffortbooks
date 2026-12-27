function switchAuthMode(mode, opts = {}) {
    authMode = mode;
    if (!opts.keepAlert) clearAuthAlert();
    setResendVisible(false);

    const tabs = document.getElementById('auth-tabs');
    const heading = document.getElementById('auth-mode-heading');
    const inbox = document.getElementById('check-inbox-panel');
    const form = document.getElementById('auth-form');
    const oauth = document.getElementById('oauth-section');
    const extra = document.getElementById('signup-extra');
    const legal = document.getElementById('legal-check-wrap');
    const emailWrap = document.getElementById('email-field-wrap');
    const emailInput = document.getElementById('a-email');
    const passWrap = document.getElementById('pass-field-wrap');
    const passInput = document.getElementById('a-pass');
    const passLabel = document.getElementById('a-pass-label');
    const forgotLink = document.getElementById('forgot-link');
    const confirmWrap = document.getElementById('pass-confirm-wrap');
    const confirmInput = document.getElementById('a-pass-confirm');
    const submitBtn = document.getElementById('auth-submit-btn');
    const backBtn = document.getElementById('auth-back-signin');

    if (mode === 'check_inbox') {
      clearAuthAlert();
      tabs.classList.add('hidden');
      heading.classList.add('hidden');
      form.classList.add('hidden');
      oauth.classList.add('hidden');
      inbox.classList.remove('hidden');
      document.getElementById('pending-email-label').textContent = pendingConfirmEmail || emailInput.value.trim();
      return;
    }

    inbox.classList.add('hidden');
    form.classList.remove('hidden');

    const isTab = (mode === 'signin' || mode === 'signup');
    tabs.classList.toggle('hidden', !isTab);
    heading.classList.toggle('hidden', isTab);
    oauth.classList.toggle('hidden', !isTab);
    backBtn.classList.toggle('hidden', isTab);

    document.getElementById('tab-signin').classList.toggle('active', mode === 'signin');
    document.getElementById('tab-signup').classList.toggle('active', mode === 'signup');
    extra.classList.toggle('hidden', mode !== 'signup');
    legal.classList.toggle('hidden', mode !== 'signup');

    emailWrap.classList.toggle('hidden', mode === 'recovery');
    emailInput.required = (mode !== 'recovery');

    passWrap.classList.toggle('hidden', mode === 'forgot');
    passInput.required = (mode !== 'forgot');
    passInput.autocomplete = (mode === 'signin') ? 'current-password' : 'new-password';
    passLabel.textContent = (mode === 'recovery') ? 'New Password' : 'Password';
    forgotLink.classList.toggle('hidden', mode !== 'signin');

    confirmWrap.classList.toggle('hidden', mode !== 'recovery');
    confirmInput.required = (mode === 'recovery');

    if (mode === 'signin') {
      submitBtn.textContent = 'Sign In to Portal';
      if (!opts.preserveEmail) emailInput.value = emailInput.value;
    } else if (mode === 'signup') {
      submitBtn.textContent = 'Create Account';
    } else if (mode === 'forgot') {
      document.getElementById('auth-heading-title').textContent = 'Reset your password';
      document.getElementById('auth-heading-sub').textContent = 'Enter your email and we will send you a password reset link.';
      submitBtn.textContent = 'Send Reset Link';
    } else if (mode === 'recovery') {
      document.getElementById('auth-heading-title').textContent = 'Choose a new password';
      document.getElementById('auth-heading-sub').textContent = 'Set a new password to finish signing in to your portal.';
      submitBtn.textContent = 'Update Password & Open Portal';
    }
  }
