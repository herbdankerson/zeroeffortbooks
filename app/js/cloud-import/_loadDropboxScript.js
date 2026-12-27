function _loadDropboxScript(appKey) {
    if (window.Dropbox && typeof window.Dropbox.choose === 'function') return Promise.resolve();
    if (_dropboxScriptPromise) return _dropboxScriptPromise;
    _dropboxScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://www.dropbox.com/static/api/2/dropins.js';
      s.id = 'dropboxjs';
      s.setAttribute('data-app-key', appKey);
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed to load Dropbox Chooser script.'));
      document.head.appendChild(s);
    });
    return _dropboxScriptPromise;
  }
