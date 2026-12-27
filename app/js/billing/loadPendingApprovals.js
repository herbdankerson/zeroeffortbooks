async function loadPendingApprovals() {
    if (demoMode) {
      if (!window._demoPendingSeeded) {
        window._demoPendingSeeded = true;
        _pendingApprovals = [
          {
            job_id: 'demo-job-2026-chase',
            tax_year: 2026,
            payment_status: 'awaiting_approval',
            summary: 'Tax year 2026 · 1 account · 3 statements · 12 receipts',
            quoted_cents: 3700,
            items: [
              { label: 'First statement processing', amount_cents: 1000 },
              { label: 'Repeat statement processing (×2)', amount_cents: 1200 },
              { label: 'Receipt OCR & matching (12 receipts)', amount_cents: 1500 }
            ]
          },
          {
            job_id: 'demo-job-2025-amex',
            tax_year: 2025,
            payment_status: 'pending',
            summary: 'Tax year 2025 · 1 account · 1 statement',
            quoted_cents: 1000,
            items: [
              { label: 'First statement processing', amount_cents: 1000 }
            ]
          }
        ];
        _selectedPendingIds = new Set(_pendingApprovals.map(a => a.job_id));
      }
      renderPendingApprovals();
      return;
    }
    try {
      const res = await apiFetch('/api/me/pending-approvals');
      if (!res.ok) return;
      const d = await res.json();
      _pendingApprovals = d.pending_approvals || [];
      if (_selectedPendingIds.size === 0 && _pendingApprovals.length > 0) {
        _pendingApprovals.forEach(a => _selectedPendingIds.add(a.job_id));
      }
      renderPendingApprovals();
    } catch (_) {}
  }
