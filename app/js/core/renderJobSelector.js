function renderJobSelector() {
    const sel = document.getElementById('job-select');
    if (!sel) return;
    sel.innerHTML = jobsList.map(j =>
      `<option value="${escHtml(j.id)}">${escHtml(j.tax_year)} ${escHtml(j.cadence === 'annual' ? 'Full Year' : j.cadence)}</option>`
    ).join('');
  }
