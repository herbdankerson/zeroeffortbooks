async function deleteReceiptItem(id) {
    if (!confirm('Shred this encrypted receipt image and delete its record?')) return;
    const res = await apiFetch(`/api/receipts/${id}`, { method: 'DELETE' });
    if (res.ok) { toast('Receipt shredded.'); await loadReceipts(); }
    else { toast('Could not delete receipt.'); }
  }
