window._zebNotesState = { notes: [], openCount: 0, loaded: false };

var mrState = { rules: [], params: null, confirmingId: null, deletingId: null };

var grState = { data: null, subTab: 'aliases', band: 'all', expandedFormats: {} };

var chatState = { open: false, conversations: [], activeConvId: null, messages: [], sending: false };

var CHAT_STARTERS = [
    'Summarize what needs review',
    'Show top uncategorized vendors',
    'Check my billing summary',
    'List my active vendor rules'
  ];
