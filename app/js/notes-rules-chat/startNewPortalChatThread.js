window.startNewPortalChatThread = function () {
    chatState.activeConvId = null;
    chatState.messages = [];
    var sel = document.getElementById('zeb-chat-thread-select');
    if (sel) sel.value = '';
    renderPortalChatMessages();
  };
