async function confirmDeleteAccount() {
    const val = document.getElementById('del-confirm-input').value.trim();
    if (val.toUpperCase() !== 'DELETE') { toast('Type DELETE to confirm.'); return; }
    try {
      const res = await apiFetch('/api/me', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ confirm: 'DELETE' })
      });
      if (!res.ok) throw new Error('Could not delete account');
      closeDeleteModal();
      clearAllClientAuthStorage();
      await signOut();
      clearAllClientAuthStorage();
      toast('Account permanently deleted.');
      showAuthAlert('Your account, data, and encrypted PDFs have been permanently deleted. Note: clicking Continue with Google later will create a brand-new empty account (you can also revoke app access at myaccount.google.com/permissions).', 'ok');
    } catch (err) { toast(err.message); }
  }
