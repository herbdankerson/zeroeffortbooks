function _authPopCallbackEvent() {
      const ev = _authLastCallbackEvent;
      _authLastCallbackEvent = null;
      return ev;
    }
