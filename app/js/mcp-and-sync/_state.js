const ZEB_MCP_ENDPOINT = 'https://mcp.zeroeffortbooks.com/mcp';

const ZEB_IDB_NAME = 'zeb_local_sync';

const ZEB_IDB_STORE = 'folders';

const ZEB_IDB_KEY = 'approved_folder';

const ZEB_ALLOWED_SYNC_EXT = /\.(pdf|csv|jpg|jpeg|png|webp|heic)$/i;

let _mcpDemoConnections = [
    {
      id: 'demo-gemini-001',
      client_name: 'Gemini',
      client_id: 'demo-gemini-oauth-client',
      scopes: ['openid', 'email', 'profile'],
      connected_at: '2026-12-23T19:30:00Z',
      last_used_at: '2026-12-23T20:15:00Z',
      revoked_at: null,
      status: 'active'
    }
  ];

let _localSyncHandle = null;

let _localSyncFolderName = '';

let _localSyncEntries = [];
