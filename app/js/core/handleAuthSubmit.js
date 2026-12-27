async function handleAuthSubmit(e) {
    e.preventDefault();
    clearAuthAlert();
    setResendVisible(false);
    const btn = document.getElementById('auth-submit-btn');
    const origText = btn.textContent;
    const email = document.getElementById('a-email').value.trim().toLowerCase();
    const password = document.getElementById('a-pass').value;
    const redirectTo = window.location.origin + window.location.pathname;

    if (authMode === 'signup' && !document.getElementById('a-legal').checked) {
      showAuthAlert('Please accept the Terms of Service & Privacy Policy to create an account.');
      return;
    }
    if (authMode === 'recovery') {
      const confirmPw = document.getElementById('a-pass-confirm').value;
      if (password !== confirmPw) {
        showAuthAlert('Passwords do not match.');
        return;
      }
    }

    btn.disabled = true;
    const labels = {
      signin: 'Signing in...',
      signup: 'Creating account...',
      forgot: 'Sending reset link...',
      recovery: 'Updating password...'
    };
    btn.textContent = labels[authMode] || 'Working...';

    try {
      if (authMode === 'forgot') {
        const { error } = await authClient.resetPasswordForEmail(email, redirectTo);
        if (error) throw error;
        showAuthAlert(`If an account exists for ${email}, we sent a password reset link. Check your inbox.`, 'ok');
        return;
      }
      if (authMode === 'recovery') {
        const { error } = await authClient.updateUser({ password });
        if (error) throw error;
        const { data } = await authClient.getSession();
        activeSession = data && data.session;
        demoMode = false;
        toast('Password updated! Welcome back.');
        await bootPortal();
        return;
      }
      if (authMode === 'signup') {
        const full_name = document.getElementById('a-name').value.trim() || email.split('@')[0];
        const business_name = document.getElementById('a-biz').value.trim() || null;
        const { data, error } = await authClient.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              full_name,
              business_name,
              terms_version: LEGAL_VERSION,
              privacy_version: LEGAL_VERSION,
              legal_accepted_at: new Date().toISOString()
            }
          }
        });
        if (error) throw error;
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          document.getElementById('a-pass').value = '';
          switchAuthMode('signin', { preserveEmail: true, keepAlert: true });
          showAuthAlert('An account with this email already exists (for example, via Google sign-in). Try signing in, clicking Continue with Google, or using Forgot password?', 'ok');
          return;
        }
        if (!data.session) {
          pendingConfirmEmail = email;
          document.getElementById('a-pass').value = '';
          switchAuthMode('check_inbox');
          return;
        }
        activeSession = data.session;
      } else {
        const { data, error } = await authClient.signInWithPassword({ email, password });
        if (error) throw error;
        activeSession = data.session;
      }
      demoMode = false;
      await bootPortal();
    } catch (err) {
      const msg = err.message || 'Authentication failed';
      showAuthAlert(msg);
      if (/not confirmed/i.test(msg) && email) {
        setResendVisible(true, email);
      }
    } finally {
      btn.disabled = false;
      if (authMode !== 'check_inbox') btn.textContent = origText;
    }
  }
