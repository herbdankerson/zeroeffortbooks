async function _loadFolderHandle() {
    try {
      const db = await _openSyncDb();
      const rec = await new Promise((resolve, reject) => {
        const tx = db.transaction(ZEB_IDB_STORE, 'readonly');
        const g = tx.objectStore(ZEB_IDB_STORE).get(ZEB_IDB_KEY);
        g.onsuccess = () => resolve(g.result || null);
        g.onerror = () => reject(g.error);
      });
      db.close();
      return rec;
    } catch (_) {
      return null;
    }
  }
