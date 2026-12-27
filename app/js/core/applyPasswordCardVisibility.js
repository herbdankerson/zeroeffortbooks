function applyPasswordCardVisibility(identityHasEmail) {
    const pwCard = document.getElementById('password-card');
    const googleNote = document.getElementById('google-managed-note');
    if (!pwCard || !googleNote) return;
    if (demoMode) {
      pwCard.classList.add('hidden');
      googleNote.classList.add('hidden');
      return;
    }
    const hasPw = (typeof window._zebHasPassword === 'boolean')
      ? window._zebHasPassword
      : Boolean(identityHasEmail);
    pwCard.classList.toggle('hidden', !hasPw);
    googleNote.classList.toggle('hidden', hasPw);
  }
