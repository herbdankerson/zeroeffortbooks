function registerTools() {
    var apiUsed = 'none';
    var registeredCount = 0;

    try {
      var mc = (typeof navigator !== 'undefined') ? navigator.modelContext : null;
      if (mc && typeof mc.registerTool === 'function') {
        apiUsed = 'registerTool';
        for (var i = 0; i < TOOLS.length; i++) {
          mc.registerTool(TOOLS[i]);
          registeredCount += 1;
        }
      } else if (mc && typeof mc.provideContext === 'function') {
        apiUsed = 'provideContext';
        mc.provideContext({ tools: TOOLS });
        registeredCount = TOOLS.length;
      }
    } catch (_) {
      // Progressive enhancement: silently ignore unsupported or failed registrations.
    }

    try {
      window.zebWebMCP = Object.freeze({
        supported: apiUsed !== 'none',
        api: apiUsed,
        registered: registeredCount,
        tools: TOOLS.map(function (t) { return t.name; })
      });
    } catch (_) {}
  }
