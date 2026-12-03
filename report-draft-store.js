(() => {
  'use strict';

  const databaseName = 'min-works-report-drafts';
  const textKey = account => `minWorksReportDraftText:${account}`;
  let connection;

  function openDatabase() {
    if (!connection) {
      connection = new Promise((resolve, reject) => {
        const request = indexedDB.open(databaseName, 1);
        request.onupgradeneeded = () => {
          const db = request.result;
          db.createObjectStore('drafts', { keyPath: 'account' });
          db.createObjectStore('photos', { keyPath: 'key' }).createIndex('byDraft', 'draftId');
        };
        request.onsuccess = () => {
          const db = request.result;
          db.onversionchange = () => { db.close(); connection = null; };
          resolve(db);
        };
        request.onerror = () => reject(request.error);
        request.onblocked = () => reject(Error('다른 창에서 일보 임시저장을 사용 중입니다.'));
      }).catch(error => { connection = null; throw error; });
    }
    return connection;
  }

  async function transaction(mode, operation) {
    const db = await openDatabase();
    return new Promise((resolve, reject) => {
      let tx;
      try { tx = db.transaction(['drafts', 'photos'], mode, { durability: 'strict' }); }
      catch { tx = db.transaction(['drafts', 'photos'], mode); }
      let value, failure;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(failure || tx.error || Error('기기에 일보 초안을 저장하지 못했습니다.'));
      operation(tx.objectStore('drafts'), tx.objectStore('photos'), result => { value = result; }, error => {
        failure = error;
        tx.abort();
      });
    });
  }

  function readText(account) {
    try { return JSON.parse(localStorage.getItem(textKey(account)) || 'null'); }
    catch { return null; }
  }

  function saveText(draft) {
    try {
      localStorage.setItem(textKey(draft.account), JSON.stringify(draft));
      return true;
    } catch { return false; }
  }

  async function load(account) {
    const text = readText(account);
    const stored = await transaction('readonly', (drafts, photos, done) => {
      const request = drafts.get(account);
      request.onsuccess = () => {
        const draft = request.result;
        if (!draft || draft.completed) return done({ draft, photos: [] });
        const media = photos.index('byDraft').getAll(draft.id);
        media.onsuccess = () => done({ draft, photos: media.result });
      };
    }).catch(() => ({ draft: null, photos: [], unavailable: true }));

    if (text?.completed && (!stored.draft || stored.draft.id === text.id)) {
      return { draft: null, photos: [] };
    }
    if (stored.draft?.completed) {
      return { draft: text?.completed || text?.id === stored.draft.id ? null : text, photos: [] };
    }
    if (text && (!stored.draft || (stored.draft.id === text.id && text.savedAt > stored.draft.savedAt))) {
      return { ...stored, draft: text };
    }
    return stored;
  }

  function clearPhotos(photos, id) {
    const request = photos.index('byDraft').openKeyCursor(id);
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) { photos.delete(cursor.primaryKey); cursor.continue(); }
    };
  }

  function save(draft, { attachments = [], remove = [], replace } = {}) {
    return transaction('readwrite', (drafts, photos, done, abort) => {
      const request = drafts.get(draft.account);
      request.onsuccess = () => {
        const previous = request.result;
        if (previous?.id === draft.id && previous.completed) {
          return abort(Error('이미 등록된 공사일보입니다.'));
        }
        if (previous && !previous.completed && previous.id !== draft.id) {
          if (previous.id !== replace) return abort(Error('다른 창에 작성 중인 공사일보가 있습니다.'));
          clearPhotos(photos, previous.id);
        }
        if (previous?.id !== draft.id || (previous.savedAt || 0) <= draft.savedAt) drafts.put(draft);
        for (const photo of attachments) photos.put({ ...photo, draftId: draft.id });
        for (const key of remove) photos.delete(key);
        done(true);
      };
    });
  }

  async function complete(draft) {
    // Remember completion so a delayed save in another tab cannot recreate this draft.
    const tombstone = { account: draft.account, id: draft.id, completed: true };
    if (readText(draft.account)?.id === draft.id) saveText(tombstone);
    await transaction('readwrite', (drafts, photos) => {
      const request = drafts.get(draft.account);
      request.onsuccess = () => {
        if (!request.result || request.result.id === draft.id) drafts.put(tombstone);
        clearPhotos(photos, draft.id);
      };
    });
  }

  window.MIN_WORKS_REPORT_DRAFTS = { load, save, saveText, complete };
})();
