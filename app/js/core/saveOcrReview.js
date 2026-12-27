async function saveOcrReview(txnId, status) {
    if (demoMode) { toast(`Demo OCR marked ${status}.`); return; }
    const dEl = document.getElementById(`ocr-date-${txnId}`);
    const descEl = document.getElementById(`ocr-desc-${txnId}`);
    const amtEl = document.getElementById(`ocr-amt-${txnId}`);
    const catEl = document.getElementById(`cat-${txnId}`);
    const payload = { ocr_status: status };
    if (dEl && dEl.value) payload.txn_date = dEl.value;
    if (descEl && descEl.value) payload.description = descEl.value;
    if (amtEl && amtEl.value !== '') payload.amount_cents = Math.round(Number(amtEl.value) * 100);
    if (catEl && catEl.value) payload.schedule_c_category = catEl.value;
    const res = await apiFetch(`/api/transactions/${txnId}/ocr`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload)
    });
    if (res.ok) {
      toast(status === 'approved' ? 'OCR line approved.' : (status === 'flagged' ? 'Line flagged for review.' : 'Saved edits.'));
      await refreshCurrentJob();
    } else {
      const err = await res.json().catch(() => ({}));
      toast(err.detail || 'Could not save OCR review.');
    }
  }
