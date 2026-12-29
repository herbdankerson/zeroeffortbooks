async function signOut() {
    if (typeof closeJobEventStream === 'function') closeJobEventStream();
    await authClient.signOut();
    activeSession = null; demoMode = false; clientProfile = null;
    document.getElementById('app-view').classList.add('hidden');
    document.getElementById('auth-view').classList.remove('hidden');
  }
