const AUTH_BASE = 'https://auth.zeroeffortbooks.com';

const API_BASE = 'https://api.zeroeffortbooks.com';

let LEGAL_VERSION = (window.ZEB_CONFIG && window.ZEB_CONFIG.terms && window.ZEB_CONFIG.terms.effective_date) || '2026-12-26';

const AUTH_STORAGE_KEY = 'zeb_gotrue_v1';

let _authLastCallbackEvent = null;

let authMode = 'signin';

let demoMode = false;

let activeSession = null;

let clientProfile = null;

let clientEntitlement = { plan_tier: 'free', subscription_status: 'none', active: false, coverage_start: null, coverage_end: null, monthly_statement_limit: 0, statements_used: 0 };

const cropBlobCache = {};

let jobsList = [];

let connectedSources = [];

let currentJobId = null;

let currentJobData = null;

let currentTxns = [];

let onlyReview = true;

const DEFAULT_CATEGORIES = [
    'Gross Receipts & Sales',
    'Returns & Allowances',
    'Cost of Goods Sold',
    'Other Income',
    'Advertising',
    'Car & Truck Expenses',
    'Commissions & Fees',
    'Contract Labor (1099-NEC)',
    'Depletion',
    'Depreciation & Section 179',
    'Employee Benefit Programs',
    'Insurance',
    'Interest - Mortgage',
    'Interest - Other',
    'Interest',
    'Legal & Professional',
    'Office Expenses',
    'Pension & Profit-Sharing',
    'Rent/Lease - Vehicles & Equipment',
    'Rent/Lease - Other Property',
    'Rent or Lease',
    'Repairs & Maintenance',
    'Supplies & Materials',
    'Taxes & Licenses',
    'Travel',
    'Meals (50%)',
    'Utilities',
    'Wages',
    'Other Expenses',
    'Business Use of Home',
    'Software & Subscriptions',
    'Bank & Merchant Fees',
    'Owner Draw / Personal',
    'Inter-Account Transfer',
    'Uncategorized'
  ];

let pendingConfirmEmail = '';

let resendCooldownTimer = null;

let _gisLoaded = false;

let _pickerApiLoaded = false;

let _driveCfgCache = null;

const VALID_PORTAL_TABS = ['overview','uploads','review','vendors','exports','billing','account','mcp','my-rules','global-rules'];

const VALID_BILLING_PLANS = ['payg','annual'];

const ZEB_TARGET_TAB_KEY = 'zeb_target_tab';

const ZEB_TARGET_PLAN_KEY = 'zeb_target_plan';

let _jobEventSource = null;

let _jobStreamId = null;

let _jobStreamErrors = 0;

let _jobStreamRefreshTimer = null;

let _jobFallbackTimer = null;

const _uploadRowsByFile = {};
