import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Lock, RefreshCw, Search, Shield } from 'lucide-react';
import { ApiError, fetchOwnerGlobalRules } from '../lib/api';
import type { GlobalVendorAlias, OwnerGlobalRulesResponse } from '../lib/types';

interface OwnerGlobalRulesTabProps {
  token: string;
}

type AuditSubTab = 'rails' | 'aliases' | 'formats';
type ConfidenceBand = 'all' | 'high' | 'mid' | 'low' | 'under50';

function matchesConfidenceBand(alias: GlobalVendorAlias, band: ConfidenceBand): boolean {
  if (band === 'all') return true;
  const c = alias.confidence;
  if (band === 'under50') return c == null || c < 0.5;
  if (c == null) return false;
  if (band === 'high') return c >= 0.85;
  if (band === 'mid') return c >= 0.72 && c < 0.85;
  if (band === 'low') return c >= 0.5 && c < 0.72;
  return true;
}

function formatDate(iso?: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export const OwnerGlobalRulesTab: React.FC<OwnerGlobalRulesTabProps> = ({ token }) => {
  const [data, setData] = useState<OwnerGlobalRulesResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [subTab, setSubTab] = useState<AuditSubTab>('aliases');
  const [search, setSearch] = useState('');
  const [confidenceBand, setConfidenceBand] = useState<ConfidenceBand>('all');
  const [onlyVerifiedFormats, setOnlyVerifiedFormats] = useState<'all' | 'verified' | 'unverified'>(
    'all',
  );
  const [expandedFormatIds, setExpandedFormatIds] = useState<Record<string, boolean>>({});

  const loadGlobalRules = useCallback(async () => {
    setLoading(true);
    setError(null);
    setForbidden(false);
    try {
      const resp = await fetchOwnerGlobalRules(token, { limit: 1000, offset: 0 });
      setData(resp);
    } catch (err) {
      if (err instanceof ApiError && err.status === 403) {
        setForbidden(true);
      } else {
        setError(err instanceof ApiError ? err.detail : 'Unable to load global rules audit.');
      }
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadGlobalRules();
  }, [loadGlobalRules]);

  const filteredRails = useMemo(() => {
    const rows = data?.global_rail_patterns || [];
    const q = search.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) =>
      [r.rail_name, r.pattern_type, r.pattern, r.tx_kind_default, r.notes]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q),
    );
  }, [data, search]);

  const filteredAliases = useMemo(() => {
    const rows = data?.global_vendor_aliases?.items || [];
    const q = search.trim().toLowerCase();
    return rows.filter((a) => {
      if (!matchesConfidenceBand(a, confidenceBand)) return false;
      if (!q) return true;
      return [a.canonical_vendor, a.match_pattern, a.match_type, a.category_hint, a.notes, a.created_by]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [data, search, confidenceBand]);

  const filteredFormats = useMemo(() => {
    const rows = data?.learned_formats || [];
    const q = search.trim().toLowerCase();
    return rows.filter((f) => {
      if (onlyVerifiedFormats === 'verified' && !f.verified) return false;
      if (onlyVerifiedFormats === 'unverified' && f.verified) return false;
      if (!q) return true;
      return [f.bank_name, f.fingerprint, f.sample_file, f.verified_by]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [data, search, onlyVerifiedFormats]);

  if (forbidden) {
    return (
      <section aria-labelledby="global-rules-forbidden">
        <div className="zeb-empty" role="alert">
          <div style={{ marginBottom: 10, color: 'var(--red)' }}>
            <Lock size={24} />
          </div>
          <h3 id="global-rules-forbidden">403 — Owner access required</h3>
          <p>
            Global backend recognizers are restricted to the ZeroEffortBooks owner account. Your
            signed-in account does not have permission to view this tab.
          </p>
        </div>
      </section>
    );
  }

  const bands = data?.alias_confidence_bands;

  return (
    <section aria-labelledby="global-rules-heading">
      <div className="topbar">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 id="global-rules-heading">Backend Global Rules Audit</h1>
            <span className="badge badge-navy">
              <Shield size={12} />
              Owner only
            </span>
          </div>
          <p>
            Read-only audit across shared rail patterns, global vendor aliases, and learned statement
            format parsers.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => void loadGlobalRules()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="alert alert-err" role="alert">
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="zeb-empty">
          <p>Loading backend global recognizers…</p>
        </div>
      ) : data ? (
        <>
          <div className="zeb-subtabs" role="tablist" aria-label="Global recognizer tables">
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'rails'}
              className={`zeb-subtab ${subTab === 'rails' ? 'active' : ''}`}
              onClick={() => {
                setSubTab('rails');
                setSearch('');
              }}
            >
              global_rail_patterns
              <span className="count num">{data.counts.global_rail_patterns}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'aliases'}
              className={`zeb-subtab ${subTab === 'aliases' ? 'active' : ''}`}
              onClick={() => {
                setSubTab('aliases');
                setSearch('');
              }}
            >
              global_vendor_aliases
              <span className="count num">{data.counts.global_vendor_aliases}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={subTab === 'formats'}
              className={`zeb-subtab ${subTab === 'formats' ? 'active' : ''}`}
              onClick={() => {
                setSubTab('formats');
                setSearch('');
              }}
            >
              learned_formats
              <span className="count num">{data.counts.learned_formats}</span>
            </button>
          </div>

          <div className="zeb-toolbar">
            <div className="zeb-search-wrap">
              <Search size={15} className="zeb-search-icon" />
              <input
                type="search"
                className="zeb-input zeb-input-search"
                placeholder={
                  subTab === 'rails'
                    ? 'Search rail name, pattern, or notes…'
                    : subTab === 'aliases'
                      ? 'Search canonical vendor, pattern, or category hint…'
                      : 'Search bank name, fingerprint, or sample file…'
                }
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                aria-label="Search global rules"
              />
            </div>

            {subTab === 'formats' && (
              <select
                className="zeb-select"
                value={onlyVerifiedFormats}
                onChange={(e) =>
                  setOnlyVerifiedFormats(e.target.value as 'all' | 'verified' | 'unverified')
                }
                aria-label="Filter by verification status"
              >
                <option value="all">All formats</option>
                <option value="verified">Verified only</option>
                <option value="unverified">Unverified only</option>
              </select>
            )}

            <span className="badge badge-slate num" style={{ marginLeft: 'auto' }}>
              {subTab === 'rails' && `${filteredRails.length} / ${data.counts.global_rail_patterns} rows`}
              {subTab === 'aliases' &&
                `${filteredAliases.length} / ${data.counts.global_vendor_aliases} rows`}
              {subTab === 'formats' && `${filteredFormats.length} / ${data.counts.learned_formats} rows`}
            </span>
          </div>

          {subTab === 'aliases' && (
            <div className="zeb-pill-group" role="group" aria-label="Filter by confidence band">
              <button
                type="button"
                className={`zeb-filter-pill ${confidenceBand === 'all' ? 'active' : ''}`}
                onClick={() => setConfidenceBand('all')}
              >
                All bands
                <span className="num">({data.counts.global_vendor_aliases})</span>
              </button>
              <button
                type="button"
                className={`zeb-filter-pill ${confidenceBand === 'high' ? 'active' : ''}`}
                onClick={() => setConfidenceBand('high')}
              >
                &gt;= 0.85
                <span className="num">({bands?.high_85_plus ?? 0})</span>
              </button>
              <button
                type="button"
                className={`zeb-filter-pill ${confidenceBand === 'mid' ? 'active' : ''}`}
                onClick={() => setConfidenceBand('mid')}
              >
                0.72 – 0.84
                <span className="num">({bands?.mid_72_84 ?? 0})</span>
              </button>
              <button
                type="button"
                className={`zeb-filter-pill ${confidenceBand === 'low' ? 'active' : ''}`}
                onClick={() => setConfidenceBand('low')}
              >
                0.50 – 0.71
                <span className="num">({bands?.low_50_71 ?? 0})</span>
              </button>
              <button
                type="button"
                className={`zeb-filter-pill ${confidenceBand === 'under50' ? 'active' : ''}`}
                onClick={() => setConfidenceBand('under50')}
              >
                &lt; 0.50 / null
                <span className="num">({bands?.under_50_or_null ?? 0})</span>
              </button>
            </div>
          )}

          {subTab === 'rails' && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-wrap">
                <table className="zeb-table">
                  <thead>
                    <tr>
                      <th>Rail</th>
                      <th>Type &amp; pattern</th>
                      <th>Defaults</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Notes</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRails.map((row) => (
                      <tr key={String(row.id)}>
                        <td style={{ fontWeight: 600, color: 'var(--navy)' }}>{row.rail_name}</td>
                        <td>
                          <span className="badge badge-slate" style={{ marginRight: 6 }}>
                            {row.pattern_type}
                          </span>
                          <code className="mono" style={{ fontSize: 12 }}>
                            {row.pattern}
                          </code>
                        </td>
                        <td>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                            {row.tx_kind_default && (
                              <span className="badge badge-blue">{row.tx_kind_default}</span>
                            )}
                            {row.is_transfer_default && (
                              <span className="badge badge-navy">Transfer</span>
                            )}
                            {row.strip_from_vendor && (
                              <span className="badge badge-slate">Strip</span>
                            )}
                          </div>
                        </td>
                        <td className="mono">{row.priority}</td>
                        <td>
                          <span className={`badge ${row.active ? 'badge-blue' : 'badge-slate'}`}>
                            {row.active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td style={{ fontSize: 13, color: 'var(--muted)' }}>{row.notes || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subTab === 'aliases' && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-wrap">
                <table className="zeb-table">
                  <thead>
                    <tr>
                      <th>Canonical vendor</th>
                      <th>Match pattern</th>
                      <th>Category hint</th>
                      <th className="align-right">Confidence</th>
                      <th>Status</th>
                      <th>Updated</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredAliases.map((row) => (
                      <tr key={String(row.id)}>
                        <td>
                          <div style={{ fontWeight: 600, color: 'var(--navy)' }}>
                            {row.canonical_vendor}
                          </div>
                          {row.created_by && (
                            <div style={{ fontSize: 11.5, color: 'var(--light)' }}>
                              {row.created_by}
                            </div>
                          )}
                        </td>
                        <td>
                          <span className="badge badge-slate" style={{ marginRight: 6 }}>
                            {row.match_type}
                          </span>
                          <code className="mono" style={{ fontSize: 12 }}>
                            {row.match_pattern}
                          </code>
                        </td>
                        <td>
                          {row.category_hint ? (
                            <span className="badge badge-blue">{row.category_hint}</span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="align-right mono">
                          {row.confidence != null ? Number(row.confidence).toFixed(2) : 'null'}
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            <span className={`badge ${row.verified ? 'badge-navy' : 'badge-amber'}`}>
                              {row.verified ? 'Verified' : 'Unverified'}
                            </span>
                            {!row.active && <span className="badge badge-slate">Inactive</span>}
                          </div>
                        </td>
                        <td className="num" style={{ whiteSpace: 'nowrap', color: 'var(--muted)' }}>
                          {formatDate(row.updated_at)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {subTab === 'formats' && (
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
              <div className="table-wrap">
                <table className="zeb-table">
                  <thead>
                    <tr>
                      <th>Bank / format</th>
                      <th>Fingerprint</th>
                      <th>Verification</th>
                      <th className="align-right">Samples</th>
                      <th>Updated</th>
                      <th>Parser spec</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredFormats.map((fmt) => {
                      const key = String(fmt.id);
                      const isOpen = Boolean(expandedFormatIds[key]);
                      return (
                        <React.Fragment key={key}>
                          <tr>
                            <td>
                              <div style={{ fontWeight: 600, color: 'var(--navy)' }}>
                                {fmt.bank_name || 'Unnamed format'}
                              </div>
                              {fmt.sample_file && (
                                <div style={{ fontSize: 12, color: 'var(--light)' }}>
                                  {fmt.sample_file}
                                </div>
                              )}
                            </td>
                            <td className="mono" style={{ fontSize: 12 }}>
                              {fmt.fingerprint}
                            </td>
                            <td>
                              <span
                                className={`badge ${fmt.verified ? 'badge-blue' : 'badge-amber'}`}
                              >
                                {fmt.verified ? 'Verified' : 'Pending'}
                              </span>
                              {fmt.verified_by && (
                                <div style={{ fontSize: 11.5, color: 'var(--light)', marginTop: 3 }}>
                                  by {fmt.verified_by}
                                </div>
                              )}
                            </td>
                            <td className="align-right num">{fmt.sample_count ?? 0}</td>
                            <td className="num" style={{ whiteSpace: 'nowrap', color: 'var(--muted)' }}>
                              {formatDate(fmt.updated_at)}
                            </td>
                            <td>
                              <button
                                type="button"
                                className="btn btn-outline btn-sm"
                                onClick={() =>
                                  setExpandedFormatIds((prev) => ({ ...prev, [key]: !prev[key] }))
                                }
                              >
                                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                                {isOpen ? 'Hide JSON' : 'Inspect JSON'}
                              </button>
                            </td>
                          </tr>
                          {isOpen && (
                            <tr>
                              <td colSpan={6} style={{ background: 'var(--bg-mist)' }}>
                                <pre className="zeb-json-pre">
                                  {JSON.stringify(fmt.parser_spec || {}, null, 2)}
                                </pre>
                              </td>
                            </tr>
                          )}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      ) : null}
    </section>
  );
};
