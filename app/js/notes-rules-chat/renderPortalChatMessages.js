function renderPortalChatMessages() {
    var box = document.getElementById('zeb-chat-messages');
    if (!box) return;
    if (!chatState.messages.length) {
      box.innerHTML = '<div style="margin:auto 0;">' +
        '<h3 style="font-size:15.5px;margin-bottom:6px;">Ask about your books or rules</h3>' +
        '<p style="margin:0;font-size:13px;color:var(--muted);">Threads persist automatically to your account.</p>' +
        '<div class="zeb-chat-starters">' +
          (function () {
            var nCount = (window._zebNotesState && window._zebNotesState.openCount) || 0;
            var notesBadge = nCount > 0
              ? '<span class="badge badge-blue">' + nCount + ' waiting</span>'
              : '<span class="badge badge-slate">Queue</span>';
            var items = [
              { label: 'Read my notes', badge: notesBadge, sub: 'Work through your review notes one by one', send: 'Read my notes', featured: true },
              { label: 'Summarize what needs review', sub: 'Exact review count and top vendor groups', send: 'Summarize what needs review' },
              { label: 'Show top uncategorized vendors', sub: 'Highest-volume vendors still needing a rule', send: 'Show top uncategorized vendors' },
              { label: 'Check my billing summary', sub: 'Current plan, usage, and billed periods', send: 'Check my billing summary' },
              { label: 'List my active vendor rules', sub: 'Your saved Schedule C and personal rules', send: 'List my active vendor rules' }
            ];
            return items.map(function (item) {
              return '<button type="button" class="zeb-chat-starter' + (item.featured ? ' zeb-chat-starter-featured' : '') + '" onclick="sendPortalChatText(\'' + escHtml(item.send).replace(/'/g, '&#39;') + '\')">' +
                '<span class="zeb-chat-starter-main">' +
                  '<span class="zeb-chat-starter-title">' + escHtml(item.label) + (item.badge || '') + '</span>' +
                  (item.sub ? '<span class="zeb-chat-starter-sub">' + escHtml(item.sub) + '</span>' : '') +
                '</span>' +
                '<span class="zeb-chat-starter-chev" aria-hidden="true">&#8250;</span>' +
              '</button>';
            }).join('');
          })() +
        '</div></div>';
      return;
    }
    function renderChatMarkdown(raw) {
      var safe = escHtml(raw == null ? '' : String(raw));
      safe = safe.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
      safe = safe.replace(/`([^`]+)`/g, '<code style="background:rgba(15,23,42,0.06);padding:1px 4px;border-radius:4px;font-size:12.5px;">$1</code>');
      safe = safe.replace(/(^|\s)_([^_\n]+)_(?=\s|[.,;:!?]|$)/g, '$1<em>$2</em>');
      return safe;
    }
    box.innerHTML = chatState.messages.map(function (m) {
      var cls = m.role === 'user' ? 'zeb-chat-msg zeb-chat-msg-user' : 'zeb-chat-msg zeb-chat-msg-asst';
      var body = m.role === 'user' ? escHtml(m.content) : renderChatMarkdown(m.content);
      return '<div class="' + cls + '">' + body + '</div>';
    }).join('') + (chatState.sending ? '<div class="zeb-chat-msg zeb-chat-msg-asst" style="opacity:0.7;">Thinking…</div>' : '');
    box.scrollTop = box.scrollHeight;
  }
