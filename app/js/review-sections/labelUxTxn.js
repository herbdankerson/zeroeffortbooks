window.labelUxTxn = async function(tid, payload) {
    const res = await apiFetch(`/api/review/transactions/${encodeURIComponent(tid)}/label`, {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify(Object.assign({confirmed:true}, payload)),
    });
    if (res && res.ok) await loadStructuredReviewReport();
  };
