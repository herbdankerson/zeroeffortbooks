function hasModelContext() {
    if (typeof navigator === 'undefined' || !navigator.modelContext) return false;
    var mc = navigator.modelContext;
    return (typeof mc.registerTool === 'function' || typeof mc.provideContext === 'function');
  }
