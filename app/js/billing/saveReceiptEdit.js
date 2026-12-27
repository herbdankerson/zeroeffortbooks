async function saveReceiptEdit(id, extra) {
    const tVal = document.getElementById(`rc-t-${id}`)?.value;
    const payload = Object.assign({
      merchant: document.getElementById(`rc-m-${id}`)?.value || '',
      receipt_date: document.getElementById(`rc-d-${id}`)?.value || null,
      receipt_number: document.getElementById(`rc-n-${id}`)?.value || '',
      total_cents: tVal !== '' && tVal != null ? Math.round(parseFloat(tVal) * 100) : null,
      payment_last4: document.getElementById(`rc-l-${id}`)?.value || '',
      category: document.getElementById(`rc-c-${id}`)?.value || 'Uncategorized'
    }, extra || {});
    const res = await apiFetch(`/api/receipts/${id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    if (res.ok) { toast('Receipt saved.'); await loadReceipts(); }
    else { toast('Could not update receipt.'); }
  }
