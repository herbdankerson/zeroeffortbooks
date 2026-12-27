function updateNotesBadges() {
    var count = window._zebNotesState.openCount || 0;
    var fabBadge = document.getElementById('zeb-fab-notes-badge');
    var sideBadge = document.getElementById('zeb-side-notes-badge');
    var headBtn = document.getElementById('zeb-chat-read-notes-btn');
    var toolbarBtn = document.getElementById('review-read-notes-btn');
    if (fabBadge) {
      fabBadge.textContent = count + (count === 1 ? ' note' : ' notes');
      fabBadge.classList.toggle('hidden', count === 0);
    }
    if (sideBadge) {
      sideBadge.textContent = String(count);
      sideBadge.classList.toggle('hidden', count === 0);
    }
    if (headBtn) {
      headBtn.textContent = count > 0 ? ('Read notes (' + count + ')') : 'Read notes';
      headBtn.classList.toggle('btn-blue', count > 0);
      headBtn.classList.toggle('btn-outline', count === 0);
    }
    if (toolbarBtn) {
      toolbarBtn.textContent = count > 0 ? ('Read My Notes (' + count + ')') : 'Read My Notes';
      toolbarBtn.classList.toggle('btn-blue', count > 0);
      toolbarBtn.classList.toggle('btn-outline', count === 0);
    }
  }
