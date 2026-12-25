import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Download, FileSpreadsheet, Info, RefreshCw } from 'lucide-react';
import {
  ApiError,
  downloadJobExport,
  fetchJobDetail,
  fetchJobTransactions,
} from '../lib/api';
import type { JobDetailResponse, ZebJob, ZebTransaction } from '../lib/types';

interface SummaryExportViewProps {
  token: string;
  job: ZebJob | null;
}

interface ScheduleCLineRow {
  category: string;
  lineRef: string;
  txnCount: number;
  totalCents: number;
}

const SCHEDULE_C_LINE_MAP: Array<[RegExp, string]> = [
  [/gross receipts|sales|income|revenue/i, 'Part I, Line 1'],
  [/returns|allowances/i, 'Part I, Line 2'],
  [/cost of goods|cogs|inventory/i, 'Part I, Line 4'],
  [/advertising|marketing/i, 'Part II, Line 8'],
  [/car|truck|vehicle|auto|fuel|gas|mileage|parking|tolls/i, 'Part II, Line 9'],
  [/commissions|fees|merchant|processing/i, 'Part II, Line 10'],
  [/contract labor|contractor|subcontractor/i, 'Part II, Line 11'],
  [/depletion/i, 'Part II, Line 12'],
  [/depreciation|section 179/i, 'Part II, Line 13'],
  [/employee benefit/i, 'Part II, Line 14'],
  [/insurance/i, 'Part II, Line 15'],
  [/interest/i, 'Part II, Line 16'],
  [/legal|professional|accounting|cpa|attorney/i, 'Part II, Line 17'],
  [/office|software|saas|subscription|postage|shipping/i, 'Part II, Line 18'],
  [/pension|profit-sharing/i, 'Part II, Line 19'],
  [/rent|lease/i, 'Part II, Line 20'],
  [/repairs|maintenance/i, 'Part II, Line 21'],
  [/supplies|materials/i, 'Part II, Line 22'],
  [/taxes|licenses|permits/i, 'Part II, Line 23'],
  [/travel|lodging|hotel|airfare|flight/i, 'Part II, Line 24a'],
  [/meals|dining|restaurant/i, 'Part II, Line 24b'],
  [/utilities|internet|phone|telecom/i, 'Part II, Line 25'],
  [/wages|payroll/i, 'Part II, Line 26'],
  [/other|misc|bank fee|education|training/i, 'Part II, Line 27a'],
  [/personal|owner draw|owner contribution|non-business/i, 'Non-Schedule C'],
];

function resolveScheduleCLine(category: string): string {
  for (const [pattern, line] of SCHEDULE_C_LINE_MAP) {
    if (pattern.test(category)) return line;
  }
  return 'Part II, Line 27a (Other)';
}

