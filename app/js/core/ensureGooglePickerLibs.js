async function ensureGooglePickerLibs() {
    if (!_gisLoaded) {
      await loadScriptOnce('https://accounts.google.com/gsi/client');
      _gisLoaded = true;
    }
    if (!_pickerApiLoaded) {
      await loadScriptOnce('https://apis.google.com/js/api.js');
      await new Promise((resolve, reject) => {
        if (!window.gapi) { reject(new Error('Google API loader unavailable')); return; }
        window.gapi.load('picker', { callback: resolve, onerror: () => reject(new Error('Could not load Google Picker')) });
      });
      _pickerApiLoaded = true;
    }
  }
