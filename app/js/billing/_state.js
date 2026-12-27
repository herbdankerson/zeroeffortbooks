const _RECEIPT_EXT_RE = /\.(jpe?g|png|webp|heic|heif)$/i;

let _receiptsList = [];

let _pendingApprovals = [];

let _selectedPendingIds = new Set();

let _publicIntegrations = null;

let _dropboxScriptPromise = null;
