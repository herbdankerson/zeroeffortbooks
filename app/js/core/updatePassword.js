async function updatePassword(e) {
    e.preventDefault();
    if (demoMode) { toast('Demo mode.'); return; }
    const errEl = document.getElementById('pw-error');
    const btn = document.getElementById('pw-submit-btn');
    const curPw = document.getElementById('p-curpass').value;
    const newPw = document.getElementById('p-newpass').value;
    const clearErr = () => { if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); } };
    const showErr = (msg) => { if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); } };
    clearErr();

    if (!curPw) { showErr('Please enter your current password.'); return; }
    if (!newPw || newPw.length < 6) { showErr('New password must be at least 6 characters.'); return; }
    if (!clientProfile || !clientProfile.email) { showErr('Could not determine account email.'); return; }

    if (btn) { btn.disabled = true; btn.textContent = 'Verifying...'; }
    try {
      const { error: verifyErr } = await authClient.signInWithPassword({
        email: clientProfile.email,
        password: curPw
      });
      if (verifyErr) {
        showErr('Current password is incorrect.');
        return;
      }
      if (btn) btn.textContent = 'Updating...';
      const { error } = await authClient.updateUser({ password: newPw });
      if (error) {
        showErr(error.message || 'Could not update password.');
        return;
      }
      document.getElementById('p-curpass').value = '';
      document.getElementById('p-newpass').value = '';
      clearErr();
      toast('Password updated.');
    } catch (err) {
      showErr((err && err.message) || 'Could not verify current password.');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Update Password'; }
    }
  }
