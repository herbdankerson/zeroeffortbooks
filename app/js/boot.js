  (async function init() {
    captureRouteTargetFromUrl();
    const qp = new URLSearchParams(window.location.search);
    const reqMode = qp.get('mode');
    const wantsDemo = qp.get('demo') === '1';

    const { data } = await authClient.getSession();
    const cb = authClient.popCallbackEvent();

    if (cb && cb.kind === 'error') {
      switchAuthMode('signin');
      showAuthAlert(cb.message || 'That link is invalid or has expired. Please try again.');
      return;
    }
    if (cb && cb.kind === 'session' && cb.type === 'recovery' && data && data.session) {
      activeSession = data.session;
      switchAuthMode('recovery');
      showAuthAlert('Email verified! Choose a new password below to enter your portal.', 'ok');
      return;
    }
    if (data && data.session) {
      activeSession = data.session;
      await bootPortal();
      if (cb && cb.type === 'signup') toast('Email confirmed — welcome to ZeroEffortBooks!');
      return;
    }
    if (wantsDemo) {
      enterDemoMode();
      return;
    }
    if (reqMode === 'signup' || reqMode === 'forgot' || reqMode === 'signin') {
      switchAuthMode(reqMode);
    }
  })();
