window.onSelectPortalChatThread = async function (convId) {
    if (!convId) { window.startNewPortalChatThread(); return; }
    var errEl = document.getElementById('zeb-chat-error');
    if (errEl) errEl.classList.add('hidden');
    try {
      var res = await apiFetch('/api/chat/conversations/' + encodeURIComponent(convId));
      if (!res || !res.ok) throw new Error('Could not load conversation.');
      var data = await res.json();
      chatState.activeConvId = data.conversation.id;
      chatState.messages = (data.messages || []).map(function (m) { return { role: m.role, content: m.content }; });
      renderPortalChatMessages();
    } catch (e) {
      if (errEl) { errEl.textContent = e.message || 'Unable to load thread.'; errEl.classList.remove('hidden'); }
    }
  };
