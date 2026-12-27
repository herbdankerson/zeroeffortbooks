window.addEventListener('zeb:config-ready', function (ev) {
    const dt = ev && ev.detail && ev.detail.terms && ev.detail.terms.effective_date;
    if (dt) LEGAL_VERSION = String(dt);
  });

const dz = document.getElementById('dropzone');

['dragenter','dragover'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.add('dragover'); }));

['dragleave','drop'].forEach(ev => dz.addEventListener(ev, e => { e.preventDefault(); dz.classList.remove('dragover'); }));

dz.addEventListener('drop', e => { if (e.dataTransfer && e.dataTransfer.files.length) handleFilesSelected(e.dataTransfer.files); });
