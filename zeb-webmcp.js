/*!
 * ZeroEffortBooks WebMCP Progressive-Enhancement Module
 *
 * Exposes a strictly scoped, read-only + safe UI navigation tool set to
 * browser-based AI agents via `navigator.modelContext` (registerTool /
 * provideContext) while leaving the hosted Client MCP server
 * (https://mcp.zeroeffortbooks.com/mcp) untouched.
 *
 * Security boundaries:
 * - Billing setting changes, plan switches, Square checkout, payment actions,
 *   account deletion, password/OAuth settings, and credential endpoints are
 *   NEVER exposed.
 * - `zeb_get_billing_summary` is strictly read-only.
 * - Auth tokens, emails, and internal secrets are NEVER returned.
 * - Browsers without WebMCP see zero console errors and identical UI behavior.
 */
(function () {
  'use strict';

  var AUTH_REQUIRED_MSG = 'Please sign in to ZeroEffortBooks first.';

  function textResult(payload) {
    var text = (typeof payload === 'string') ? payload : JSON.stringify(payload, null, 2);
    return { content: [{ type: 'text', text: text }] };
  }

  function safeRead(fn, fallback) {
    try {
      var val = fn();
      return (val === undefined) ? fallback : val;
    } catch (_) {
      return fallback;
    }
  }

  function isSignedIn() {
    return safeRead(function () {
      return Boolean(typeof activeSession !== 'undefined' && activeSession && activeSession.access_token);
    }, false);
  }

  function isDemoMode() {
    return safeRead(function () {
      return Boolean(typeof demoMode !== 'undefined' && demoMode);
    }, false);
  }

  function isPortalVisible() {
    var el = document.getElementById('app-view');
    return Boolean(el && !el.classList.contains('hidden'));
  }

  function getActiveTab() {
    var activeBtn = document.querySelector('.nav-item.active[data-tab]');
    if (activeBtn) return activeBtn.getAttribute('data-tab') || 'overview';
    return isPortalVisible() ? 'overview' : 'auth';
  }

  function getJobsArray() {
    return safeRead(function () {
      return (typeof jobsList !== 'undefined' && Array.isArray(jobsList)) ? jobsList : [];
    }, []);
  }

  function getCurrentJobId() {
    return safeRead(function () {
      return (typeof currentJobId !== 'undefined' && currentJobId) ? String(currentJobId) : null;
    }, null);
  }

  function resolveJobId(args) {
    var requested = (args && typeof args.job_id === 'string' && args.job_id.trim()) ? args.job_id.trim() : null;
    if (requested) return requested;
    var cur = getCurrentJobId();
    if (cur) return cur;
    var jobs = getJobsArray();
    return (jobs.length > 0 && jobs[0] && jobs[0].id) ? String(jobs[0].id) : null;
  }

  function sanitizeJob(j) {
    if (!j || typeof j !== 'object') return null;
    var out = {};
    var keys = [
      'id', 'tax_year', 'cadence', 'stage', 'stage_detail',
      'progress', 'vault_status', 'raw_file_count', 'variance_cents',
      'payment_status', 'format_status'
    ];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (j[k] !== undefined) out[k] = j[k];
    }
    return out;
  }

  function sanitizeReceipt(r) {
    if (!r || typeof r !== 'object') return null;
    var out = {};
    var keys = [
      'id', 'merchant', 'receipt_date', 'receipt_number', 'total_cents',
      'payment_last4', 'category', 'status', 'is_duplicate', 'duplicate_reason',
      'matched_transaction_id', 'matched_txn_date', 'matched_txn_amount_cents',
      'original_filename', 'confidence'
    ];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (r[k] !== undefined) out[k] = r[k];
    }
    return out;
  }

  function sanitizeTxn(t) {
    if (!t || typeof t !== 'object') return null;
    var out = {};
    var keys = [
      'id', 'txn_date', 'description', 'vendor_norm', 'amount_cents',
      'schedule_c_category', 'needs_review', 'ocr_status',
      'source_file', 'source_page'
    ];
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      if (t[k] !== undefined) out[k] = t[k];
    }
    return out;
  }

  function hasModelContext() {
    if (typeof navigator === 'undefined' || !navigator.modelContext) return false;
    var mc = navigator.modelContext;
    return (typeof mc.registerTool === 'function' || typeof mc.provideContext === 'function');
  }

  var TOOLS = [
    {
      name: 'zeb_get_portal_status',
      description: 'Read-only status check returning whether the user is signed in, whether sample demo mode is active, the active portal tab, and the current bookkeeping job count.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false
      },
      annotations: { readOnlyHint: true },
      execute: async function () {
        var signedIn = isSignedIn();
        var demo = isDemoMode();
        var jobs = getJobsArray();
        return textResult({
          signed_in: signedIn,
          demo_mode: demo,
          active_tab: getActiveTab(),
          job_count: jobs.length,
          current_job_id: (signedIn || demo) ? getCurrentJobId() : null,
          webmcp_supported: hasModelContext()
        });
      }
    },
    {
      name: 'zeb_list_jobs',
      description: 'Read-only list of the signed-in user\'s ZeroEffortBooks bookkeeping jobs and statuses.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false
      },
      annotations: { readOnlyHint: true },
      execute: async function () {
        if (!isSignedIn() && !isDemoMode()) return textResult(AUTH_REQUIRED_MSG);
        if (isDemoMode()) {
          return textResult({
            demo_mode: true,
            jobs: getJobsArray().map(sanitizeJob).filter(Boolean)
          });
        }
        try {
          if (typeof apiFetch === 'function') {
            var res = await apiFetch('/api/me');
            if (res && res.ok) {
              var data = await res.json();
              var freshJobs = (data && Array.isArray(data.jobs)) ? data.jobs : [];
              return textResult({
                demo_mode: false,
                jobs: freshJobs.map(sanitizeJob).filter(Boolean)
              });
            }
          }
          return textResult({
            demo_mode: false,
            jobs: getJobsArray().map(sanitizeJob).filter(Boolean)
          });
        } catch (err) {
          return textResult({ error: (err && err.message) ? err.message : 'Could not load jobs.' });
        }
      }
    },
    {
      name: 'zeb_get_receipts',
      description: 'Read-only list of uploaded receipt photos, extracted totals, receipt numbers, duplicate flags, and statement matches for a job.',
      inputSchema: {
        type: 'object',
        properties: {
          job_id: {
            type: 'string',
            description: 'Optional bookkeeping job ID. Defaults to the currently selected job.'
          }
        },
        additionalProperties: false
      },
      annotations: { readOnlyHint: true },
      execute: async function (args) {
        if (!isSignedIn() && !isDemoMode()) return textResult(AUTH_REQUIRED_MSG);
        var jobId = resolveJobId(args);
        if (!jobId) {
          return textResult({ job_id: null, receipts: [], note: 'No bookkeeping job is currently selected.' });
        }
        if (isDemoMode()) {
          var demoReceipts = safeRead(function () {
            return (typeof _receiptsList !== 'undefined' && Array.isArray(_receiptsList)) ? _receiptsList : [];
          }, []);
          return textResult({
            demo_mode: true,
            job_id: jobId,
            receipts: demoReceipts.map(sanitizeReceipt).filter(Boolean)
          });
        }
        try {
          if (typeof apiFetch !== 'function') {
            return textResult({ error: 'Portal API client is unavailable.' });
          }
          var res = await apiFetch('/api/jobs/' + encodeURIComponent(jobId) + '/receipts');
          if (!res || !res.ok) {
            return textResult({ error: 'Could not load receipts for the specified job.' });
          }
          var data = await res.json();
          var list = (data && Array.isArray(data.receipts)) ? data.receipts : [];
          return textResult({
            demo_mode: false,
            job_id: jobId,
            receipts: list.map(sanitizeReceipt).filter(Boolean)
          });
        } catch (err) {
          return textResult({ error: (err && err.message) ? err.message : 'Could not load receipts.' });
        }
      }
    },
    {
      name: 'zeb_get_review_queue',
      description: 'Read-only list of transactions currently flagged for review or category confirmation.',
      inputSchema: {
        type: 'object',
        properties: {
          job_id: {
            type: 'string',
            description: 'Optional bookkeeping job ID. Defaults to the currently selected job.'
          }
        },
        additionalProperties: false
      },
      annotations: { readOnlyHint: true },
      execute: async function (args) {
        if (!isSignedIn() && !isDemoMode()) return textResult(AUTH_REQUIRED_MSG);
        var jobId = resolveJobId(args);
        if (!jobId) {
          return textResult({ job_id: null, transactions: [], note: 'No bookkeeping job is currently selected.' });
        }
        if (isDemoMode()) {
          var demoTxns = safeRead(function () {
            return (typeof currentTxns !== 'undefined' && Array.isArray(currentTxns)) ? currentTxns : [];
          }, []);
          return textResult({
            demo_mode: true,
            job_id: jobId,
            transactions: demoTxns.filter(function (t) { return t && t.needs_review; }).map(sanitizeTxn).filter(Boolean)
          });
        }
        try {
          if (typeof apiFetch !== 'function') {
            return textResult({ error: 'Portal API client is unavailable.' });
          }
          var res = await apiFetch('/api/jobs/' + encodeURIComponent(jobId) + '/transactions?only_review=true');
          if (!res || !res.ok) {
            return textResult({ error: 'Could not load review queue for the specified job.' });
          }
          var data = await res.json();
          var list = (data && Array.isArray(data.transactions)) ? data.transactions : [];
          return textResult({
            demo_mode: false,
            job_id: jobId,
            transactions: list.map(sanitizeTxn).filter(Boolean)
          });
        } catch (err) {
          return textResult({ error: (err && err.message) ? err.message : 'Could not load review queue.' });
        }
      }
    },
    {
      name: 'zeb_get_billing_summary',
      description: 'Read-only billing summary returning billing mode, paid tax years, receipts billed/remaining, and billed account/statement counts. Cannot change settings or trigger charges.',
      inputSchema: {
        type: 'object',
        properties: {},
        additionalProperties: false
      },
      annotations: { readOnlyHint: true },
      execute: async function () {
        if (!isSignedIn() && !isDemoMode()) return textResult(AUTH_REQUIRED_MSG);
        if (isDemoMode()) {
          return textResult({
            demo_mode: true,
            billing_mode: 'demo',
            active: false,
            auto_bill_monthly: false,
            paid_years: [2026],
            billed_accounts_count: 1,
            billed_statement_count: 3,
            receipts_billed: 0,
            receipts_remaining: 0,
            payment_mode: 'sandbox'
          });
        }
        try {
          if (typeof apiFetch !== 'function') {
            return textResult({ error: 'Portal API client is unavailable.' });
          }
          var res = await apiFetch('/api/me/billing');
          if (!res || !res.ok) {
            return textResult({ error: 'Could not load billing summary.' });
          }
          var data = await res.json();
          var ent = (data && data.entitlement && typeof data.entitlement === 'object') ? data.entitlement : {};
          return textResult({
            demo_mode: false,
            billing_mode: String(ent.billing_mode || 'free').toLowerCase(),
            active: Boolean(ent.active),
            auto_bill_monthly: Boolean(ent.auto_bill_monthly),
            paid_years: Array.isArray(ent.paid_years) ? ent.paid_years : [],
            billed_accounts_count: Array.isArray(data.billed_accounts) ? data.billed_accounts.length : 0,
            billed_statement_count: Array.isArray(data.billed_statement_periods) ? data.billed_statement_periods.length : 0,
            receipts_billed: Number(ent.receipts_billed || 0),
            receipts_remaining: Number(ent.receipts_remaining || 0),
            payment_mode: String((data && data.payment_mode) || ent.payment_mode || 'sandbox')
          });
        } catch (err) {
          return textResult({ error: (err && err.message) ? err.message : 'Could not load billing summary.' });
        }
      }
    },
    {
      name: 'zeb_open_uploads',
      description: 'Safe UI helper that switches the portal view to the Upload Statements tab and focuses the PDF/receipt upload dropzone. Optionally highlights a specific job_id.',
      inputSchema: {
        type: 'object',
        properties: {
          job_id: {
            type: 'string',
            description: 'Optional bookkeeping job ID to select before focusing the upload area.'
          }
        },
        additionalProperties: false
      },
      annotations: { readOnlyHint: false },
      execute: async function (args) {
        if (!isSignedIn() && !isDemoMode()) return textResult(AUTH_REQUIRED_MSG);
        var requestedJobId = (args && typeof args.job_id === 'string' && args.job_id.trim()) ? args.job_id.trim() : null;
        var matchedJobId = null;

        if (requestedJobId) {
          var jobs = getJobsArray();
          var match = jobs.find(function (j) { return j && String(j.id) === requestedJobId; });
          if (match) {
            matchedJobId = String(match.id);
            if (!isDemoMode() && typeof selectJob === 'function') {
              try { await selectJob(matchedJobId); } catch (_) {}
            }
          }
        }

        if (typeof switchTab === 'function') {
          try { switchTab('uploads'); } catch (_) {}
        }

        var dropzone = document.getElementById('dropzone');
        var focused = false;
        if (dropzone) {
          try {
            if (typeof dropzone.scrollIntoView === 'function') {
              dropzone.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            if (typeof dropzone.focus === 'function') {
              dropzone.focus({ preventScroll: true });
              focused = true;
            }
            var prevShadow = dropzone.style.boxShadow;
            dropzone.style.boxShadow = '0 0 0 4px rgba(29, 91, 255, 0.25)';
            setTimeout(function () {
              try { dropzone.style.boxShadow = prevShadow; } catch (_) {}
            }, 2200);
          } catch (_) {}
        }

        return textResult({
          ok: true,
          demo_mode: isDemoMode(),
          active_tab: getActiveTab(),
          focused: focused,
          job_id: matchedJobId || getCurrentJobId()
        });
      }
    }
  ];

  function registerTools() {
    var apiUsed = 'none';
    var registeredCount = 0;

    try {
      var mc = (typeof navigator !== 'undefined') ? navigator.modelContext : null;
      if (mc && typeof mc.registerTool === 'function') {
        apiUsed = 'registerTool';
        for (var i = 0; i < TOOLS.length; i++) {
          mc.registerTool(TOOLS[i]);
          registeredCount += 1;
        }
      } else if (mc && typeof mc.provideContext === 'function') {
        apiUsed = 'provideContext';
        mc.provideContext({ tools: TOOLS });
        registeredCount = TOOLS.length;
      }
    } catch (_) {
      // Progressive enhancement: silently ignore unsupported or failed registrations.
    }

    try {
      window.zebWebMCP = Object.freeze({
        supported: apiUsed !== 'none',
        api: apiUsed,
        registered: registeredCount,
        tools: TOOLS.map(function (t) { return t.name; })
      });
    } catch (_) {}
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', registerTools);
  } else {
    registerTools();
  }
})();
