export interface ZebSession {
  access_token: string;
  refresh_token?: string;
  expires_at?: number;
  user?: {
    id?: string;
    email?: string;
  };
}

export interface ZebClient {
  id: string;
  email: string;
  full_name?: string | null;
  business_name?: string | null;
  billing_mode?: string | null;
}

export interface ZebJob {
  id: string;
  client_id: string;
  tax_year: number;
  cadence?: string | null;
  status: string;
  created_at?: string;
  updated_at?: string;
  metadata?: Record<string, unknown> | null;
}

export interface MeResponse {
  client: ZebClient;
  has_password: boolean;
  entitlement?: Record<string, unknown>;
  jobs: ZebJob[];
  connected_sources?: Array<Record<string, unknown>>;
}

export interface JobSummary {
  net_cents: number;
  total_txns: number;
  needs_review_count: number;
}

export interface JobDetailResponse {
  job: ZebJob;
  accounts: Array<Record<string, unknown>>;
  summary: JobSummary;
  files: Array<{
    source_file: string;
    rows_count: number;
    uploaded_at: string;
  }>;
  categories: string[];
}

export interface ZebTransaction {
  id: string;
  job_id: string;
  txn_date: string;
  description: string;
  vendor_norm?: string | null;
  amount_cents: number;
  schedule_c_category?: string | null;
  is_transfer?: boolean;
  needs_review?: boolean;
  categorized_by?: string | null;
  source_file?: string | null;
}

/* GET /api/rules/my & POST /api/rules/my */
export interface VendorRule {
  id: string;
  vendor_norm: string;
  schedule_c_category: string;
  scope_type: string;
  date_from?: string | null;
  date_to?: string | null;
  city_filter?: string | null;
  state_filter?: string | null;
  travel_window_name?: string | null;
  tx_tag?: string | null;
  priority: number;
  apply_all_accounts: boolean;
  source?: string | null;
  created_at: string;
}

export interface CategorizationParams {
  home_city?: string | null;
  home_state?: string | null;
  travel_windows?: Array<Record<string, unknown>> | null;
  confidence_threshold?: number | null;
}

export interface MyRulesResponse {
  client_id: string;
  count: number;
  rules: VendorRule[];
  categorization_params: CategorizationParams;
}

export interface CreateMyRuleRequest {
  vendor_norm: string;
  schedule_c_category: string;
  category?: string;
  scope_type?: string;
  apply_all_accounts?: boolean;
  apply_now?: boolean;
  job_id?: string | null;
}

export interface CreateMyRuleResponse {
  ok?: boolean;
  id?: string;
  rule_id?: string;
  rule?: VendorRule;
  rows_cleared?: number;
  updated_rows?: number;
  matched_rows?: number;
  applied_count?: number;
}

export interface DeleteRuleResponse {
  ok: boolean;
  deleted_id: string;
  deleted: Partial<VendorRule>;
}

/* GET /api/review/clusters */
export interface ReviewClusterSample {
  description?: string;
  txn_date?: string;
  amount_cents?: number;
}

export interface ReviewClusterCategoryOption {
  category: string;
  confidence?: number | null;
  is_top_hint?: boolean;
}

export interface ReviewCluster {
  cluster_id?: string;
  vendor_norm: string;
  vendor?: string;
  txn_count: number;
  total_cents: number;
  date_min?: string | null;
  date_max?: string | null;
  first_date?: string | null;
  last_date?: string | null;
  sample_descriptions?: Array<string | ReviewClusterSample>;
  samples?: Array<string | ReviewClusterSample>;
  suggested_category?: string | null;
  top_hint?: string | null;
  decision_confidence?: number | null;
  confidence?: number | null;
  suggested_categories?: Array<string | ReviewClusterCategoryOption>;
  category_options?: Array<string | ReviewClusterCategoryOption>;
}

export interface ReviewClustersResponse {
  job_id?: string | null;
  clusters: ReviewCluster[];
  clusters_remaining?: number;
  total_clusters?: number;
  total_review_rows?: number;
  review_rows_remaining?: number;
}

/* GET /api/admin/global-rules */
export interface GlobalRailPattern {
  id: number | string;
  rail_name: string;
  pattern_type: string;
  pattern: string;
  tx_kind_default?: string | null;
  is_transfer_default?: boolean | null;
  strip_from_vendor?: boolean | null;
  priority: number;
  active: boolean;
  notes?: string | null;
  created_by?: string | null;
  updated_at?: string | null;
}

export interface GlobalVendorAlias {
  id: number | string;
  match_type: string;
  match_pattern: string;
  canonical_vendor: string;
  category_hint?: string | null;
  confidence?: number | null;
  priority: number;
  active: boolean;
  verified: boolean;
  notes?: string | null;
  created_by?: string | null;
  updated_at?: string | null;
}

export interface LearnedFormat {
  id: number | string;
  fingerprint: string;
  bank_name?: string | null;
  verified: boolean;
  verified_by?: string | null;
  verified_at?: string | null;
  sample_count?: number | null;
  sample_file?: string | null;
  parser_spec?: Record<string, unknown> | null;
  updated_at?: string | null;
}

export interface AliasConfidenceBands {
  high_85_plus: number;
  mid_72_84: number;
  low_50_71: number;
  under_50_or_null: number;
}

export interface OwnerGlobalRulesResponse {
  owner: string;
  counts: {
    global_rail_patterns: number;
    global_vendor_aliases: number;
    learned_formats: number;
  };
  alias_confidence_bands: AliasConfidenceBands;
  global_rail_patterns: GlobalRailPattern[];
  global_vendor_aliases: {
    total: number;
    limit: number;
    offset: number;
    items: GlobalVendorAlias[];
  };
  learned_formats: LearnedFormat[];
}

/* Portal Chat (/api/chat/*) */
export interface ChatConversation {
  id: string;
  client_id: string;
  job_id?: string | null;
  title?: string | null;
  status?: string | null;
  open_questions?: unknown;
  metadata?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface ChatMessageRow {
  id: number | string;
  role: 'user' | 'assistant';
  content: string;
  parts_json?: Array<{ type: string; text?: string }> | null;
  token_count?: number | null;
  created_at: string;
}

export interface ChatConversationsResponse {
  conversations: ChatConversation[];
}

export interface ChatConversationDetailResponse {
  conversation: ChatConversation;
  messages: ChatMessageRow[];
}

export interface ChatMessageSendResponse {
  ok: boolean;
  conversation_id: string;
  job_id?: string | null;
  model: string;
  reply: string;
  usage?: {
    requests?: number;
    input_tokens?: number;
    output_tokens?: number;
    cache_read_tokens?: number;
    cache_write_tokens?: number;
  };
  compaction?: {
    compacted?: boolean;
    history_tokens_before?: number;
    history_tokens_after?: number;
  };
  message_count?: number;
}
