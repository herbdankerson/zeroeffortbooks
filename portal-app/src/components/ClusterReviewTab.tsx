import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, MessageSquare, RefreshCw, Search, Sparkles } from 'lucide-react';
import { ApiError, createMyRule, fetchReviewClusters } from '../lib/api';
import type { ReviewCluster, ReviewClusterCategoryOption, ReviewClusterSample, ZebJob } from '../lib/types';

interface ClusterReviewTabProps {
  token: string;
  job: ZebJob | null;
  onPrefillChat: (draft: string) => void;
}

const FALLBACK_CATEGORIES = [
  'Supplies',
  'Office Expenses',
  'Meals',
  'Travel',
  'Personal / Non-Business',
];

function formatCurrency(cents: number): string {
  const dollars = cents / 100;
  return dollars.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatShortDate(iso?: string | null): string {
  if (!iso) return '';
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

function formatDateRange(cluster: ReviewCluster): string {
  const start = formatShortDate(cluster.date_min || cluster.first_date);
  const end = formatShortDate(cluster.date_max || cluster.last_date);
  if (start && end && start !== end) return `${start} – ${end}`;
  return start || end || 'Dates unavailable';
}

function extractSamples(cluster: ReviewCluster): string[] {
  const raw = cluster.sample_descriptions || cluster.samples || [];
  return raw
    .slice(0, 2)
    .map((item: string | ReviewClusterSample) => {
      if (typeof item === 'string') return item.trim();
      const desc = (item.description || '').trim();
      if (!desc) return '';
      if (item.amount_cents != null) {
        return `${desc} (${formatCurrency(item.amount_cents)})`;
      }
      return desc;
    })
    .filter(Boolean);
}

function buildCategoryButtons(cluster: ReviewCluster): {
  topHint: string | null;
  options: string[];
} {
  const rawList = cluster.suggested_categories || cluster.category_options || [];
  const normalized: string[] = [];
  let explicitTop: string | null =
    (cluster.suggested_category || cluster.top_hint || '').trim() || null;

  for (const entry of rawList) {
    if (typeof entry === 'string') {
      const c = entry.trim();
      if (c && !normalized.includes(c)) normalized.push(c);
    } else if (entry && typeof entry === 'object') {
      const opt = entry as ReviewClusterCategoryOption;
      const c = (opt.category || '').trim();
      if (opt.is_top_hint && c && !explicitTop) explicitTop = c;
      if (c && !normalized.includes(c)) normalized.push(c);
    }
  }

  if (!explicitTop && normalized.length > 0) {
    explicitTop = normalized[0];
  }

  const ordered: string[] = [];
  if (explicitTop) ordered.push(explicitTop);
  for (const c of normalized) {
    if (!ordered.includes(c)) ordered.push(c);
  }
  for (const fb of FALLBACK_CATEGORIES) {
    if (ordered.length >= 5) break;
    if (!ordered.includes(fb)) ordered.push(fb);
  }

  return { topHint: explicitTop, options: ordered.slice(0, 5) };
}

export const ClusterReviewTab: React.FC<ClusterReviewTabProps> = ({
  token,
  job,
  onPrefillChat,
}) => {
  const [clusters, setClusters] = useState<ReviewCluster[]>([]);
  const [clustersRemaining, setClustersRemaining] = useState(0);
  const [reviewRowsRemaining, setReviewRowsRemaining] = useState(0);
  const [initialClusters, setInitialClusters] = useState(0);
  const [clearedThisSession, setClearedThisSession] = useState(0);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [savingVendor, setSavingVendor] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<{
    vendor: string;
    category: string;
    rowsCleared: number;
  } | null>(null);

  const loadClusters = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetchReviewClusters(token, {
        jobId: job?.id || null,
        limit: 25,
      });
      const list = resp.clusters || [];
      const remClusters = resp.clusters_remaining ?? resp.total_clusters ?? list.length;
      const remRows =
        resp.review_rows_remaining ??
        resp.total_review_rows ??
        list.reduce((sum, c) => sum + Number(c.txn_count || 0), 0);

      setClusters(list);
      setClustersRemaining(remClusters);
      setReviewRowsRemaining(remRows);
      setInitialClusters((prev) => (prev === 0 ? remClusters : Math.max(prev, remClusters)));
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Unable to load review clusters.');
    } finally {
      setLoading(false);
    }
  }, [token, job?.id]);

  useEffect(() => {
    setInitialClusters(0);
    setClearedThisSession(0);
    setConfirmation(null);
    void loadClusters();
  }, [loadClusters]);

  const filteredClusters = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return clusters;
    return clusters.filter((c) => {
      const vendor = (c.vendor_norm || c.vendor || '').toLowerCase();
      const samples = extractSamples(c).join(' ').toLowerCase();
      const hint = (c.suggested_category || c.top_hint || '').toLowerCase();
      return vendor.includes(q) || samples.includes(q) || hint.includes(q);
    });
  }, [clusters, search]);

  async function handleQuickAssign(cluster: ReviewCluster, category: string) {
    const vendorName = (cluster.vendor_norm || cluster.vendor || '').trim();
    if (!vendorName || savingVendor) return;

    setSavingVendor(vendorName);
    setError(null);
    try {
      const resp = await createMyRule(token, {
        vendor_norm: vendorName,
        schedule_c_category: category,
        scope_type: 'all',
        apply_all_accounts: true,
        apply_now: true,
        job_id: job?.id || null,
      });

      const clearedCount =
        resp.rows_cleared ??
        resp.updated_rows ??
        resp.matched_rows ??
        resp.applied_count ??
        Number(cluster.txn_count || 0);

      setClusters((prev) =>
        prev.filter((item) => (item.vendor_norm || item.vendor) !== vendorName),
      );
      setClustersRemaining((prev) => Math.max(0, prev - 1));
      setReviewRowsRemaining((prev) => Math.max(0, prev - clearedCount));
      setClearedThisSession((prev) => prev + clearedCount);
      setConfirmation({
        vendor: vendorName,
        category,
        rowsCleared: clearedCount,
      });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.detail
          : `Could not save rule for ${vendorName}.`,
      );
    } finally {
      setSavingVendor(null);
    }
  }

  const progressPct =
    initialClusters > 0
      ? Math.min(100, Math.round(((initialClusters - clustersRemaining) / initialClusters) * 100))
      : 0;

  return (
    <section aria-labelledby="cluster-review-heading">
      <div className="zeb-page-header">
        <div>
          <h1 id="cluster-review-heading" className="zeb-page-title">
            Review Queue{job ? ` — Tax Year ${job.tax_year}` : ''}
          </h1>
          <p className="zeb-page-subtitle">
            Approve repeated vendors in one tap to save a reusable rule and clear matching rows
            immediately. Use Ask / Split only when a vendor needs custom conditions.
          </p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => void loadClusters()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="zeb-cluster-progress" aria-label="Review queue progress">
        <div className="zeb-cluster-progress-stats">
          <div>
            <span className="zeb-cluster-stat-num num">{clustersRemaining.toLocaleString()}</span>
            <span className="zeb-cluster-stat-label">
              {clustersRemaining === 1 ? 'cluster remaining' : 'clusters remaining'}
            </span>
          </div>
          <div className="zeb-cluster-stat-divider" aria-hidden="true" />
          <div>
            <span className="zeb-cluster-stat-num num">{reviewRowsRemaining.toLocaleString()}</span>
            <span className="zeb-cluster-stat-label">
              {reviewRowsRemaining === 1 ? 'review row left' : 'review rows left'}
            </span>
          </div>
          {clearedThisSession > 0 && (
            <>
              <div className="zeb-cluster-stat-divider" aria-hidden="true" />
              <span className="badge badge-blue num">
                <Check size={12} />
                {clearedThisSession.toLocaleString()} cleared this session
              </span>
            </>
          )}
        </div>
        <div className="zeb-progress-track" role="progressbar" aria-valuenow={progressPct} aria-valuemin={0} aria-valuemax={100}>
          <div className="zeb-progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>

      {confirmation && (
        <div className="zeb-notice" role="status">
          <Check size={16} style={{ flexShrink: 0, marginTop: 2, color: '#1D5BFF' }} />
          <div style={{ fontSize: 13 }}>
            Saved rule for <strong>{confirmation.vendor}</strong> &rarr;{' '}
            <strong>{confirmation.category}</strong> —{' '}
            <span className="num">
              {confirmation.rowsCleared.toLocaleString()}{' '}
              {confirmation.rowsCleared === 1 ? 'row' : 'rows'} cleared
            </span>
            .
          </div>
        </div>
      )}

      {error && (
        <div className="zeb-notice zeb-notice-navy" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="zeb-toolbar">
        <div className="zeb-search-wrap">
          <Search size={15} className="zeb-search-icon" />
          <input
            type="search"
            className="zeb-input zeb-input-search"
            placeholder="Filter vendor clusters or sample descriptions…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Filter review clusters"
          />
        </div>
        <span className="badge badge-outline num" style={{ marginLeft: 'auto' }}>
          Showing {filteredClusters.length} of {clusters.length} loaded
        </span>
      </div>

      {loading ? (
        <div className="zeb-empty">
          <p>Loading vendor review clusters…</p>
        </div>
      ) : filteredClusters.length === 0 ? (
        <div className="zeb-empty">
          <h3>
            {clusters.length === 0 ? 'All review clusters cleared' : 'No clusters match your filter'}
          </h3>
          <p>
            {clusters.length === 0
              ? 'No uncategorized vendor clusters remain for this view. Check Summary & Export when ready.'
              : 'Clear your search filter to see the remaining vendor clusters.'}
          </p>
          {clusters.length > 0 && (
            <button type="button" className="btn" onClick={() => setSearch('')}>
              Reset filter
            </button>
          )}
        </div>
      ) : (
        <div className="zeb-cluster-grid">
          {filteredClusters.map((cluster) => {
            const vendorName = (cluster.vendor_norm || cluster.vendor || 'Unknown vendor').trim();
            const samples = extractSamples(cluster);
            const { topHint, options } = buildCategoryButtons(cluster);
            const isSaving = savingVendor === vendorName;
            const confidence = cluster.decision_confidence ?? cluster.confidence;

            return (
              <article key={cluster.cluster_id || vendorName} className="zeb-cluster-card">
                <div className="zeb-cluster-card-head">
                  <div style={{ minWidth: 0 }}>
                    <h2 className="zeb-cluster-vendor">{vendorName}</h2>
                    <div className="zeb-cluster-meta">
                      <span className="badge badge-outline num">
                        {Number(cluster.txn_count || 0).toLocaleString()}{' '}
                        {Number(cluster.txn_count) === 1 ? 'txn' : 'txns'}
                      </span>
                      <span className="zeb-cluster-dates">{formatDateRange(cluster)}</span>
                    </div>
                  </div>
                  <div className="zeb-cluster-amount mono">
                    {formatCurrency(Number(cluster.total_cents || 0))}
                  </div>
                </div>

                {samples.length > 0 && (
                  <ul className="zeb-cluster-samples" aria-label="Sample descriptions">
                    {samples.map((s, idx) => (
                      <li key={idx} className="mono">
                        {s}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="zeb-cluster-actions">
                  <div className="zeb-cluster-btn-row">
                    {options.map((cat) => {
                      const isTop = Boolean(topHint && cat === topHint);
                      return (
                        <button
                          key={cat}
                          type="button"
                          disabled={Boolean(savingVendor)}
                          className={
                            isTop
                              ? 'btn btn-primary btn-sm zeb-cluster-cat-btn'
                              : 'btn btn-sm zeb-cluster-cat-btn'
                          }
                          onClick={() => void handleQuickAssign(cluster, cat)}
                          title={
                            isTop && confidence != null
                              ? `Top suggestion (${Math.round(confidence * 100)}% confidence)`
                              : `Save rule: ${vendorName} → ${cat}`
                          }
                        >
                          {isTop && <Sparkles size={13} />}
                          <span>{isSaving && isTop ? 'Saving…' : cat}</span>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    className="btn btn-ghost btn-sm zeb-cluster-ask-btn"
                    disabled={Boolean(savingVendor)}
                    onClick={() =>
                      onPrefillChat(
                        `For vendor "${vendorName}" (${cluster.txn_count} txns, ${formatCurrency(Number(cluster.total_cents || 0))}): `,
                      )
                    }
                    title="Open assistant with this vendor pre-filled for custom splits or exceptions"
                  >
                    <MessageSquare size={13} />
                    Ask / Split
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
