  const AUTH_BASE = 'https://auth.zeroeffortbooks.com';
  const API_BASE = 'https://api.zeroeffortbooks.com';
  let LEGAL_VERSION = (window.ZEB_CONFIG && window.ZEB_CONFIG.terms && window.ZEB_CONFIG.terms.effective_date) || '2026-12-26';
  window.addEventListener('zeb:config-ready', function (ev) {
    const dt = ev && ev.detail && ev.detail.terms && ev.detail.terms.effective_date;
    if (dt) LEGAL_VERSION = String(dt);
  });

  const AUTH_STORAGE_KEY = 'zeb_gotrue_v1';

  const authClient = (() => {
    function loadStored() {
      try {
        const raw = localStorage.getItem(AUTH_STORAGE_KEY);
        return raw ? JSON.parse(raw) : null;
      } catch { return null; }
    }
    function saveStored(session) {
      if (session) localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
      else localStorage.removeItem(AUTH_STORAGE_KEY);
    }
    let lastCallbackEvent = null;
    function consumeCallbackParams() {
      const h = (window.location.hash || '').replace(/^#/, '');
      const q = (window.location.search || '').replace(/^\?/, '');
      const hp = new URLSearchParams(h);
      const qp = new URLSearchParams(q);
      const errDesc = hp.get('error_description') || qp.get('error_description') || hp.get('error') || qp.get('error');
      const cbType = hp.get('type') || qp.get('type') || null;
      if (errDesc) {
        lastCallbackEvent = { kind: 'error', type: cbType, message: errDesc.replace(/\+/g, ' ') };
        try { window.history.replaceState(null, '', window.location.pathname); } catch {}
        return null;
      }
      const access_token = hp.get('access_token');
      if (!access_token) return null;
      const expires_in = Number(hp.get('expires_in') || 86400);
      const session = {
        access_token,
        refresh_token: hp.get('refresh_token') || '',
        token_type: hp.get('token_type') || 'bearer',
        expires_in,
        expires_at: Math.floor(Date.now() / 1000) + expires_in,
      };
      saveStored(session);
      lastCallbackEvent = { kind: 'session', type: cbType };
      try { window.history.replaceState(null, '', window.location.pathname); } catch {}
      return session;
    }
    function popCallbackEvent() {
      const ev = lastCallbackEvent;
      lastCallbackEvent = null;
      return ev;
    }
    function parseErr(data, fallback) {
      if (!data) return fallback;
      return data.error_description || data.msg || data.message || data.error || fallback;
    }
    function normalizeSession(d) {
      if (!d || !d.access_token) return null;
      const expires_in = Number(d.expires_in || 86400);
      const expires_at = Number(d.expires_at || (Math.floor(Date.now() / 1000) + expires_in));
      const s = {
        access_token: d.access_token,
        refresh_token: d.refresh_token || '',
        token_type: d.token_type || 'bearer',
        expires_in,
        expires_at,
        user: d.user || null,
      };
      saveStored(s);
      return s;
    }
    async function postJson(path, body) {
      const res = await fetch(`${AUTH_BASE}${path}`, {
        method: 'POST',
        credentials: 'omit',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) return { data: null, error: new Error(parseErr(data, `Auth error (${res.status})`)) };
      return { data, error: null };
    }
    return {
      async getSession() {
        let session = consumeCallbackParams() || loadStored();
        if (!session || !session.access_token) return { data: { session: null }, error: null };
        const now = Math.floor(Date.now() / 1000);
        if (session.expires_at && session.expires_at < now + 60 && session.refresh_token) {
          const { data, error } = await postJson('/token?grant_type=refresh_token', { refresh_token: session.refresh_token });
          if (!error && data && data.access_token) {
            session = normalizeSession(data);
          } else if (session.expires_at < now) {
            saveStored(null);
            return { data: { session: null }, error: null };
          }
        }
        return { data: { session }, error: null };
      },
      popCallbackEvent,
      async signUp({ email, password, options }) {
        const meta = (options && options.data) || {};
        const redirectTo = (options && options.emailRedirectTo) || (window.location.origin + window.location.pathname);
        const { data, error } = await postJson(`/signup?redirect_to=${encodeURIComponent(redirectTo)}`, { email, password, data: meta });
        if (error) return { data: { session: null, user: null }, error };
        const session = normalizeSession(data);
        return { data: { session, user: (data && data.user) || (session && session.user) || (data && data.id ? data : null) }, error: null };
      },
      async resetPasswordForEmail(email, redirectTo) {
        const r = redirectTo || (window.location.origin + window.location.pathname);
        const { error } = await postJson(`/recover?redirect_to=${encodeURIComponent(r)}`, { email });
        return { error };
      },
      async resendSignup(email, redirectTo) {
        const r = redirectTo || (window.location.origin + window.location.pathname);
        const { error } = await postJson(`/resend?redirect_to=${encodeURIComponent(r)}`, { type: 'signup', email });
        return { error };
      },
      async signInWithPassword({ email, password }) {
        const { data, error } = await postJson('/token?grant_type=password', { email, password });
        if (error) return { data: { session: null, user: null }, error };
        const session = normalizeSession(data);
        return { data: { session, user: (data && data.user) || (session && session.user) || null }, error: null };
      },
      async signInWithOAuth({ provider, options }) {
        const redirectTo = (options && options.redirectTo) || (window.location.origin + window.location.pathname);
        const qp = new URLSearchParams({ provider, redirect_to: redirectTo });
        if (provider === 'google') qp.set('prompt', 'select_account');
        if (options && options.queryParams) {
          Object.entries(options.queryParams).forEach(([k, v]) => qp.set(k, String(v)));
        }
        return {
          data: { url: `${AUTH_BASE}/authorize?${qp.toString()}` },
          error: null
        };
      },
      async getUserIdentities() {
        const { data: sd } = await this.getSession();
        if (!sd.session) return { data: { identities: [] }, error: new Error('Not signed in') };
        const res = await fetch(`${AUTH_BASE}/user`, {
          method: 'GET',
          credentials: 'omit',
          headers: { 'Authorization': `Bearer ${sd.session.access_token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) return { data: { identities: [] }, error: new Error(parseErr(data, 'Could not load identities')) };
        return { data: { identities: data.identities || [] }, error: null };
      },
      async linkIdentity({ provider, options }) {
        const { data: sd } = await this.getSession();
        if (!sd.session) return { data: null, error: new Error('Please sign in first to link another login method.') };
        const redirectTo = (options && options.redirectTo) || (window.location.origin + window.location.pathname);
        const lqp = new URLSearchParams({ provider, skip_http_redirect: 'true', redirect_to: redirectTo });
        if (provider === 'google') lqp.set('prompt', 'select_account');
        const res = await fetch(`${AUTH_BASE}/user/identities/authorize?${lqp.toString()}`, {
          method: 'GET',
          credentials: 'omit',
          headers: { 'Authorization': `Bearer ${sd.session.access_token}` },
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.url) {
          return { data: null, error: new Error(parseErr(data, `Could not start ${provider} linking (${res.status})`)) };
        }
        return { data: { url: data.url }, error: null };
      },
      async unlinkIdentity(target) {
        const { data: sd } = await this.getSession();
        if (!sd.session) return { error: new Error('Not signed in') };
        const id = target && (target.identity_id || target.id);
        const res = await fetch(`${AUTH_BASE}/user/identities/${encodeURIComponent(id)}`, {
          method: 'DELETE',
          credentials: 'omit',
          headers: { 'Authorization': `Bearer ${sd.session.access_token}` },
        });
        if (!res.ok) return { error: new Error('Could not unlink identity') };
        return { error: null };
      },
      async updateUser({ password }) {
        const { data: sd } = await this.getSession();
        if (!sd.session) return { error: new Error('Not signed in') };
        const res = await fetch(`${AUTH_BASE}/user`, {
          method: 'PUT',
          credentials: 'omit',
          headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${sd.session.access_token}` },
          body: JSON.stringify({ password }),
        });
        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          return { error: new Error(parseErr(data, 'Could not update password')) };
        }
        return { error: null };
      },
      async signOut() {
        const s = loadStored();
        saveStored(null);
        if (s && s.access_token) {
          fetch(`${AUTH_BASE}/logout`, {
            method: 'POST',
            credentials: 'omit',
            headers: { 'Authorization': `Bearer ${s.access_token}` },
          }).catch(() => {});
        }
        return { error: null };
      }
    };
  })();

  let authMode = 'signin';
  let demoMode = false;
  let activeSession = null;
  let clientProfile = null;
  let clientEntitlement = { plan_tier: 'free', subscription_status: 'none', active: false, coverage_start: null, coverage_end: null, monthly_statement_limit: 0, statements_used: 0 };
  const cropBlobCache = {};
  let jobsList = [];
  let connectedSources = [];
  let currentJobId = null;
  let currentJobData = null;
  let currentTxns = [];
  let onlyReview = true;

  const DEFAULT_CATEGORIES = [
    'Gross Receipts & Sales',
    'Returns & Allowances',
    'Cost of Goods Sold',
    'Other Income',
    'Advertising',
    'Car & Truck Expenses',
    'Commissions & Fees',
    'Contract Labor (1099-NEC)',
    'Depletion',
    'Depreciation & Section 179',
    'Employee Benefit Programs',
    'Insurance',
    'Interest - Mortgage',
    'Interest - Other',
    'Interest',
    'Legal & Professional',
    'Office Expenses',
    'Pension & Profit-Sharing',
    'Rent/Lease - Vehicles & Equipment',
    'Rent/Lease - Other Property',
    'Rent or Lease',
    'Repairs & Maintenance',
    'Supplies & Materials',
    'Taxes & Licenses',
    'Travel',
    'Meals (50%)',
    'Utilities',
    'Wages',
    'Other Expenses',
    'Business Use of Home',
    'Software & Subscriptions',
    'Bank & Merchant Fees',
    'Owner Draw / Personal',
    'Inter-Account Transfer',
    'Uncategorized'
  ];

  function toast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('show'), 3600);
  }
  function showAuthAlert(msg, type = 'err') {
    const el = document.getElementById('auth-alert');
    el.className = `alert alert-${type}`;
    el.textContent = msg;
    el.classList.remove('hidden');
  }
  function clearAuthAlert() { document.getElementById('auth-alert').classList.add('hidden'); }
  function fmtMoney(cents) {
    const n = (Number(cents || 0) / 100);
    return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function escHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c]));
  }

  let pendingConfirmEmail = '';
  let resendCooldownTimer = null;

  function setResendVisible(show, email = '') {
    if (email) pendingConfirmEmail = email;
    document.getElementById('auth-resend-wrap').classList.toggle('hidden', !show);
  }

  function switchAuthMode(mode, opts = {}) {
    authMode = mode;
    if (!opts.keepAlert) clearAuthAlert();
    setResendVisible(false);

    const tabs = document.getElementById('auth-tabs');
    const heading = document.getElementById('auth-mode-heading');
    const inbox = document.getElementById('check-inbox-panel');
    const form = document.getElementById('auth-form');
    const oauth = document.getElementById('oauth-section');
    const extra = document.getElementById('signup-extra');
    const legal = document.getElementById('legal-check-wrap');
    const emailWrap = document.getElementById('email-field-wrap');
    const emailInput = document.getElementById('a-email');
    const passWrap = document.getElementById('pass-field-wrap');
    const passInput = document.getElementById('a-pass');
    const passLabel = document.getElementById('a-pass-label');
    const forgotLink = document.getElementById('forgot-link');
    const confirmWrap = document.getElementById('pass-confirm-wrap');
    const confirmInput = document.getElementById('a-pass-confirm');
    const submitBtn = document.getElementById('auth-submit-btn');
    const backBtn = document.getElementById('auth-back-signin');

    if (mode === 'check_inbox') {
      clearAuthAlert();
      tabs.classList.add('hidden');
      heading.classList.add('hidden');
      form.classList.add('hidden');
      oauth.classList.add('hidden');
      inbox.classList.remove('hidden');
      document.getElementById('pending-email-label').textContent = pendingConfirmEmail || emailInput.value.trim();
      return;
    }

    inbox.classList.add('hidden');
    form.classList.remove('hidden');

    const isTab = (mode === 'signin' || mode === 'signup');
    tabs.classList.toggle('hidden', !isTab);
    heading.classList.toggle('hidden', isTab);
    oauth.classList.toggle('hidden', !isTab);
    backBtn.classList.toggle('hidden', isTab);

    document.getElementById('tab-signin').classList.toggle('active', mode === 'signin');
    document.getElementById('tab-signup').classList.toggle('active', mode === 'signup');
    extra.classList.toggle('hidden', mode !== 'signup');
    legal.classList.toggle('hidden', mode !== 'signup');

    emailWrap.classList.toggle('hidden', mode === 'recovery');
    emailInput.required = (mode !== 'recovery');

    passWrap.classList.toggle('hidden', mode === 'forgot');
    passInput.required = (mode !== 'forgot');
    passInput.autocomplete = (mode === 'signin') ? 'current-password' : 'new-password';
    passLabel.textContent = (mode === 'recovery') ? 'New Password' : 'Password';
    forgotLink.classList.toggle('hidden', mode !== 'signin');

    confirmWrap.classList.toggle('hidden', mode !== 'recovery');
    confirmInput.required = (mode === 'recovery');

    if (mode === 'signin') {
      submitBtn.textContent = 'Sign In to Portal';
      if (!opts.preserveEmail) emailInput.value = emailInput.value;
    } else if (mode === 'signup') {
      submitBtn.textContent = 'Create Account';
    } else if (mode === 'forgot') {
      document.getElementById('auth-heading-title').textContent = 'Reset your password';
      document.getElementById('auth-heading-sub').textContent = 'Enter your email and we will send you a password reset link.';
      submitBtn.textContent = 'Send Reset Link';
    } else if (mode === 'recovery') {
      document.getElementById('auth-heading-title').textContent = 'Choose a new password';
      document.getElementById('auth-heading-sub').textContent = 'Set a new password to finish signing in to your portal.';
      submitBtn.textContent = 'Update Password & Open Portal';
    }
  }

  function openForgotMode(e) {
    if (e) e.preventDefault();
    switchAuthMode('forgot', { preserveEmail: true });
  }

  async function resendConfirmationEmail() {
    const email = (pendingConfirmEmail || document.getElementById('a-email').value || '').trim().toLowerCase();
    if (!email) { showAuthAlert('Enter your email address first so we can resend the link.'); return; }
    const btns = [document.getElementById('resend-confirm-btn'), document.getElementById('inbox-resend-btn')].filter(Boolean);
    btns.forEach(b => { b.disabled = true; b.textContent = 'Sending...'; });
    try {
      const redirectTo = window.location.origin + window.location.pathname;
      const { error } = await authClient.resendSignup(email, redirectTo);
      if (error) throw error;
      showAuthAlert(`Confirmation email resent to ${email}. Check your inbox (and spam folder).`, 'ok');
      toast('Confirmation email sent');
      let secs = 30;
      clearInterval(resendCooldownTimer);
      resendCooldownTimer = setInterval(() => {
        secs -= 1;
        if (secs <= 0) {
          clearInterval(resendCooldownTimer);
          btns.forEach(b => { b.disabled = false; b.textContent = 'Resend confirmation email'; });
        } else {
          btns.forEach(b => { b.disabled = true; b.textContent = `Resend in ${secs}s`; });
        }
      }, 1000);
    } catch (err) {
      btns.forEach(b => { b.disabled = false; b.textContent = 'Resend confirmation email'; });
      showAuthAlert(err.message || 'Could not resend confirmation email.');
    }
  }

  async function startGoogleOAuth() {
    const gBtn = document.getElementById('google-oauth-btn');
    if (gBtn) { gBtn.disabled = true; gBtn.style.opacity = '0.7'; }
    const redirect = window.location.origin + window.location.pathname;
    const { data, error } = await authClient.signInWithOAuth({ provider: 'google', options: { redirectTo: redirect } });
    if (error) {
      if (gBtn) { gBtn.disabled = false; gBtn.style.opacity = '1'; }
      showAuthAlert(error.message);
    } else if (data && data.url) {
      window.location.href = data.url;
    }
  }

  async function handleAuthSubmit(e) {
    e.preventDefault();
    clearAuthAlert();
    setResendVisible(false);
    const btn = document.getElementById('auth-submit-btn');
    const origText = btn.textContent;
    const email = document.getElementById('a-email').value.trim().toLowerCase();
    const password = document.getElementById('a-pass').value;
    const redirectTo = window.location.origin + window.location.pathname;

    if (authMode === 'signup' && !document.getElementById('a-legal').checked) {
      showAuthAlert('Please accept the Terms of Service & Privacy Policy to create an account.');
      return;
    }
    if (authMode === 'recovery') {
      const confirmPw = document.getElementById('a-pass-confirm').value;
      if (password !== confirmPw) {
        showAuthAlert('Passwords do not match.');
        return;
      }
    }

    btn.disabled = true;
    const labels = {
      signin: 'Signing in...',
      signup: 'Creating account...',
      forgot: 'Sending reset link...',
      recovery: 'Updating password...'
    };
    btn.textContent = labels[authMode] || 'Working...';

    try {
      if (authMode === 'forgot') {
        const { error } = await authClient.resetPasswordForEmail(email, redirectTo);
        if (error) throw error;
        showAuthAlert(`If an account exists for ${email}, we sent a password reset link. Check your inbox.`, 'ok');
        return;
      }
      if (authMode === 'recovery') {
        const { error } = await authClient.updateUser({ password });
        if (error) throw error;
        const { data } = await authClient.getSession();
        activeSession = data && data.session;
        demoMode = false;
        toast('Password updated! Welcome back.');
        await bootPortal();
        return;
      }
      if (authMode === 'signup') {
        const full_name = document.getElementById('a-name').value.trim() || email.split('@')[0];
        const business_name = document.getElementById('a-biz').value.trim() || null;
        const { data, error } = await authClient.signUp({
          email,
          password,
          options: {
            emailRedirectTo: redirectTo,
            data: {
              full_name,
              business_name,
              terms_version: LEGAL_VERSION,
              privacy_version: LEGAL_VERSION,
              legal_accepted_at: new Date().toISOString()
            }
          }
        });
        if (error) throw error;
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
          document.getElementById('a-pass').value = '';
          switchAuthMode('signin', { preserveEmail: true, keepAlert: true });
          showAuthAlert('An account with this email already exists (for example, via Google sign-in). Try signing in, clicking Continue with Google, or using Forgot password?', 'ok');
          return;
        }
        if (!data.session) {
          pendingConfirmEmail = email;
          document.getElementById('a-pass').value = '';
          switchAuthMode('check_inbox');
          return;
        }
        activeSession = data.session;
      } else {
        const { data, error } = await authClient.signInWithPassword({ email, password });
        if (error) throw error;
        activeSession = data.session;
      }
      demoMode = false;
      await bootPortal();
    } catch (err) {
      const msg = err.message || 'Authentication failed';
      showAuthAlert(msg);
      if (/not confirmed/i.test(msg) && email) {
        setResendVisible(true, email);
      }
    } finally {
      btn.disabled = false;
      if (authMode !== 'check_inbox') btn.textContent = origText;
    }
  }

  async function apiFetch(path, opts = {}) {
    const { data } = await authClient.getSession();
    activeSession = data.session;
    if (!activeSession || !activeSession.access_token) {
      signOut();
      throw new Error('Session expired. Please sign in again.');
    }
    const headers = Object.assign({}, opts.headers || {}, { Authorization: `Bearer ${activeSession.access_token}` });
    const res = await fetch(`${API_BASE}${path}`, Object.assign({}, opts, { headers }));
    if (res.status === 401) {
      signOut();
      throw new Error('Session expired. Please sign in again.');
    }
    return res;
  }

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

  function populateAccountTab() {
    if (!clientProfile) return;
    const prefs = clientProfile.preferences || {};
    document.getElementById('p-name').value = clientProfile.full_name || '';
    document.getElementById('p-biz').value = clientProfile.business_name || '';
    document.getElementById('p-notify').value = prefs.notification_channel || 'email';
    document.getElementById('p-tab').value = prefs.default_tab || 'overview';
    document.getElementById('p-export').value = prefs.default_export_format || 'xlsx';
    document.getElementById('p-autopurge').checked = prefs.auto_purge_on_approval !== false;

    const legal = clientProfile.legal_acceptance || {};
    const legalEl = document.getElementById('legal-status');
    if (legal.terms_version) {
      legalEl.innerHTML = `<span class="badge badge-teal">Accepted</span> Terms &amp; Privacy <strong>v${escHtml(legal.terms_version)}</strong> on ${escHtml(legal.accepted_at ? new Date(legal.accepted_at).toLocaleString() : 'signup')}.`;
    } else {
      legalEl.innerHTML = `No recorded version yet. <button type="button" class="btn btn-blue btn-sm" style="margin-left:8px;" onclick="acceptCurrentLegal()">Accept v${LEGAL_VERSION} Now</button>`;
    }

    const srcEl = document.getElementById('sources-list');
    if (!connectedSources.length) {
      srcEl.innerHTML = '<p style="color:var(--muted);font-size:14px;margin:0;">No external bank feeds or cloud folders connected yet.</p>';
    } else {
      srcEl.innerHTML = connectedSources.map(s => `
        <div class="id-row">
          <div><strong>${escHtml(s.provider)}</strong> <span style="color:var(--muted);font-size:13px;">${escHtml(s.account_label || '')}</span></div>
          <button type="button" class="btn btn-outline btn-sm" onclick="disconnectSource('${escHtml(s.id)}')">Disconnect</button>
        </div>
      `).join('');
    }
  }

  async function loadIdentities() {
    if (demoMode) return;
    const el = document.getElementById('identities-list');
    try {
      const { data, error } = await authClient.getUserIdentities();
      if (error) throw error;
      const ids = (data && data.identities) || [];
      const hasGoogle = ids.some(i => i.provider === 'google');
      const hasEmail = ids.some(i => i.provider === 'email');
      document.getElementById('link-google-btn').classList.toggle('hidden', hasGoogle);
      applyPasswordCardVisibility(hasEmail);

      if (!ids.length) {
        el.innerHTML = '<p style="color:var(--muted);font-size:13.5px;margin:0;">Email login active.</p>';
        return;
      }
      el.innerHTML = ids.map(i => {
        const canUnlink = ids.length > 1;
        return `<div class="id-row">
          <div>
            <strong style="text-transform:capitalize;">${escHtml(i.provider)}</strong>
            <div style="font-size:12.5px;color:var(--muted);">${escHtml((i.identity_data && i.identity_data.email) || clientProfile.email || '')}</div>
          </div>
          ${canUnlink
            ? `<button type="button" class="btn btn-outline btn-sm" onclick="unlinkProvider('${escHtml(i.identity_id)}')">Unlink</button>`
            : '<span class="badge badge-slate">Primary</span>'}
        </div>`;
      }).join('');
    } catch {
      el.innerHTML = '<p style="color:var(--muted);font-size:13.5px;margin:0;">Signed in via GoTrue.</p>';
    }
  }

  async function linkGoogleAccount() {
    if (demoMode) { toast('Sign in to link accounts.'); return; }
    const redirect = window.location.origin + window.location.pathname;
    const { data, error } = await authClient.linkIdentity({ provider: 'google', options: { redirectTo: redirect } });
    if (error) toast(error.message);
    else if (data && data.url) window.location.href = data.url;
  }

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

  async function updatePassword(e) {
    e.preventDefault();
    if (demoMode) { toast('Demo mode.'); return; }
    const errEl = document.getElementById('pw-error');
    const btn = document.getElementById('pw-submit-btn');
    const curPw = document.getElementById('p-curpass').value;
    const newPw = document.getElementById('p-newpass').value;
    const clearErr = () => { if (errEl) { errEl.textContent = ''; errEl.classList.add('hidden'); } };
    const showErr = (msg) => { if (errEl) { errEl.textContent = msg; errEl.classList.remove('hidden'); } };
    clearErr();

    if (!curPw) { showErr('Please enter your current password.'); return; }
    if (!newPw || newPw.length < 6) { showErr('New password must be at least 6 characters.'); return; }
    if (!clientProfile || !clientProfile.email) { showErr('Could not determine account email.'); return; }

    if (btn) { btn.disabled = true; btn.textContent = 'Verifying...'; }
    try {
      const { error: verifyErr } = await authClient.signInWithPassword({
        email: clientProfile.email,
        password: curPw
      });
      if (verifyErr) {
        showErr('Current password is incorrect.');
        return;
      }
      if (btn) btn.textContent = 'Updating...';
      const { error } = await authClient.updateUser({ password: newPw });
      if (error) {
        showErr(error.message || 'Could not update password.');
        return;
      }
      document.getElementById('p-curpass').value = '';
      document.getElementById('p-newpass').value = '';
      clearErr();
      toast('Password updated.');
    } catch (err) {
      showErr((err && err.message) || 'Could not verify current password.');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Update Password'; }
    }
  }

  async function saveProfileAndPrefs(e) {
    e.preventDefault();
    if (demoMode) { toast('Sign in to save preferences.'); return; }
    try {
      const res = await apiFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: document.getElementById('p-name').value.trim(),
          business_name: document.getElementById('p-biz').value.trim(),
          preferences: {
            notification_channel: document.getElementById('p-notify').value,
            default_tab: document.getElementById('p-tab').value,
            default_export_format: document.getElementById('p-export').value,
            auto_purge_on_approval: document.getElementById('p-autopurge').checked,
            txn_filter_mode: onlyReview ? 'review' : 'all'
          }
        })
      });
      if (!res.ok) throw new Error('Could not save preferences');
      const data = await res.json();
      clientProfile = data.client;
      document.getElementById('sidebar-name').textContent = clientProfile.business_name || clientProfile.full_name || 'Client';
      toast('Profile & preferences saved to Postgres.');
    } catch (err) { toast(err.message); }
  }

  async function acceptCurrentLegal() {
    const res = await apiFetch('/api/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ terms_version: LEGAL_VERSION, privacy_version: LEGAL_VERSION })
    });
    if (res.ok) {
      clientProfile = (await res.json()).client;
      populateAccountTab();
      toast(`Accepted Terms & Privacy v${LEGAL_VERSION}.`);
    }
  }

  let _gisLoaded = false;
  let _pickerApiLoaded = false;
  let _driveCfgCache = null;

  function loadScriptOnce(src) {
    return new Promise((resolve, reject) => {
      const existing = document.querySelector(`script[src="${src}"]`);
      if (existing) { resolve(); return; }
      const s = document.createElement('script');
      s.src = src; s.async = true; s.defer = true;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error(`Could not load ${src}`));
      document.head.appendChild(s);
    });
  }

  async function ensureGooglePickerLibs() {
    if (!_gisLoaded) {
      await loadScriptOnce('https://accounts.google.com/gsi/client');
      _gisLoaded = true;
    }
    if (!_pickerApiLoaded) {
      await loadScriptOnce('https://apis.google.com/js/api.js');
      await new Promise((resolve, reject) => {
        if (!window.gapi) { reject(new Error('Google API loader unavailable')); return; }
        window.gapi.load('picker', { callback: resolve, onerror: () => reject(new Error('Could not load Google Picker')) });
      });
      _pickerApiLoaded = true;
    }
  }

  async function connectGoogleDrive() {
    if (demoMode) { toast('Sign in to connect Google Drive.'); return; }
    const btn = document.getElementById('connect-drive-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Opening Drive Picker...'; }
    try {
      if (!_driveCfgCache) {
        const cr = await apiFetch('/api/integrations/google-drive/config');
        if (!cr.ok) throw new Error('Could not load Google Drive config');
        _driveCfgCache = await cr.json();
      }
      const cfg = _driveCfgCache;
      if (!cfg.enabled || !cfg.client_id || !cfg.api_key) {
        toast('Google Drive Picker API key is still being configured on the server.');
        return;
      }
      await ensureGooglePickerLibs();
      const tokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: cfg.client_id,
        scope: cfg.scope || 'https://www.googleapis.com/auth/drive.file',
        callback: async (tokenResp) => {
          if (!tokenResp || tokenResp.error || !tokenResp.access_token) {
            toast((tokenResp && tokenResp.error_description) || 'Google Drive access was cancelled.');
            return;
          }
          const docsView = new window.google.picker.DocsView(window.google.picker.ViewId.DOCS)
            .setIncludeFolders(true)
            .setSelectFolderEnabled(true)
            .setMimeTypes('application/pdf,text/csv,application/vnd.google-apps.spreadsheet,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.google-apps.folder');
          const picker = new window.google.picker.PickerBuilder()
            .setAppId(cfg.project_number || '317045978779')
            .setDeveloperKey(cfg.api_key)
            .setOAuthToken(tokenResp.access_token)
            .addView(docsView)
            .enableFeature(window.google.picker.Feature.MULTISELECT_ENABLED)
            .setTitle('Select bank statements or folders for ZeroEffortBooks')
            .setCallback(async (data) => {
              if (data.action !== window.google.picker.Action.PICKED) return;
              const docs = data.docs || [];
              let added = 0;
              for (const doc of docs) {
                const isFolder = doc.mimeType === 'application/vnd.google-apps.folder';
                const sr = await apiFetch('/api/me/connected-sources', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    provider: 'google_drive',
                    account_label: doc.name || doc.id,
                    metadata: {
                      file_id: doc.id,
                      mime_type: doc.mimeType || '',
                      url: doc.url || '',
                      is_folder: isFolder,
                    },
                  }),
                });
                if (sr.ok) {
                  const sj = await sr.json();
                  if (sj.source && !connectedSources.some(x => x.id === sj.source.id)) {
                    connectedSources.unshift(sj.source);
                  }
                  if (!sj.duplicate) added += 1;
                }
              }
              populateAccountTab();
              toast(added ? `Connected ${added} Google Drive item${added === 1 ? '' : 's'}.` : 'Selected items were already connected.');
            })
            .build();
          picker.setVisible(true);
        },
      });
      tokenClient.requestAccessToken({ prompt: '' });
    } catch (err) {
      toast(err.message || 'Could not open Google Drive Picker.');
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '+ Connect Google Drive'; }
    }
  }

  async function disconnectSource(id) {
    if (!confirm('Disconnect this external source?')) return;
    const res = await apiFetch(`/api/me/connected-sources/${id}`, { method: 'DELETE' });
    if (res.ok) {
      connectedSources = connectedSources.filter(s => s.id !== id);
      populateAccountTab();
      toast('Source disconnected.');
    }
  }

  async function exportAllData() {
    if (demoMode) { toast('Sign in to export your data.'); return; }
    const res = await apiFetch('/api/me/export-data');
    if (!res.ok) { toast('Export failed'); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ZeroEffortBooks_MyData.json';
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  async function purgeAllVaults() {
    if (demoMode) { toast('Demo mode.'); return; }
    if (!confirm('Shred ALL encrypted raw PDFs across ALL tax years? This cannot be undone.')) return;
    const res = await apiFetch('/api/me/purge-all', { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      toast(`Shredded ${d.files_shredded} encrypted PDF(s) across all tax years.`);
      await refreshCurrentJob();
    }
  }

  function openDeleteModal() {
    if (demoMode) { toast('Demo mode.'); return; }
    document.getElementById('del-confirm-input').value = '';
    document.getElementById('delete-modal').classList.add('open');
  }
  function closeDeleteModal() { document.getElementById('delete-modal').classList.remove('open'); }

  async function acceptLegalGate() {
    const chk = document.getElementById('gate-legal-check');
    const errEl = document.getElementById('gate-legal-err');
    const btn = document.getElementById('gate-agree-btn');
    if (!chk.checked) {
      errEl.textContent = 'Please check the box to accept the Terms of Service and Privacy Policy.';
      errEl.classList.remove('hidden');
      return;
    }
    errEl.classList.add('hidden');
    btn.disabled = true;
    btn.textContent = 'Saving…';
    try {
      const res = await apiFetch('/api/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ terms_version: LEGAL_VERSION, privacy_version: LEGAL_VERSION })
      });
      if (!res.ok) throw new Error('Could not record your acceptance. Please try again.');
      document.getElementById('legal-gate-modal').classList.remove('open');
      await bootPortal();
    } catch (err) {
      errEl.textContent = err.message || 'Could not save acceptance.';
      errEl.classList.remove('hidden');
    } finally {
      btn.disabled = false;
      btn.textContent = 'I Agree & Continue';
    }
  }

  async function declineLegalGate() {
    document.getElementById('legal-gate-modal').classList.remove('open');
    await signOut();
    showAuthAlert('You must accept the Terms of Service and Privacy Policy to use the portal.', 'ok');
  }

  function clearAllClientAuthStorage() {
    try { localStorage.removeItem(AUTH_STORAGE_KEY); } catch {}
    try {
      Object.keys(localStorage).forEach(k => {
        if (/^(zeb|zeroeffort|sb-|gotrue|auth)/i.test(k)) localStorage.removeItem(k);
      });
    } catch {}
    try { sessionStorage.clear(); } catch {}
  }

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

  function renderJobSelector() {
    const sel = document.getElementById('job-select');
    if (!sel) return;
    sel.innerHTML = jobsList.map(j =>
      `<option value="${escHtml(j.id)}">${escHtml(j.tax_year)} ${escHtml(j.cadence === 'annual' ? 'Full Year' : j.cadence)}</option>`
    ).join('');
  }
  async function selectJob(jobId) { currentJobId = jobId; await refreshCurrentJob(); }

  async function refreshCurrentJob() {
    if (demoMode) { renderOverview(); renderTransactions(); return; }
    if (!currentJobId) return;
    const [jobRes, txRes] = await Promise.all([
      apiFetch(`/api/jobs/${currentJobId}`),
      apiFetch(`/api/jobs/${currentJobId}/transactions?only_review=${onlyReview ? 'true' : 'false'}`)
    ]);
    if (jobRes.ok) currentJobData = await jobRes.json();
    if (txRes.ok) currentTxns = (await txRes.json()).transactions || [];
    renderOverview();
    renderTransactions();
  }

  function renderOverview() {
    if (!currentJobData) return;
    const { job, accounts, summary, files } = currentJobData;
    const reviewCount = Number(summary.needs_review_count || 0);
    const rawCount = Number(job.raw_file_count || 0);
    document.getElementById('kpi-net').textContent = fmtMoney(summary.net_cents || 0);
    const totalTxns = Number(summary.total_txns || 0);
    document.getElementById('kpi-txns').textContent = `${totalTxns.toLocaleString()} transaction${totalTxns === 1 ? '' : 's'} extracted`;
    const acctList = Array.isArray(accounts) ? accounts : [];
    const varAccts = acctList.filter(a => Number(a.variance_cents || 0) !== 0);
    const varCents = acctList.length
      ? acctList.reduce((acc, a) => acc + Math.abs(Number(a.variance_cents || 0)), 0)
      : Math.abs(Number(job.variance_cents || 0));
    const varEl = document.getElementById('kpi-var');
    varEl.textContent = fmtMoney(varCents);
    varEl.style.color = varCents === 0 ? 'var(--teal)' : 'var(--amber)';
    const varSubEl = document.getElementById('kpi-var-sub');
    if (varSubEl) {
      if (varCents === 0 && acctList.length > 0) {
        varSubEl.textContent = `All ${acctList.length} account${acctList.length === 1 ? '' : 's'} tied out to $0.00`;
      } else if (varAccts.length > 0) {
        varSubEl.textContent = `${varAccts.length} of ${acctList.length} account${acctList.length === 1 ? '' : 's'} need tie-out check`;
      } else {
        varSubEl.textContent = 'Two-witness balance proof';
      }
    }
    const acctSel = document.getElementById('review-account-filter');
    if (acctSel) {
      const prevA = acctSel.value;
      const banks = [...new Set(acctList.map(a => a.bank_name).filter(Boolean))];
      acctSel.innerHTML = '<option value="">All Accounts</option>' + banks.map(b => `<option value="${escHtml(b)}">${escHtml(b)}</option>`).join('');
      if (banks.includes(prevA)) acctSel.value = prevA;
    }
    document.getElementById('kpi-review').textContent = reviewCount.toLocaleString();
    const badge = document.getElementById('nav-review-badge');
    if (badge) {
      badge.textContent = reviewCount.toLocaleString();
      badge.className = `badge ${reviewCount > 0 ? 'badge-amber' : 'badge-teal hidden'}`;
    }
    document.getElementById('kpi-vault').textContent = `${rawCount} file${rawCount === 1 ? '' : 's'}`;
    const vStatus = job.vault_status || (rawCount > 0 ? 'encrypted' : 'empty');
    document.getElementById('kpi-vault-sub').textContent = `Status: ${vStatus.charAt(0).toUpperCase() + vStatus.slice(1)}`;

    const onb = document.getElementById('onboarding-card');
    if (onb) {
      const showOnb = !demoMode && (!files || files.length === 0) && Number(summary.total_txns || 0) === 0;
      onb.classList.toggle('hidden', !showOnb);
    }
    const ftb = document.getElementById('files-tbody');
    if (!files || !files.length) {
      ftb.innerHTML = '<tr><td colspan="4" style="color:var(--muted);">No statements uploaded yet.</td></tr>';
    } else {
      const pill = vStatus === 'purged' ? '<span class="badge badge-teal">Shredded</span>' : '<span class="badge badge-blue">AES-Encrypted</span>';
      ftb.innerHTML = files.map(f => `<tr><td><strong>${escHtml(f.source_file)}</strong></td><td class="num">${escHtml(f.rows_count)}</td><td style="color:var(--muted);">${escHtml(f.uploaded_at ? new Date(f.uploaded_at).toLocaleString() : 'Just now')}</td><td>${pill}</td></tr>`).join('');
    }
    const atb = document.getElementById('accounts-tbody');
    if (!accounts || !accounts.length) {
      atb.innerHTML = '<tr><td colspan="4" style="color:var(--muted);">No accounts detected yet.</td></tr>';
    } else {
      atb.innerHTML = accounts.map(a => `<tr><td><strong>${escHtml(a.bank_name)}</strong></td><td class="num">${escHtml(a.account_mask || '****')}</td><td><span class="badge badge-slate">${escHtml((a.extraction_lane || 'standard').replace(/_/g, ' '))}</span></td><td>${Number(a.variance_cents||0)===0 ? '<span class="badge badge-teal">$0.00 Verified</span>' : `<span class="badge badge-amber">${fmtMoney(a.variance_cents)}</span>`}</td></tr>`).join('');
    }
    const purgeBtn = document.getElementById('purge-btn');
    purgeBtn.disabled = vStatus === 'purged';
    purgeBtn.textContent = vStatus === 'purged' ? 'Raw PDFs Permanently Shredded' : `Approve & Shred PDFs (${rawCount})`;
    renderFormatBanner();
  }

  function renderFormatBanner() {
    const banner = document.getElementById('new-format-banner');
    if (!banner) return;
    if (demoMode || !currentJobData || !currentJobData.job) { banner.classList.add('hidden'); return; }
    const job = currentJobData.job;
    if (job.format_id && job.format_status === 'new_pending_verification') {
      banner.classList.remove('hidden');
      const det = document.getElementById('new-format-banner-detail');
      if (det) det.textContent = job.stage_detail || 'Compare the cropped lines below against your PDF, then confirm to save this layout for zero-AI future runs.';
    } else {
      banner.classList.add('hidden');
    }
  }

  async function verifyDetectedFormat() {
    if (demoMode || !currentJobData || !currentJobData.job || !currentJobData.job.format_id) return;
    const btn = document.getElementById('approve-format-btn');
    if (btn) { btn.disabled = true; btn.textContent = 'Saving…'; }
    try {
      const res = await apiFetch(`/api/formats/${currentJobData.job.format_id}/verify`, { method: 'POST' });
      const d = await res.json();
      if (!res.ok) throw new Error(d.detail || 'Could not verify format');
      toast(`Format verified (${d.format.bank_name}) — future uploads will run deterministically with zero AI.`);
      await refreshCurrentJob();
    } catch (err) {
      toast(err.message);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = 'Approve & Save Format'; }
    }
  }

  async function setTxnFilter(reviewOnly) {
    onlyReview = reviewOnly;
    document.getElementById('filter-review-btn').className = `seg-btn${onlyReview ? ' is-active' : ''}`;
    document.getElementById('filter-all-btn').className = `seg-btn${!onlyReview ? ' is-active' : ''}`;
    if (!demoMode && currentJobId) {
      const res = await apiFetch(`/api/jobs/${currentJobId}/transactions?only_review=${onlyReview ? 'true' : 'false'}`);
      if (res.ok) currentTxns = (await res.json()).transactions || [];
    }
    renderTransactions();
  }


  function renderPlanStatus() {
    if (demoMode) {
      document.getElementById('uploads-paywall-banner')?.classList.add('hidden');
      document.getElementById('exports-paywall-banner')?.classList.add('hidden');
      return;
    }
    const ent = clientEntitlement || { plan_tier: 'free', subscription_status: 'none', active: false };
    const active = !!ent.active;
    const tierLabel = (typeof window.zebTierLabel === 'function')
      ? window.zebTierLabel(ent.plan_tier)
      : (ent.plan_tier === 'free' ? 'Free Preview' : (ent.plan_tier.charAt(0).toUpperCase() + ent.plan_tier.slice(1) + ' Plan'));
    const badge = document.getElementById('plan-badge');
    if (badge) {
      badge.textContent = active ? `${tierLabel} (Active)` : 'Free Preview';
      badge.className = 'badge ' + (active ? 'badge-teal' : 'badge-slate');
    }
    const setTxt = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = v; };
    setTxt('plan-tier-val', tierLabel);
    setTxt('plan-status-val', ent.subscription_status || 'none');
    setTxt('plan-window-val', (ent.coverage_start || ent.coverage_end) ? `${ent.coverage_start || 'open'} to ${ent.coverage_end || 'open'}` : (active ? 'Open' : 'None (Preview only)'));
    setTxt('plan-usage-val', `${ent.statements_used || 0} / ${ent.monthly_statement_limit > 0 ? ent.monthly_statement_limit : (active ? '∞' : '0')}`);

    document.getElementById('uploads-paywall-banner')?.classList.toggle('hidden', active);
    document.getElementById('exports-paywall-banner')?.classList.toggle('hidden', active);
    const upBtn = document.getElementById('upload-choose-btn');
    if (upBtn) { upBtn.disabled = !active; upBtn.style.opacity = active ? '1' : '0.55'; }
    document.querySelectorAll('#panel-exports .export-card button').forEach(b => {
      b.disabled = !active;
      b.style.opacity = active ? '1' : '0.55';
    });
    const callout = document.getElementById('plan-upgrade-callout');
    if (callout && active) {
      callout.innerHTML = `<span style="color:#1D5BFF;font-weight:600;">Your ${escHtml(tierLabel)} is active. Statements dated within your coverage window can be uploaded, reviewed, and exported.</span>`;
    }
    const onbSub = document.querySelector('#onboarding-card p');
    if (onbSub && active) {
      onbSub.innerHTML = `Your <strong>${escHtml(tierLabel)}</strong> workspace is active &mdash; drop bank or Cash App statements to begin.`;
    }
  }

  function requireActivePlan(action) {
    if (demoMode) return true;
    if (clientEntitlement && clientEntitlement.active) return true;
    toast(`Active paid plan required to ${action} live statements. Check Account & Data → Plan & Package.`);
    return false;
  }

  async function loadCropImg(txnId) {
    const imgEl = document.getElementById(`crop-img-${txnId}`);
    if (!imgEl || demoMode) return;
    if (cropBlobCache[txnId]) { imgEl.src = cropBlobCache[txnId]; imgEl.style.display = 'block'; return; }
    try {
      const res = await apiFetch(`/api/transactions/${txnId}/crop`);
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      cropBlobCache[txnId] = url;
      imgEl.src = url;
      imgEl.style.display = 'block';
    } catch {}
  }

  async function openOcrPageModal(txnId, pageNum) {
    if (demoMode) { toast('Sample demo mode — no raw PDF attached.'); return; }
    document.getElementById('ocr-page-title').textContent = `Source Statement Page ${pageNum || 1}`;
    const body = document.getElementById('ocr-page-body');
    body.innerHTML = '<p style="color:var(--muted);">Rendering page from encrypted vault...</p>';
    document.getElementById('ocr-page-modal').classList.add('open');
    try {
      const res = await apiFetch(`/api/transactions/${txnId}/page`);
      if (!res.ok) { body.innerHTML = '<p style="color:var(--red);">Could not load source PDF page (it may have been purged).</p>'; return; }
      const url = URL.createObjectURL(await res.blob());
      body.innerHTML = `<img src="${url}" alt="Source PDF page" style="max-width:100%;height:auto;border:1px solid var(--border);border-radius:6px;">`;
    } catch {
      body.innerHTML = '<p style="color:var(--red);">Failed to fetch source PDF page.</p>';
    }
  }
  function closeOcrPageModal() { document.getElementById('ocr-page-modal').classList.remove('open'); }

  async function saveOcrReview(txnId, status) {
    if (demoMode) { toast(`Demo OCR marked ${status}.`); return; }
    const dEl = document.getElementById(`ocr-date-${txnId}`);
    const descEl = document.getElementById(`ocr-desc-${txnId}`);
    const amtEl = document.getElementById(`ocr-amt-${txnId}`);
    const catEl = document.getElementById(`cat-${txnId}`);
    const payload = { ocr_status: status };
    if (dEl && dEl.value) payload.txn_date = dEl.value;
    if (descEl && descEl.value) payload.description = descEl.value;
    if (amtEl && amtEl.value !== '') payload.amount_cents = Math.round(Number(amtEl.value) * 100);
    if (catEl && catEl.value) payload.schedule_c_category = catEl.value;
    const res = await apiFetch(`/api/transactions/${txnId}/ocr`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    if (res.ok) {
      toast(status === 'approved' ? 'OCR line approved.' : (status === 'flagged' ? 'Line flagged for review.' : 'Saved edits.'));
      await refreshCurrentJob();
    } else {
      const err = await res.json().catch(() => ({}));
      toast(err.detail || 'Could not save OCR review.');
    }
  }

  async function approveAllOcr() {
    if (demoMode) { toast('Demo mode — nothing to approve.'); return; }
    if (!currentJobId) return;
    const res = await apiFetch(`/api/jobs/${currentJobId}/ocr/approve-all`, { method: 'POST' });
    if (res.ok) {
      const d = await res.json();
      toast(`Approved ${d.approved_count} OCR line(s).`);
      await refreshCurrentJob();
    } else {
      toast('Could not bulk approve OCR lines.');
    }
  }

  function renderTransactions() {
    const tb = document.getElementById('txns-tbody');
    const pagerEl = document.getElementById('txns-pager');
    const rWrap = document.getElementById('rows-table-wrap');
    if (!tb) return;
    if (rWrap && rWrap.classList.contains('hidden')) {
      tb.innerHTML = '';
      if (pagerEl) pagerEl.innerHTML = '';
      return;
    }
    const q = (document.getElementById('txn-search')?.value || '').trim().toLowerCase();
    const cats = (currentJobData && currentJobData.categories && currentJobData.categories.length) ? currentJobData.categories : DEFAULT_CATEGORIES;
    let rows = currentTxns.slice();
    if (demoMode && onlyReview) rows = rows.filter(t => t.needs_review);
    if (q) rows = rows.filter(t => (t.description||'').toLowerCase().includes(q) || (t.vendor_norm||'').toLowerCase().includes(q));
    if (!rows.length) {
      tb.innerHTML = '<tr><td colspan="5" style="color:var(--muted);">No transactions to display.</td></tr>';
      if (pagerEl) pagerEl.innerHTML = '';
      return;
    }
    const TXN_PAGE_SIZE = 50;
    const totalPages = Math.max(1, Math.ceil(rows.length / TXN_PAGE_SIZE));
    if (!window._txnRowPage || window._txnRowPage < 1) window._txnRowPage = 1;
    if (window._txnRowPage > totalPages) window._txnRowPage = totalPages;
    const pStart = (window._txnRowPage - 1) * TXN_PAGE_SIZE;
    const pageRows = rows.slice(pStart, pStart + TXN_PAGE_SIZE);
    tb.innerHTML = pageRows.map(t => {
      const curCat = t.schedule_c_category || 'Uncategorized';
      const opts = (cats.includes(curCat) ? cats : [curCat, ...cats]).map(c => `<option value="${escHtml(c)}" ${c===curCat?'selected':''}>${escHtml(c)}</option>`).join('');
      const st = t.ocr_status || 'pending_review';
      const stBadge = st === 'approved' ? '<span class="badge badge-teal">Approved</span>' : (st === 'flagged' ? '<span class="badge" style="background:#FEE2E2;color:#991B1B;">Flagged</span>' : '<span class="badge badge-slate">Pending</span>');
      const amtVal = (Number(t.amount_cents || 0) / 100).toFixed(2);
      const cropHtml = t.crop_path
        ? `<img id="crop-img-${escHtml(t.id)}" class="zeb-crop-thumb" alt="Source line crop (hover or click to zoom)" title="Hover to zoom · Click to enlarge" onmouseenter="showCropHover(event, this)" onmousemove="moveCropHover(event)" onmouseleave="hideCropHover()" onclick="openOcrZoomModal('${escHtml(t.id)}', ${Number(t.source_page||1)}, this.src, '${escHtml((t.description||'').slice(0,80))}')">`
        : `<div style="font-size:11.5px;color:var(--light);margin-bottom:4px;">${demoMode ? 'Sample row (live uploads auto-crop PDF lines)' : 'No line crop'}</div>`;
      const pageBtn = (!demoMode && t.source_file)
        ? `<button type="button" class="btn btn-outline btn-sm" style="font-size:11.5px;padding:3px 8px;" onclick="openOcrPageModal('${escHtml(t.id)}', ${Number(t.source_page||1)})">Full Page p.${Number(t.source_page||1)}</button>`
        : '';
      return `<tr>
        <td style="min-width:220px;vertical-align:top;">${cropHtml}<div>${pageBtn}</div></td>
        <td style="min-width:210px;vertical-align:top;">
          <input id="ocr-date-${escHtml(t.id)}" type="date" value="${escHtml(String(t.txn_date||'').slice(0,10))}" style="padding:4px 6px;border:1px solid var(--border-strong);border-radius:6px;font-size:12.5px;margin-bottom:4px;">
          <input id="ocr-desc-${escHtml(t.id)}" type="text" value="${escHtml(t.description||'')}" style="width:100%;padding:5px 7px;border:1px solid var(--border-strong);border-radius:6px;font-size:13px;">
          ${typeof renderTxnRowNoteBlock === 'function' ? renderTxnRowNoteBlock(t.id, t.vendor_norm || '') : ''}
        </td>
        <td style="vertical-align:top;white-space:nowrap;">
          <input id="ocr-amt-${escHtml(t.id)}" type="number" step="0.01" value="${amtVal}" style="width:100px;padding:5px 7px;border:1px solid var(--border-strong);border-radius:6px;font-size:13px;font-family:var(--mono,monospace);">
        </td>
        <td style="vertical-align:top;">
          <select id="cat-${escHtml(t.id)}" style="padding:6px 8px;border:1px solid var(--border-strong);border-radius:7px;font-size:12.5px;max-width:200px;margin-bottom:6px;display:block;">${opts}</select>
          ${stBadge}
        </td>
        <td style="vertical-align:top;white-space:nowrap;">
          <div style="display:flex;flex-direction:column;gap:5px;">
            <button type="button" class="btn btn-blue btn-sm" onclick="saveOcrReview('${escHtml(t.id)}','approved')">Approve</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="saveOcrReview('${escHtml(t.id)}','flagged')">Flag</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="toggleTxnNoteInput('${escHtml(t.id)}')">+ Note</button>
          </div>
        </td>
      </tr>`;
    }).join('');
    if (pagerEl) {
      pagerEl.innerHTML = totalPages > 1
        ? `<div class="review-pager">
             <span>Showing <strong>${pStart + 1}&ndash;${Math.min(pStart + TXN_PAGE_SIZE, rows.length)}</strong> of <strong>${rows.length}</strong> transactions</span>
             <div style="display:flex;gap:8px;align-items:center;">
               <button type="button" class="btn btn-outline btn-sm" ${window._txnRowPage <= 1 ? 'disabled' : ''} onclick="window._txnRowPage=Math.max(1,(window._txnRowPage||1)-1);renderTransactions();">&larr; Prev</button>
               <span style="font-size:12.5px;font-weight:600;">Page ${window._txnRowPage} of ${totalPages}</span>
               <button type="button" class="btn btn-outline btn-sm" ${window._txnRowPage >= totalPages ? 'disabled' : ''} onclick="window._txnRowPage=Math.min(${totalPages},(window._txnRowPage||1)+1);renderTransactions();">Next &rarr;</button>
             </div>
           </div>`
        : '';
    }
    pageRows.forEach(t => { if (t.crop_path && !demoMode) loadCropImg(t.id); });
  }

  async function confirmTxn(txnId) {
    const category = document.getElementById(`cat-${txnId}`).value;
    if (demoMode) { toast('Demo mode rule saved.'); return; }
    const res = await apiFetch(`/api/jobs/${currentJobId}/confirm`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ transaction_id: txnId, category })
    });
    if (res.ok) { const d = await res.json(); toast(`Saved rule: ${d.vendor_rule_saved} -> ${d.category}`); await refreshCurrentJob(); }
  }

  const dz = document.getElementById('dropzone');
  ['dragenter','dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('dragover'); }));
  ['dragleave','drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('dragover'); }));
  dz.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) handleFilesSelected(e.dataTransfer.files); });

  function renderUploadProgressRow(row, filename, pct, stageLabel, detail, badgeClass, badgeText) {
    const safePct = Math.max(0, Math.min(100, Number(pct || 0)));
    row.innerHTML = `<div style="flex:1;min-width:220px;">
        <strong>${escHtml(filename)}</strong>
        <div style="font-size:12px;color:var(--muted);margin-top:2px;">${escHtml(stageLabel)}${detail ? ' &mdash; ' + escHtml(detail) : ''}</div>
        <div style="height:6px;background:var(--border);border-radius:999px;overflow:hidden;margin-top:6px;">
          <div style="height:100%;width:${safePct}%;background:${badgeClass === 'badge-red' ? 'var(--red)' : (badgeClass === 'badge-teal' ? 'var(--teal)' : 'var(--blue)')};transition:width .25s ease;"></div>
        </div>
      </div><span class="badge ${badgeClass}">${escHtml(badgeText)}</span>`;
  }

  async function pollJobUntilDone(row, filename) {
    const maxPolls = 180; // ~4.5 min cap at 1.5s interval
    for (let i = 0; i < maxPolls; i++) {
      await new Promise(r => setTimeout(r, 1500));
      const sr = await apiFetch(`/api/jobs/${currentJobId}/status`);
      if (!sr.ok) continue;
      const st = await sr.json();
      const stage = st.stage || 'processing';
      const detail = st.stage_detail || '';
      const pct = Number(st.progress || 0);
      const stageLabel = stage.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      if (stage === 'failed') {
        renderUploadProgressRow(row, filename, 100, 'Failed', st.error_message || detail, 'badge-red', 'Error');
        return;
      }
      if (stage === 'ready_for_review') {
        const isPendingFmt = st.format_status === 'new_pending_verification';
        renderUploadProgressRow(
          row, filename, 100,
          isPendingFmt ? 'Ready (New Format Pending Confirmation)' : 'Ready for Review',
          detail,
          isPendingFmt ? 'badge-amber' : 'badge-teal',
          isPendingFmt ? 'Verify Format' : 'Done'
        );
        return;
      }
      renderUploadProgressRow(row, filename, pct, stageLabel, detail, 'badge-blue', `${pct}%`);
    }
    renderUploadProgressRow(row, filename, 95, 'Still processing in background', 'Refresh the page in a moment to see final results.', 'badge-amber', 'Background');
  }

  async function handleFilesSelected(fileList) {
    if (demoMode) { toast('Sign up to upload real encrypted PDFs.'); return; }
    if (!requireActivePlan('upload')) return;
    const log = document.getElementById('upload-log');
    for (const file of Array.from(fileList || [])) {
      if (_RECEIPT_EXT_RE.test(file.name || '') || (file.type && file.type.startsWith('image/'))) {
        await uploadSingleReceiptPhoto(file, log);
        continue;
      }
      const row = document.createElement('div');
      row.className = 'upload-row';
      renderUploadProgressRow(row, file.name, 5, 'Encrypting & queueing', 'Uploading to encrypted vault...', 'badge-blue', 'Queueing');
      log.prepend(row);
      try {
        const fd = new FormData(); fd.append('file', file);
        const res = await apiFetch(`/api/jobs/${currentJobId}/upload-async`, { method: 'POST', body: fd });
        const d = await res.json();
        if (!res.ok) throw new Error(d.detail || 'Upload failed');
        renderUploadProgressRow(row, d.filename || file.name, d.progress || 5, 'Queued', 'Waiting for background worker...', 'badge-blue', 'Queued');
        await pollJobUntilDone(row, d.filename || file.name);
      } catch (err) {
        renderUploadProgressRow(row, file.name, 100, 'Upload rejected', err.message, 'badge-red', 'Error');
      }
    }
    document.getElementById('file-input').value = '';
    await refreshCurrentJob();
  }

  async function downloadExport(fmt) {
    if (demoMode) { toast('Sign in to export files.'); return; }
    const res = await apiFetch(`/api/jobs/${currentJobId}/export/${fmt}`);
    if (!res.ok) { toast('Export failed'); return; }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `ZeroEffortBooks_${currentJobData.job.tax_year}.${fmt}`;
    document.body.appendChild(a); a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  async function purgeVault() {
    if (demoMode) { toast('Demo mode.'); return; }
    if (!confirm('Approve books and shred all raw PDFs for this tax year?')) return;
    const res = await apiFetch(`/api/jobs/${currentJobId}/purge`, { method: 'POST' });
    if (res.ok) { const d = await res.json(); toast(`Shredded ${d.files_shredded} PDF(s).`); await refreshCurrentJob(); }
  }

  const VALID_PORTAL_TABS = ['overview','uploads','review','vendors','exports','billing','account','mcp','my-rules','global-rules'];
  const VALID_BILLING_PLANS = ['payg','annual'];
  const ZEB_TARGET_TAB_KEY = 'zeb_target_tab';
  const ZEB_TARGET_PLAN_KEY = 'zeb_target_plan';

  function captureRouteTargetFromUrl() {
    try {
      const qp = new URLSearchParams(window.location.search || '');
      const rawHash = (window.location.hash || '').replace(/^#/, '');
      const isOAuthHash = rawHash.includes('access_token=') || rawHash.includes('error=') || rawHash.includes('error_description=');
      const hashTab = (!isOAuthHash && rawHash) ? rawHash.toLowerCase() : '';
      const qTab = (qp.get('tab') || '').toLowerCase();
      const qPlan = (qp.get('plan') || '').toLowerCase();

      const validPlan = VALID_BILLING_PLANS.includes(qPlan) ? qPlan : null;
      if (validPlan) sessionStorage.setItem(ZEB_TARGET_PLAN_KEY, validPlan);

      const validTab = VALID_PORTAL_TABS.includes(qTab) ? qTab : (VALID_PORTAL_TABS.includes(hashTab) ? hashTab : (validPlan ? 'billing' : null));
      if (validTab) sessionStorage.setItem(ZEB_TARGET_TAB_KEY, validTab);
    } catch (_) {}
  }

  function consumeTargetTab() {
    try {
      const t = (sessionStorage.getItem(ZEB_TARGET_TAB_KEY) || '').toLowerCase();
      sessionStorage.removeItem(ZEB_TARGET_TAB_KEY);
      return VALID_PORTAL_TABS.includes(t) ? t : null;
    } catch (_) {
      return null;
    }
  }

  function consumeTargetPlan() {
    try {
      const p = (sessionStorage.getItem(ZEB_TARGET_PLAN_KEY) || '').toLowerCase();
      sessionStorage.removeItem(ZEB_TARGET_PLAN_KEY);
      return VALID_BILLING_PLANS.includes(p) ? p : null;
    } catch (_) {
      return null;
    }
  }

  function switchTab(tab) {
    ['overview','uploads','review','vendors','exports','billing','account','mcp','my-rules','global-rules'].forEach(t => {
      document.getElementById(`panel-${t}`).classList.toggle('hidden', t !== tab);
      const btn = document.querySelector(`.nav-item[data-tab="${t}"]`);
      if (btn) btn.classList.toggle('active', t === tab);
    });
    const titles = {
      overview: ['Overview & Documents', 'Encrypted bookkeeping workspace with penny-exact balance verification.'],
      uploads: ['Upload Statements', 'Drop PDF statements for instant extraction and reconciliation.'],
      review: ['Needs Review', 'Confirm flagged vendors once so future statements categorize automatically.'],
      vendors: ['Vendors Directory', 'Filter vendors by city and date range, then toggle Business vs Personal rules in one click.'],
      exports: ['Exports & Vault', 'Download CPA-ready packs and shred raw PDFs upon approval.'],
      billing: ['Billing & Payments', 'Choose your billing mode, see what you paid for, and review itemized quotes before paying.'],
      account: ['Account & Data', 'Manage your profile, Postgres preferences, linked logins, legal agreements, and data deletion.'],
      mcp: ['MCP & Connections', 'Connect AI assistants via hosted Client MCP or sync an approved local folder right in your browser.'],
      'my-rules': ['My Rules', 'Audit your saved cross-account vendor rules and remove any that no longer apply.'],
      'global-rules': ['Backend Global Rules Audit', 'Owner-only read-only audit of global rail patterns, vendor aliases, and learned statement formats.']
    };
    document.getElementById('page-title').textContent = titles[tab][0];
    document.getElementById('page-subtitle').textContent = titles[tab][1];
    if (tab === 'billing' && typeof loadBillingTab === 'function') loadBillingTab();
    if (tab === 'review' && typeof loadReceipts === 'function') loadReceipts();
    if (tab === 'review' && typeof loadStructuredReviewReport === 'function') loadStructuredReviewReport();
    if (tab === 'vendors' && typeof loadVendorsDirectory === 'function') loadVendorsDirectory();
    if (tab === 'mcp' && typeof loadMcpTab === 'function') loadMcpTab();
    if (tab === 'review' && typeof loadMyReviewNotes === 'function') loadMyReviewNotes();
    if (tab === 'my-rules' && typeof loadMyRulesAudit === 'function') loadMyRulesAudit();
    if (tab === 'global-rules' && typeof loadOwnerGlobalRules === 'function') loadOwnerGlobalRules();
  }

  function openNewJobModal() { if (!demoMode) document.getElementById('new-job-modal').classList.add('open'); }
  function closeNewJobModal() { document.getElementById('new-job-modal').classList.remove('open'); }
  async function createNewJob(e) {
    e.preventDefault();
    const res = await apiFetch('/api/me/jobs', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ tax_year: Number(document.getElementById('nj-year').value), cadence: document.getElementById('nj-cadence').value })
    });
    if (res.ok) {
      const j = (await res.json()).job;
      jobsList.unshift(j); renderJobSelector(); currentJobId = j.id;
      const _js2 = document.getElementById('job-select'); if (_js2) _js2.value = currentJobId;
      closeNewJobModal(); await refreshCurrentJob();
    }
  }

  async function signOut() {
    await authClient.signOut();
    activeSession = null; demoMode = false; clientProfile = null;
    document.getElementById('app-view').classList.add('hidden');
    document.getElementById('auth-view').classList.remove('hidden');
  }
  function enterDemoMode(e) { if (e) e.preventDefault(); demoMode = true; bootPortal(); }
  function exitDemoToAuth() { demoMode = false; document.getElementById('app-view').classList.add('hidden'); document.getElementById('auth-view').classList.remove('hidden'); switchAuthMode('signup'); }

  function loadDemoWorkspace() {
    document.getElementById('sidebar-name').textContent = 'Sample Services LLC';
    document.getElementById('sidebar-email').textContent = 'demo@zeroeffortbooks.com';
    jobsList = [{ id: 'demo-2026', tax_year: 2026, cadence: 'annual', vault_status: 'encrypted', raw_file_count: 2, variance_cents: 0 }];
    renderJobSelector();
    currentJobData = {
      job: jobsList[0],
      accounts: [{ bank_name: 'Chase Business Checking', account_mask: '4821', extraction_lane: 'learned_format_zero_llm', variance_cents: 0 }],
      summary: { net_cents: 4285000, total_txns: 84, needs_review_count: 1 },
      files: [{ source_file: 'Chase_Checking_2026_Q1.pdf', rows_count: 84, uploaded_at: new Date().toISOString() }],
      categories: DEFAULT_CATEGORIES
    };
    currentTxns = [{ id: 'd1', txn_date: '2026-03-14', description: 'THE HOME DEPOT #0241 SARASOTA FL', vendor_norm: 'THE HOME DEPOT', amount_cents: -41825, schedule_c_category: 'Supplies & Materials', needs_review: true }];
    renderOverview(); renderTransactions();
  }
