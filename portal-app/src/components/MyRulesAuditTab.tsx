import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, RefreshCw, Search, Trash2 } from 'lucide-react';
import { ApiError, deleteMyRule, fetchMyRules } from '../lib/api';
import type { CategorizationParams, VendorRule } from '../lib/types';

interface MyRulesAuditTabProps {
  token: string;
  onOpenChatWithPrompt?: (prompt: string) => void;
}

const SCOPE_LABELS: Record<string, string> = {
  all: 'All transactions',
  date_range: 'Date range',
  in_city: 'In city',
  outside_city: 'Outside city',
  in_state: 'In state',
  outside_state: 'Outside state',
  travel_window: 'Travel window',
};

function formatScopeDetails(rule: VendorRule): string {
  const parts: string[] = [];
  if (rule.date_from || rule.date_to) {
    parts.push(`${rule.date_from || '…'} to ${rule.date_to || '…'}`);
  }
  if (rule.city_filter) parts.push(`City: ${rule.city_filter}`);
  if (rule.state_filter) parts.push(`State: ${rule.state_filter}`);
  if (rule.travel_window_name) parts.push(`Trip: ${rule.travel_window_name}`);
  if (rule.tx_tag) parts.push(`Tag: ${rule.tx_tag}`);
  if (rule.apply_all_accounts) parts.push('All accounts');
  return parts.join(' · ');
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const MyRulesAuditTab: React.FC<MyRulesAuditTabProps> = ({
  token,
  onOpenChatWithPrompt,
}) => {
  const [rules, setRules] = useState<VendorRule[]>([]);
  const [params, setParams] = useState<CategorizationParams | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<string>('all_scopes');
  const [categoryFilter, setCategoryFilter] = useState<string>('all_categories');

  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const loadRules = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyRules(token);
      setRules(data.rules || []);
      setParams(data.categorization_params || null);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.detail);
      } else {
        setError('Could not load your vendor rules.');
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadRules();
  }, [loadRules]);

  const categories = useMemo(() => {
    const set = new Set<string>();
    rules.forEach((r) => {
      if (r.schedule_c_category) set.add(r.schedule_c_category);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rules]);

  const scopes = useMemo(() => {
    const set = new Set<string>();
    rules.forEach((r) => {
      if (r.scope_type) set.add(r.scope_type);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [rules]);

  const filteredRules = useMemo(() => {
    const q = search.trim().toLowerCase();
    return rules.filter((r) => {
      if (scopeFilter !== 'all_scopes' && r.scope_type !== scopeFilter) return false;
      if (categoryFilter !== 'all_categories' && r.schedule_c_category !== categoryFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = [
        r.vendor_norm,
        r.schedule_c_category,
        r.scope_type,
        r.city_filter,
        r.state_filter,
        r.travel_window_name,
        r.tx_tag,
        r.source,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [rules, search, scopeFilter, categoryFilter]);

  async function handleConfirmDelete(rule: VendorRule) {
    setDeletingId(rule.id);
    setError(null);
    setStatusMessage(null);
    try {
      await deleteMyRule(token, rule.id);
      setRules((prev) => prev.filter((item) => item.id !== rule.id));
      setConfirmingId(null);
      setStatusMessage(`Deleted rule for "${rule.vendor_norm}".`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Failed to delete rule.');
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <section aria-labelledby="my-rules-heading">
      <div className="topbar">
        <div>
          <h1 id="my-rules-heading">My Vendor Rules</h1>
          <p>
            Audit your saved sorting rules and remove any that no longer apply. New rules are
            created via Review Queue cards, the portal assistant, or your connected AI client.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {onOpenChatWithPrompt && (
            <button
              type="button"
              className="btn btn-blue btn-sm"
              onClick={() =>
                onOpenChatWithPrompt('Help me create a new vendor categorization rule.')
              }
            >
              <MessageSquare size={15} />
              Add rule in chat
            </button>
          )}
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => void loadRules()}
            disabled={loading}
          >
            <RefreshCw size={15} />
            Refresh
          </button>
        </div>
      </div>

      {params && (params.home_city || params.home_state || params.confidence_threshold != null) && (
        <div className="kpi-grid">
          <div className="card">
            <div className="kpi-label">Active rules</div>
            <div className="kpi-val num">{rules.length}</div>
          </div>
          <div className="card">
            <div className="kpi-label">Home location</div>
            <div className="kpi-val" style={{ fontSize: 18 }}>
              {[params.home_city, params.home_state].filter(Boolean).join(', ') || 'Not set'}
            </div>
          </div>
          <div className="card">
            <div className="kpi-label">Confidence threshold</div>
            <div className="kpi-val mono" style={{ fontSize: 18 }}>
              {params.confidence_threshold != null
                ? `${Math.round(Number(params.confidence_threshold) * 100)}%`
                : 'Default'}
            </div>
          </div>
        </div>
      )}

      {statusMessage && (
        <div className="alert alert-blue" role="status">
          <span>{statusMessage}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-err" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="zeb-toolbar">
        <div className="zeb-search-wrap">
          <Search size={15} className="zeb-search-icon" />
          <input
            type="search"
            className="zeb-input zeb-input-search"
            placeholder="Search vendor, category, city, or tag…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search my vendor rules"
          />
        </div>

        <select
          className="zeb-select"
          value={scopeFilter}
          onChange={(e) => setScopeFilter(e.target.value)}
          aria-label="Filter by rule scope"
        >
          <option value="all_scopes">All scopes</option>
          {scopes.map((s) => (
            <option key={s} value={s}>
              {SCOPE_LABELS[s] || s}
            </option>
          ))}
        </select>

        <select
          className="zeb-select"
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          aria-label="Filter by Schedule C category"
        >
          <option value="all_categories">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <span className="badge badge-slate num" style={{ marginLeft: 'auto' }}>
          Showing {filteredRules.length} of {rules.length}
        </span>
      </div>

      {loading ? (
        <div className="zeb-empty">
          <p>Loading your vendor rules…</p>
        </div>
      ) : filteredRules.length === 0 ? (
        <div className="zeb-empty">
          <h3>{rules.length === 0 ? 'No vendor rules saved yet' : 'No rules match your filter'}</h3>
          <p>
            {rules.length === 0
              ? 'Approve a vendor in Review Queue or ask the assistant to save a rule across your accounts.'
              : 'Clear your search or filter selections to see all saved rules.'}
          </p>
          {rules.length > 0 && (
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setSearch('');
                setScopeFilter('all_scopes');
                setCategoryFilter('all_categories');
              }}
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <div className="table-wrap">
            <table className="zeb-table">
              <thead>
                <tr>
                  <th>Vendor match</th>
                  <th>Scope</th>
                  <th>Assigned Schedule C category</th>
                  <th>Created</th>
                  <th className="align-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRules.map((rule) => {
                  const details = formatScopeDetails(rule);
                  const isConfirming = confirmingId === rule.id;
                  const isDeleting = deletingId === rule.id;
                  return (
                    <tr key={rule.id}>
                      <td>
                        <div style={{ fontWeight: 600, color: 'var(--navy)' }}>
                          {rule.vendor_norm}
                        </div>
                        {rule.source && (
                          <div style={{ fontSize: 12, color: 'var(--light)' }}>
                            Source: {rule.source} · Priority {rule.priority}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-slate">
                          {SCOPE_LABELS[rule.scope_type] || rule.scope_type}
                        </span>
                        {details && (
                          <div style={{ fontSize: 12.5, color: 'var(--muted)', marginTop: 4 }}>
                            {details}
                          </div>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-blue">{rule.schedule_c_category}</span>
                      </td>
                      <td className="num" style={{ whiteSpace: 'nowrap', color: 'var(--muted)' }}>
                        {formatDate(rule.created_at)}
                      </td>
                      <td className="align-right" style={{ whiteSpace: 'nowrap' }}>
                        {isConfirming ? (
                          <span className="zeb-confirm-row">
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={isDeleting}
                              onClick={() => void handleConfirmDelete(rule)}
                            >
                              {isDeleting ? 'Deleting…' : 'Confirm delete'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-outline btn-sm"
                              disabled={isDeleting}
                              onClick={() => setConfirmingId(null)}
                            >
                              Cancel
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setConfirmingId(rule.id)}
                            aria-label={`Delete rule for ${rule.vendor_norm}`}
                          >
                            <Trash2 size={14} />
                            Delete
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
