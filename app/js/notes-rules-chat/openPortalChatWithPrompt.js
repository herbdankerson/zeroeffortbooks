window.openPortalChatWithPrompt = function (text, autoSend) {
    window.togglePortalChat(true);
    if (autoSend) {
      window.sendPortalChatText(text);
    } else {
      var inp = document.getElementById('zeb-chat-input');
      if (inp) {
        inp.value = text;
        inp.focus();
        inp.setSelectionRange(inp.value.length, inp.value.length);
      }
    }
  };
