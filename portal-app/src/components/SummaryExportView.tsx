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

// Reference mapping to IRS Schedule C (Form 1040) Part II / Income lines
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
        <p>Select a tax year from the top bar to view its Schedule C summary and exports.</p>
      </div>
    );
  }

  return (
    <section aria-labelledby="summary-export-heading">
      <div className="zeb-page-header">
        <div>
          <h1 id="summary-export-heading" className="zeb-page-title">
            Tax Year {job.tax_year} — Schedule C Summary &amp; Export
          </h1>
          <p className="zeb-page-subtitle">
            Read-only tax-prep rollup by IRS Schedule C line, excluding internal account transfers.
          </p>
        </div>
        <button
          type="button"
          className="btn"
          onClick={() => void loadSummary()}
          disabled={loading}
        >
          <RefreshCw size={15} />
          Refresh
        </button>
      </div>

      <div className="zeb-notice" role="note">
        <Info size={18} style={{ flexShrink: 0, marginTop: 2, color: '#1D5BFF' }} />
        <div style={{ fontSize: 13 }}>
          <strong>Tax-prep reference only:</strong> ZeroEffortBooks organizes raw statement activity
          into IRS Schedule C categories for preparation. Confirm final classifications, deductibility
          limits (such as meals or personal-use splits), and filing positions with your tax pro.
        </div>
      </div>

      {exportNotice && (
        <div className="zeb-notice zeb-notice-navy" role="status">
          <span>{exportNotice}</span>
        </div>
      )}

      {error && (
        <div className="zeb-notice zeb-notice-navy" role="alert">
          <span>{error}</span>
        </div>
      )}

      <div className="zeb-metrics">
        <div className="zeb-metric">
          <div className="zeb-metric-label">Total transactions</div>
          <div className="zeb-metric-value num">
            {(detail?.summary?.total_txns ?? txns.length).toLocaleString()}
          </div>
          <div className="zeb-metric-sub num">{transferCount.toLocaleString()} internal transfers excluded</div>
        </div>
        <div className="zeb-metric">
          <div className="zeb-metric-label">Needs review</div>
          <div className="zeb-metric-value num">
            {(detail?.summary?.needs_review_count ?? 0).toLocaleString()}
          </div>
          <div className="zeb-metric-sub">Use the assistant to clear open items</div>
        </div>
        <div className="zeb-metric">
          <div className="zeb-metric-label">Net non-transfer activity</div>
          <div className="zeb-metric-value mono">
            {formatCurrency(Number(detail?.summary?.net_cents ?? 0))}
          </div>
          <div className="zeb-metric-sub">Raw statement sum</div>
        </div>
        <div className="zeb-metric">
          <div className="zeb-metric-label">Statements parsed</div>
          <div className="zeb-metric-value num">{detail?.files?.length ?? 0}</div>
          <div className="zeb-metric-sub">Status: {job.status}</div>
        </div>
      </div>

      <h2 style={{ margin: '0 0 10px', fontSize: 16, fontWeight: 600, color: '#0B1B34' }}>
        IRS Schedule C Category Breakdown
      </h2>

      {loading ? (
        <div className="zeb-empty">
          <p>Loading Schedule C summary…</p>
        </div>
      ) : scheduleCRows.length === 0 ? (
        <div className="zeb-empty">
          <h3>No categorized transactions yet</h3>
          <p>Once statements are processed for this tax year, Schedule C line totals will appear here.</p>
        </div>
      ) : (
        <div className="zeb-table-wrap" style={{ marginBottom: 28 }}>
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
                  <td style={{ fontWeight: 500 }}>{row.category}</td>
                  <td>
                    <span className="badge badge-outline">{row.lineRef}</span>
                  </td>
                  <td className="align-right num">{row.txnCount.toLocaleString()}</td>
                  <td className="align-right mono">{formatCurrency(row.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
        <FileSpreadsheet size={18} color="#1D5BFF" />
        <h2 style={{ margin: 0, fontSize: 16, fontWeight: 600, color: '#0B1B34' }}>
          Export Tax-Prep Files
        </h2>
      </div>
      <p style={{ margin: '0 0 12px', fontSize: 13, color: 'rgba(11, 27, 52, 0.72)' }}>
        Download read-only ledgers and workbooks directly from your signed-in account.
      </p>

      <div className="zeb-export-grid">
        {EXPORT_FORMATS.map((item) => (
          <div key={item.fmt} className="zeb-export-card">
            <div>
              <h4>{item.title}</h4>
              <p>{item.desc}</p>
            </div>
            <button
              type="button"
              className={item.fmt === 'xlsx' ? 'btn btn-primary btn-sm' : 'btn btn-sm'}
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
