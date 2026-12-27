async function linkGoogleAccount() {
    if (demoMode) { toast('Sign in to link accounts.'); return; }
    const redirect = window.location.origin + window.location.pathname;
    const { data, error } = await authClient.linkIdentity({ provider: 'google', options: { redirectTo: redirect } });
    if (error) toast(error.message);
    else if (data && data.url) window.location.href = data.url;
  }
