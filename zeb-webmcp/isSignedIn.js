function isSignedIn() {
    return safeRead(function () {
      return Boolean(typeof activeSession !== 'undefined' && activeSession && activeSession.access_token);
    }, false);
  }
