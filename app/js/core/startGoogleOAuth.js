async function startGoogleOAuth() {
    const gBtn = document.getElementById('google-oauth-btn');
    if (gBtn) { gBtn.disabled = true; gBtn.style.opacity = '0.7'; }
    const redirect = window.location.origin + window.location.pathname;
    const { data, error } = await authClient.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect } });
    if (error) {
      if (gBtn) { gBtn.disabled = false; gBtn.style.opacity = '1'; }
      showAuthAlert(error.message);
    } else if (data && data.url) {
      window.location.href = data.url;
    }
  }
