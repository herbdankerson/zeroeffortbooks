import { API_BASE } from './auth';
import type {
  ChatConversationDetailResponse,
  ChatConversationsResponse,
  ChatMessageSendResponse,
  CreateMyRuleRequest,
  CreateMyRuleResponse,
  DeleteRuleResponse,
  JobDetailResponse,
  MeResponse,
  MyRulesResponse,
  OwnerGlobalRulesResponse,
  ReviewClustersResponse,
  ZebTransaction,
} from './types';

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;

  constructor(status: number, detail: string) {
    super(detail || `HTTP ${status}`);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
  }
}

async function apiRequest<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const headers: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    ...(options.headers as Record<string, string> | undefined),
  };
  if (options.body && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    try {
      const errBody = await res.json();
      detail = String(errBody.detail || errBody.message || errBody.error || detail);
    } catch {
      // non-JSON error body
    }
    throw new ApiError(res.status, detail);
  }

  return (await res.json()) as T;
}

export function fetchMe(token: string): Promise<MeResponse> {
  return apiRequest<MeResponse>('/api/me', token);
}

export function fetchJobDetail(token: string, jobId: string): Promise<JobDetailResponse> {
  return apiRequest<JobDetailResponse>(`/api/jobs/${encodeURIComponent(jobId)}`, token);
}

export function fetchJobTransactions(
  token: string,
  jobId: string,
  onlyReview = false,
): Promise<{ transactions: ZebTransaction[] }> {
  const qs = onlyReview ? '?only_review=true' : '';
  return apiRequest<{ transactions: ZebTransaction[] }>(
    `/api/jobs/${encodeURIComponent(jobId)}/transactions${qs}`,
    token,
  );
}

export async function downloadJobExport(
  token: string,
  jobId: string,
  fmt: 'xlsx' | 'csv' | 'tsv' | 'qbo' | 'json',
): Promise<string> {
  const res = await fetch(
    `${API_BASE}/api/jobs/${encodeURIComponent(jobId)}/export/${encodeURIComponent(fmt)}`,
    {
      headers: { Authorization: `Bearer ${token}` },
    },
  );
  if (!res.ok) {
    let detail = `Export failed (${res.status})`;
    try {
      const errBody = await res.json();
      detail = String(errBody.detail || detail);
    } catch {
      // ignore
    }
    throw new ApiError(res.status, detail);
  }
  const blob = await res.blob();
  const disp = res.headers.get('Content-Disposition') || '';
  const match = disp.match(/filename="([^"]+)"/i);
  const filename = match?.[1] || `ZEB_Export.${fmt}`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  return filename;
}

/* Templated Cluster Review Cards (0 LLM tokens on 1-tap rule creation) */
export function fetchReviewClusters(
  token: string,
  params: { jobId?: string | null; limit?: number } = {},
): Promise<ReviewClustersResponse> {
  const qp = new URLSearchParams();
  if (params.jobId) qp.set('job_id', params.jobId);
  qp.set('limit', String(params.limit ?? 25));
  return apiRequest<ReviewClustersResponse>(`/api/review/clusters?${qp.toString()}`, token);
}

/* Standard User Rules Audit + 1-Tap Rule Creation */
export function fetchMyRules(token: string): Promise<MyRulesResponse> {
  return apiRequest<MyRulesResponse>('/api/rules/my', token);
}

export function createMyRule(
  token: string,
  payload: CreateMyRuleRequest,
): Promise<CreateMyRuleResponse> {
  return apiRequest<CreateMyRuleResponse>('/api/rules/my', token, {
    method: 'POST',
    body: JSON.stringify({
      scope_type: 'all',
      apply_all_accounts: true,
      apply_now: true,
      ...payload,
      category: payload.category || payload.schedule_c_category,
    }),
  });
}

export function deleteMyRule(token: string, ruleId: string): Promise<DeleteRuleResponse> {
  return apiRequest<DeleteRuleResponse>(`/api/rules/my/${encodeURIComponent(ruleId)}`, token, {
    method: 'DELETE',
  });
}

/* Owner-Only Global Rules Audit */
export function fetchOwnerGlobalRules(
  token: string,
  params: { search?: string; limit?: number; offset?: number } = {},
): Promise<OwnerGlobalRulesResponse> {
  const qp = new URLSearchParams();
  if (params.search && params.search.trim()) qp.set('search', params.search.trim());
  if (params.limit != null) qp.set('limit', String(params.limit));
  if (params.offset != null) qp.set('offset', String(params.offset));
  const suffix = qp.toString() ? `?${qp.toString()}` : '';
  return apiRequest<OwnerGlobalRulesResponse>(`/api/admin/global-rules${suffix}`, token);
}

/* Portal Chat (strictly portal backend — zero MCP URLs or API keys in browser) */
export function listChatConversations(
  token: string,
  jobId?: string | null,
): Promise<ChatConversationsResponse> {
  const qs = jobId ? `?job_id=${encodeURIComponent(jobId)}` : '';
  return apiRequest<ChatConversationsResponse>(`/api/chat/conversations${qs}`, token);
}

export function getChatConversation(
  token: string,
  conversationId: string,
): Promise<ChatConversationDetailResponse> {
  return apiRequest<ChatConversationDetailResponse>(
    `/api/chat/conversations/${encodeURIComponent(conversationId)}`,
    token,
  );
}

export function sendChatMessage(
  token: string,
  payload: { message: string; conversation_id?: string | null; job_id?: string | null },
): Promise<ChatMessageSendResponse> {
  return apiRequest<ChatMessageSendResponse>('/api/chat/messages', token, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}
