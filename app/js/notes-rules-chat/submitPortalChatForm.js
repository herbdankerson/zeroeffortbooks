window.submitPortalChatForm = function (e) {
    e.preventDefault();
    var inp = document.getElementById('zeb-chat-input');
    if (!inp) return;
    var txt = inp.value;
    inp.value = '';
    window.sendPortalChatText(txt);
  };
