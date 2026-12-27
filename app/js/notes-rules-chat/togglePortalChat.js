window.togglePortalChat = function (forceOpen) {
    var drawer = document.getElementById('zeb-chat-drawer');
    var fab = document.getElementById('zeb-chat-fab');
    if (!drawer) return;
    chatState.open = typeof forceOpen === 'boolean' ? forceOpen : !chatState.open;
    drawer.classList.toggle('closed', !chatState.open);
    drawer.setAttribute('aria-hidden', chatState.open ? 'false' : 'true');
    if (fab) fab.classList.toggle('hidden', chatState.open);
    if (chatState.open) {
      var badge = document.getElementById('zeb-chat-job-badge');
      var curJob = (typeof jobsList !== 'undefined' && Array.isArray(jobsList)) ? jobsList.find(function (j) { return j.id === currentJobId; }) : null;
      if (badge) badge.textContent = curJob ? ('TY ' + curJob.tax_year) : 'Active Job';
      renderPortalChatMessages();
      window.refreshPortalChatThreads();
      if (typeof window.loadMyReviewNotes === 'function') window.loadMyReviewNotes(true);
    }
  };
