window.confirmDeleteMyRule = async function (id) {
    mrState.deletingId = id;
    window.renderMyRulesAudit();
    var stEl = document.getElementById('mr-status-banner');
    var errEl = document.getElementById('mr-error-banner');
    if (errEl) errEl.classList.add('hidden');
    try {
      var res = await apiFetch('/api/rules/my/' + encodeURIComponent(id), { method: 'DELETE' });
      if (!res || !res.ok) throw new Error('Delete failed (' + (res ? res.status : '') + ')');
      var removed = mrState.rules.find(function (r) { return String(r.id) === String(id); });
      mrState.rules = mrState.rules.filter(function (r) { return String(r.id) !== String(id); });
      mrState.confirmingId = null;
      if (stEl) {
        stEl.textContent = 'Deleted rule' + (removed ? ' for "' + removed.vendor_norm + '"' : '') + '.';
        stEl.classList.remove('hidden');
      }
    } catch (e) {
      if (errEl) { errEl.textContent = e.message || 'Could not delete rule.'; errEl.classList.remove('hidden'); }
    } finally {
      mrState.deletingId = null;
      window.renderMyRulesAudit();
    }
  };
