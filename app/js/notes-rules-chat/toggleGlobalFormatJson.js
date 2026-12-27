window.toggleGlobalFormatJson = function (id) {
    grState.expandedFormats[id] = !grState.expandedFormats[id];
    window.renderOwnerGlobalRules();
  };
