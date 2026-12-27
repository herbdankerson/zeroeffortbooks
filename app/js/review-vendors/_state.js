let reviewViewMode = 'grouped';

let currentVendorGroups = [];

let currentVendorLocations = [];

let _zoomTxnId = null;

let _zoomPageNum = 1;

const ZEB_TX_TAGS = ['Business', 'Personal', 'Transfer / Repayment', 'Ignore / Temp Hold'];

const ZEB_KIND_LABELS = {
    temp_auth_hold: 'Temp Auth Hold',
    repayment: 'Repayment',
    p2p_transfer: 'P2P Transfer',
    utility_bill: 'Utility Bill',
    purchase: 'Purchase'
  };
