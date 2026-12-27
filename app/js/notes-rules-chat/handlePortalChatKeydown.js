window.handlePortalChatKeydown = function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      window.submitPortalChatForm(e);
    }
  };
