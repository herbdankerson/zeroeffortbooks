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
