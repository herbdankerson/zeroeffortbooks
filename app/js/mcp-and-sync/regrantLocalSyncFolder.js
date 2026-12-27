async function regrantLocalSyncFolder() {
    if (!_localSyncHandle) { await chooseLocalSyncFolder(); return; }
    try {
      const perm = await _localSyncHandle.requestPermission({ mode: 'read' });
      if (perm === 'granted') {
        _updateFolderButtons('granted');
        await rescanLocalSyncFolder();
        toast(`Access restored for ${_localSyncFolderName}`);
      } else {
        toast('Read permission was not granted.');
      }
    } catch (err) {
      toast(`Permission request failed: ${err.message}`);
    }
  }
