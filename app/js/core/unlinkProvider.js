async function unlinkProvider(identityId) {
    const { data, error: idErr } = await authClient.getUserIdentities();
    if (idErr) { toast(idErr.message); return; }
    const allIds = (data && data.identities) || [];
    if (allIds.length <= 1) {
      toast('You must keep at least one login method on your account.');
      return;
    }
    if (!confirm('Unlink this login method from your account?')) return;
    const target = allIds.find(i => i.identity_id === identityId);
    if (!target) return;
    const { error } = await authClient.unlinkIdentity(target);
    if (error) toast(error.message);
    else { toast('Login method unlinked.'); await loadIdentities(); }
  }
