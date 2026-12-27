window.labelUxVendor = async function(vn, cls, idx) {
    const cat = document.getElementById('uv-cat-' + idx)?.value || null;
    const res = await apiFetch('/api/vendors/label', {
      method: 'POST',
      headers: {'Content-Type':'application/json'},
      body: JSON.stringify({ vendor_norm: vn, classification: cls, schedule_c_category: cat, apply_existing: true }),
    });
    if (res && res.ok) await loadVendorsDirectory();
  };
