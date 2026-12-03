/* Banco local no navegador (equivalente ao Room do app Android) */
(function () {
  const DB_NAME = 'foco_na_prevencao', VER = 1;
  let dbp = null;
  function open() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      const r = indexedDB.open(DB_NAME, VER);
      r.onupgradeneeded = () => {
        const db = r.result;
        if (!db.objectStoreNames.contains('occurrences')) db.createObjectStore('occurrences', { keyPath: 'id' });
        if (!db.objectStoreNames.contains('employees')) db.createObjectStore('employees', { keyPath: 'registro' });
        if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta', { keyPath: 'k' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const db = await open();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode), s = t.objectStore(store);
      let out; const r = fn(s);
      if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  const getAll = (store) => tx(store, 'readonly', (s) => s.getAll());
  const put = (store, v) => tx(store, 'readwrite', (s) => s.put(v));
  const del = (store, k) => tx(store, 'readwrite', (s) => s.delete(k));
  const clear = (store) => tx(store, 'readwrite', (s) => s.clear());
  async function getMeta(k, def) { const r = await tx('meta', 'readonly', (s) => s.get(k)); return r ? r.v : def; }
  const setMeta = (k, v) => put('meta', { k, v });

  async function nextId() {
    const n = (await getMeta('seq', 0)) + 1;
    await setMeta('seq', n);
    return n;
  }
  async function saveOccurrence(o) {
    if (!o.id) o.id = await nextId();
    await put('occurrences', o);
    return o.id;
  }
  async function clearOccurrences() { await clear('occurrences'); await setMeta('seq', 0); }

  window.DB = {
    open, getMeta, setMeta,
    allOccurrences: async () => (await getAll('occurrences')).sort((a, b) => b.id - a.id),
    saveOccurrence, deleteOccurrence: (id) => del('occurrences', id), clearOccurrences,
    allEmployees: async () => (await getAll('employees')).sort((a, b) => a.nome.localeCompare(b.nome, 'pt-BR')),
    saveEmployee: (e) => put('employees', e), deleteEmployee: (r) => del('employees', r),
    async importOccurrences(list) {
      let maxId = await getMeta('seq', 0);
      for (const o of list) { await put('occurrences', o); if (o.id > maxId) maxId = o.id; }
      await setMeta('seq', maxId);
    }
  };
})();
