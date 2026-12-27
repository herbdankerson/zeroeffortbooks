const ZEB_TOUR_STORAGE_KEY = 'zeb_onboarding_tour_completed';

const ZEB_TOUR_STEPS = [
    {
      tab: 'overview',
      selectors: ['#onboarding-card', '.kpi-grid'],
      title: 'Welcome to your bookkeeping workspace',
      body: 'Track net activity, extracted transactions, and balance tie-out at a glance. Everything stays strictly bookkeeping-only with AES-encrypted statement storage.'
    },
    {
      tab: 'uploads',
      selectors: ['#dropzone', '#cloud-import-row'],
      title: 'Upload PDFs, receipts, or cloud files',
      body: 'Drag and drop bank/card/Cash App PDFs or receipt photos (JPG, PNG, WebP, HEIC), or import straight from Google Drive Picker (drive.file) and Dropbox Chooser. Files are encrypted on arrival.'
    },
    {
      tab: 'billing',
      selectors: ['#pending-approvals', '#billing-plan-card'],
      title: 'Approve charges & manage your plan',
      body: 'Review stacked pending charges and click Approve with your own hand — AI assistants can never trigger billing changes. Switch between Pay-As-You-Go ($10 first / $6 repeat) and Annual ($59/account/yr).'
    },
    {
      tab: 'review',
      selectors: ['#txns-tbody select', '#panel-review .table-wrap'],
      title: 'Review categories & balance tie-out',
      body: 'Approve items, recategorize flagged vendors, and check running balance verification. Every vendor choice saves a merchant rule so future statements categorize automatically.'
    },
    {
      tab: 'review',
      selectors: ['#approve-format-btn', '#approve-all-ocr-btn'],
      title: 'Approve bank layouts & OCR lines',
      body: 'When a new bank layout appears, click Approve & Save Format so future uploads run with zero AI calls. Use Approve All OCR to clear checked receipt lines in one click.'
    },
    {
      tab: 'exports',
      selectors: ['#panel-exports .export-grid'],
      title: 'All 5 export formats + full JSON backup',
      body: 'Download Excel (.xlsx), QuickBooks (.qbo), CSV (.csv), TSV (.tsv), or structured JSON (.json), plus your Full Account Data Export (.json) right below — all consolidated on Exports.'
    },
    {
      tab: 'exports',
      selectors: ['#purge-btn'],
      title: 'Approve tax year & shred raw PDFs',
      body: 'Once your exports check out, cryptographically overwrite and permanently delete all encrypted PDFs stored in your vault for the selected tax year.'
    },
    {
      tab: 'mcp',
      selectors: ['#mcp-cloud-storage-card'],
      title: 'MCP, cloud pickers & local folder sync',
      body: 'Connect Google Drive or Dropbox, copy the hosted read-only Client MCP URL (mcp.zeroeffortbooks.com/mcp), view or revoke connected AI clients, sync an Approved Local Folder in-browser, or use WebMCP.'
    },
    {
      tab: 'account',
      selectors: ['#account-data-actions'],
      title: 'Danger Zone & Replay Tour',
      body: 'Destructive controls (shredding all PDFs or permanently deleting your account) stay isolated in the Danger Zone. Click Replay Tour in the top bar anytime to run this guide again.'
    }
  ];

let _tourActive = false;

let _tourIdx = 0;

let _tourPrevFocus = null;

let _tourRepositionTimer = null;
