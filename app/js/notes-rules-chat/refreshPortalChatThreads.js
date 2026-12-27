window.refreshPortalChatThreads = async function () {
    if (typeof demoMode !== 'undefined' && demoMode) return;
    try {
      var qs = (typeof currentJobId !== 'undefined' && currentJobId) ? ('?job_id=' + encodeURIComponent(currentJobId)) : '';
      var res = await apiFetch('/api/chat/conversations' + qs);
      if (!res || !res.ok) return;
      var data = await res.json();
      chatState.conversations = data.conversations || [];
      var sel = document.getElementById('zeb-chat-thread-select');
      if (sel) {
        sel.innerHTML = '<option value="">New conversation…</option>' +
          chatState.conversations.map(function (c) {
            return '<option value="' + escHtml(c.id) + '">' + escHtml(c.title || ('Thread ' + String(c.id).slice(0, 8))) + '</option>';
          }).join('');
        sel.value = chatState.activeConvId || '';
      }
    } catch (_) {}
  };
