async function bootPortal() {
    if (demoMode) {
      document.getElementById('auth-view').classList.add('hidden');
      document.getElementById('app-view').classList.remove('hidden');
      document.getElementById('demo-banner').classList.remove('hidden');
      loadDemoWorkspace();
      const targetTab = consumeTargetTab();
      if (targetTab) switchTab(targetTab);
      return;
    }

    try {
      const res = await apiFetch('/api/me');
      if (!res.ok) throw new Error('Failed to load workspace');
      const data = await res.json();
      clientProfile = data.client;
      window._zebHasPassword = (typeof data.has_password === 'boolean') ? data.has_password : null;
      applyPasswordCardVisibility();
      clientEntitlement = data.entitlement || { plan_tier: clientProfile.plan_tier || 'free', subscription_status: clientProfile.subscription_status || 'none', active: false, coverage_start: clientProfile.coverage_start, coverage_end: clientProfile.coverage_end, monthly_statement_limit: clientProfile.monthly_statement_limit || 0, statements_used: clientProfile.statements_used || 0 };
      jobsList = data.jobs || [];
      connectedSources = data.connected_sources || [];

      // Airtight gate: require accepted Terms & Privacy on ALL sign-ins (including Google OAuth)
      const legal = (clientProfile && clientProfile.legal_acceptance) || {};
      if (!legal.terms_version) {
        document.getElementById('app-view').classList.add('hidden');
        document.getElementById('auth-view').classList.remove('hidden');
        document.getElementById('gate-legal-check').checked = false;
        const errEl = document.getElementById('gate-legal-err');
        errEl.classList.add('hidden');
        errEl.textContent = '';
        document.getElementById('legal-gate-modal').classList.add('open');
        return;
      }

      document.getElementById('legal-gate-modal').classList.remove('open');
      document.getElementById('auth-view').classList.add('hidden');
      document.getElementById('app-view').classList.remove('hidden');
      document.getElementById('demo-banner').classList.add('hidden');

      document.getElementById('sidebar-name').textContent = clientProfile.business_name || clientProfile.full_name || 'Client';
      document.getElementById('sidebar-email').textContent = clientProfile.email || '';

      // Restore Postgres-backed user preferences
      const prefs = clientProfile.preferences || {};
      onlyReview = (prefs.txn_filter_mode || 'review') === 'review';
      renderPlanStatus();
      populateAccountTab();
      renderJobSelector();

      if (jobsList.length > 0) {
        const prefJob = jobsList.find(j => Number(j.tax_year) === Number(prefs.default_tax_year));
        currentJobId = prefJob ? prefJob.id : jobsList[0].id;
        const _js = document.getElementById('job-select'); if (_js) _js.value = currentJobId;
        await refreshCurrentJob();
      }
      const targetTab = consumeTargetTab();
      const initialTab = targetTab || ((prefs.default_tab && VALID_PORTAL_TABS.includes(prefs.default_tab)) ? prefs.default_tab : null);
      if (initialTab) {
        switchTab(initialTab);
      }
      await loadIdentities();
      if (typeof loadPendingApprovals === 'function') loadPendingApprovals();
      if (typeof probeOwnerGlobalRules === 'function') probeOwnerGlobalRules();
      if (typeof refreshPortalChatThreads === 'function') refreshPortalChatThreads();
      if (!targetTab) {
        maybeAutoStartTour();
      }
    } catch (err) {
      toast(err.message || 'Could not reach backend API');
    }
  }
