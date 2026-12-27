async function declineLegalGate() {
    document.getElementById('legal-gate-modal').classList.remove('open');
    await signOut();
    showAuthAlert('You must accept the Terms of Service and Privacy Policy to use the portal.', 'ok');
  }
