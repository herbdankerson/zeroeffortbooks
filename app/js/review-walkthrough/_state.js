var _reviewWalkthroughStep = 1;
var REVIEW_WALKTHROUGH_STEPS = [
  { step: 1, title: 'Statements & Formats', desc: 'Verify detected bank templates and $0.00 balance checks before sorting.' },
  { step: 2, title: 'Home Base & Trips', desc: 'Confirm your home city/state and auto-detected travel windows first.' },
  { step: 3, title: 'Top Vendors', desc: 'Label recurring merchants once by dollar impact to auto-sort matching rows.' },
  { step: 4, title: 'P2P & Cash / ATM', desc: 'Separate Business vs. Personal P2P transfers, Cash Deposits, and ATM Withdrawals.' },
  { step: 5, title: 'Receipts & All Rows', desc: 'Match receipt photos and inspect individual OCR lines when needed.' }
];