function formatCurrency(cents: number): string {
  const dollars = cents / 100;
  return dollars.toLocaleString('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

const EXPORT_FORMATS: Array<{
  fmt: 'xlsx' | 'csv' | 'tsv' | 'qbo' | 'json';
  title: string;
  desc: string;
}> = [
  {
    fmt: 'xlsx',
    title: 'Tax-Ready Workbook (.xlsx)',
    desc: 'Structured Excel workbook with Schedule C category rollups and transaction ledger.',
  },
  {
    fmt: 'csv',
    title: 'Full Ledger (.csv)',
    desc: 'Universal comma-separated ledger for tax preparers, spreadsheets, or archival.',
  },
  {
    fmt: 'qbo',
    title: 'QuickBooks Web Connect (.qbo)',
    desc: 'Import-ready QBO file for QuickBooks Desktop or QuickBooks Online.',
  },
  {
    fmt: 'tsv',
    title: 'Tab-Separated (.tsv)',
    desc: 'Clean tab-delimited ledger for direct copy/paste into spreadsheet tools.',
  },
  {
    fmt: 'json',
    title: 'Structured JSON (.json)',
    desc: 'Full machine-readable ledger and job metadata snapshot.',
  },
];

export const SummaryExportView: React.FC<SummaryExportViewProps> = ({ token, job }) => {
  const [detail, setDetail] = useState<JobDetailResponse | null>(null);
  const [txns, setTxns] = useState<ZebTransaction[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [exportingFmt, setExportingFmt] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const loadSummary = useCallback(async () => {
    if (!job) return;
    setLoading(true);
    setError(null);
    try {
      const [jobResp, txnResp] = await Promise.all([
        fetchJobDetail(token, job.id),
        fetchJobTransactions(token, job.id, false),
      ]);
      setDetail(jobResp);
      setTxns(txnResp.transactions || []);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : 'Unable to load tax-prep summary.');
    } finally {
      setLoading(false);
    }
  }, [token, job]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  const scheduleCRows = useMemo<ScheduleCLineRow[]>(() => {
    const map = new Map<string, { count: number; cents: number }>();
    for (const t of txns) {
      if (t.is_transfer) continue;
      const cat = (t.schedule_c_category || 'Uncategorized / Needs Review').trim();
      const prev = map.get(cat) || { count: 0, cents: 0 };
      prev.count += 1;
      prev.cents += Number(t.amount_cents || 0);
      map.set(cat, prev);
    }
    return Array.from(map.entries())
      .map(([category, agg]) => ({
        category,
        lineRef: resolveScheduleCLine(category),
        txnCount: agg.count,
        totalCents: agg.cents,
      }))
      .sort((a, b) => Math.abs(b.totalCents) - Math.abs(a.totalCents));
  }, [txns]);

  const transferCount = useMemo(
    () => txns.filter((t) => Boolean(t.is_transfer)).length,
    [txns],
  );

  async function handleExport(fmt: 'xlsx' | 'csv' | 'tsv' | 'qbo' | 'json') {
    if (!job) return;
    setExportingFmt(fmt);
    setExportNotice(null);
    setError(null);
    try {
      const filename = await downloadJobExport(token, job.id, fmt);
      setExportNotice(`Downloaded ${filename}.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.detail : `Could not export ${fmt.toUpperCase()}.`);
    } finally {
      setExportingFmt(null);
    }
  }

  if (!job) {
    return (
      <div className="zeb-empty">
        <h3>No bookkeeping job selected</h3>
        <p>Select a tax year from the sidebar to view its Schedule C summary and exports.</p>
      </div>
    );
  }

  return (
    <section aria-labelledby="summary-export-heading">
      <div className="topbar">
        <div>
          <h1 id="summary-export-heading">
            Tax Year {job.tax_year} — Schedule C Summary &amp; Export
          </h1>
          <p>
            Read-only tax-prep rollup by IRS Schedule C line, excluding internal account transfers.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-outline btn-sm"
          onClick={() => void loadSummary()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="alert alert-blue" role="note">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2, color: 'var(--blue)' }} />
        <div>
          <strong>Tax-prep reference only:</strong> ZeroEffortBooks organizes raw statement activity
          into IRS Schedule C categories for preparation. Confirm final classifications, deductibility
          limits (such as meals or personal-use splits), and filing positions with your tax pro.
        </div>
      </div>

      {exportNotice && (
        <div className="alert alert-blue" role="status">
          <span>{exportNotice}</span>
        </div>
      )}

      {error && (
        <div className="alert alert-err" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="kpi-grid">
        <div className="card">
          <div className="kpi-label">Total transactions</div>
          <div className="kpi-val num">
            {(detail?.summary?.total_txns ?? txns.length).toLocaleString()}
          </div>
          <div className="kpi-sub num">{transferCount.toLocaleString()} internal transfers excluded</div>
        </div>
        <div className="card">
          <div className="kpi-label">Needs review</div>
          <div className="kpi-val num">
            {(detail?.summary?.needs_review_count ?? 0).toLocaleString()}
          </div>
          <div className="kpi-sub">Clear in Review Queue or Assistant</div>
        </div>
        <div className="card">
          <div className="kpi-label">Net non-transfer activity</div>
          <div className="kpi-val mono">
            {formatCurrency(Number(detail?.summary?.net_cents ?? 0))}
          </div>
          <div className="kpi-sub">Raw statement sum</div>
        </div>
        <div className="card">
          <div className="kpi-label">Statements parsed</div>
          <div className="kpi-val num">{detail?.files?.length ?? 0}</div>
          <div className="kpi-sub">Status: {job.status}</div>
        </div>
      </div>

      <div className="section-head">
        <h2>IRS Schedule C Category Breakdown</h2>
      </div>

      {loading ? (
        <div className="zeb-empty">
          <p>Loading Schedule C summary…</p>
        </div>
      ) : scheduleCRows.length === 0 ? (
        <div className="zeb-empty" style={{ marginBottom: 24 }}>
          <h3>No categorized transactions yet</h3>
          <p>Once statements are processed for this tax year, Schedule C line totals will appear here.</p>
        </div>
      ) : (
        <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 28 }}>
          <div className="table-wrap">
            <table className="zeb-table">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>IRS Schedule C Reference</th>
                  <th className="align-right">Transactions</th>
                  <th className="align-right">Raw Total</th>
                </tr>
              </thead>
              <tbody>
                {scheduleCRows.map((row) => (
                  <tr key={row.category}>
                    <td style={{ fontWeight: 600, color: 'var(--navy)' }}>{row.category}</td>
                    <td>
                      <span className="badge badge-slate">{row.lineRef}</span>
                    </td>
                    <td className="align-right num">{row.txnCount.toLocaleString()}</td>
                    <td className="align-right mono" style={{ fontWeight: 600 }}>
                      {formatCurrency(row.totalCents)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="section-head" style={{ marginBottom: 6 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <FileSpreadsheet size={18} color="var(--blue)" />
          <h2>Export Tax-Prep Files</h2>
        </div>
      </div>
      <p style={{ margin: '0 0 14px', fontSize: 14, color: 'var(--muted)' }}>
        Download read-only ledgers and workbooks directly from your signed-in account.
      </p>

      <div className="export-grid">
        {EXPORT_FORMATS.map((item) => (
          <div key={item.fmt} className="export-card">
            <div>
              <h4>{item.title}</h4>
              <p>{item.desc}</p>
            </div>
            <button
              type="button"
              className={item.fmt === 'xlsx' ? 'btn btn-blue btn-sm' : 'btn btn-outline btn-sm'}
              disabled={exportingFmt !== null}
              onClick={() => void handleExport(item.fmt)}
            >
              <Download size={14} />
              {exportingFmt === item.fmt ? 'Preparing…' : `Download ${item.fmt.toUpperCase()}`}
            </button>
          </div>
        ))}
      </div>
    </section>
  );
};
