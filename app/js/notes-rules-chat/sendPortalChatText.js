window.sendPortalChatText = async function (text) {
    var trimmed = String(text || '').trim();
    if (!trimmed || chatState.sending) return;
    var errEl = document.getElementById('zeb-chat-error');
    var btn = document.getElementById('zeb-chat-send-btn');
    if (errEl) errEl.classList.add('hidden');
    chatState.sending = true;
    if (btn) btn.disabled = true;
    chatState.messages.push({ role: 'user', content: trimmed });
    renderPortalChatMessages();
    try {
      var res = await apiFetch('/api/chat/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          conversation_id: chatState.activeConvId,
          job_id: (typeof currentJobId !== 'undefined' ? currentJobId : null)
        })
      });
      if (!res || !res.ok) {
        var msg = 'Unable to send message (' + (res ? res.status : '') + ')';
        try { var ej = await res.json(); if (ej && ej.detail) msg = ej.detail; } catch (_) {}
        throw new Error(msg);
      }
      var data = await res.json();
      chatState.activeConvId = data.conversation_id;
      chatState.messages.push({ role: 'assistant', content: data.reply || '' });
      var note = document.getElementById('zeb-chat-usage-note');
      if (note && data.usage) {
        var cr = data.usage.cache_read_tokens || 0;
        note.textContent = cr > 0 ? ('Persisted thread · ' + cr.toLocaleString() + ' cached tokens') : 'Persisted thread';
      }
      window.refreshPortalChatThreads();
    } catch (e) {
      chatState.messages.pop();
      if (errEl) { errEl.textContent = e.message || 'Unable to send message.'; errEl.classList.remove('hidden'); }
    } finally {
      chatState.sending = false;
      if (btn) btn.disabled = false;
      renderPortalChatMessages();
    }
  };
