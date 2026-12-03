// الحفظ في IndexedDB: مخزن للسجلات ومخزن للإعدادات

const DB_NAME = 'mycar';
let dbPromise;

function open() {
  dbPromise ||= new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('records', { keyPath: 'id' });
      req.result.createObjectStore('settings');
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return dbPromise;
}

async function run(mode, work) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['records', 'settings'], mode);
    const result = work(tx.objectStore('records'), tx.objectStore('settings'));
    tx.oncomplete = () => resolve(result);
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
}

export async function loadAll() {
  const req = await run('readonly', (records, settings) => ({
    records: records.getAll(),
    keys: settings.getAllKeys(),
    values: settings.getAll(),
  }));
  return {
    records: req.records.result,
    settings: Object.fromEntries(req.keys.result.map((k, i) => [k, req.values.result[i]])),
  };
}

export const saveRecord = (record) => run('readwrite', (records) => void records.put(record));

export const deleteRecords = (ids) =>
  run('readwrite', (records) => ids.forEach((id) => records.delete(id)));

export const saveSetting = (key, value) =>
  run('readwrite', (_, settings) => void settings.put(value, key));

/** يستبدل كل البيانات بعملية وحدة: يا تنجح كلها يا ما يتغير شي */
export const replaceAll = (data) =>
  run('readwrite', (records, settings) => {
    records.clear();
    settings.clear();
    data.records.forEach((r) => records.put(r));
    Object.entries(data.settings).forEach(([k, v]) => settings.put(v, k));
  });
