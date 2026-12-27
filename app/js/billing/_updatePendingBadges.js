function _updatePendingBadges(count) {
    const navBadge = document.getElementById('nav-billing-pending-badge');
    if (navBadge) {
      navBadge.textContent = String(count);
      navBadge.classList.toggle('hidden', count <= 0);
    }
    const cardBadge = document.getElementById('pending-approvals-badge');
    if (cardBadge) {
      cardBadge.textContent = `${count} pending`;
      cardBadge.className = count > 0 ? 'badge badge-amber' : 'badge badge-teal';
    }
  }
