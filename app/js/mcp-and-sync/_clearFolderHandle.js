async function _clearFolderHandle() {
    try {
      const db = await _openSyncDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(ZEB_IDB_STORE, 'readwrite');
        tx.objectStore(ZEB_IDB_STORE).delete(ZEB_IDB_KEY);
        tx.oncomplete = resolve;
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (_) {}
  }
