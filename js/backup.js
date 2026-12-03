// تصدير واستيراد النسخة الاحتياطية، مع فحص الملف قبل أي استبدال

const APP = 'mycar';
const SETTING_KEYS = ['car', 'odometer', 'tiles', 'parking'];

export function buildBackup(records, settings, now = new Date()) {
  return JSON.stringify({ app: APP, version: 1, exportedAt: now.toISOString(), records, settings });
}

const isObject = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
const isPhoto = (v) => v === undefined || (typeof v === 'string' && v.startsWith('data:image/'));
const isOptionalNumber = (v) => v === undefined || Number.isFinite(v);

function validRecord(r) {
  return isObject(r)
    && typeof r.id === 'string' && typeof r.type === 'string' && isDate(r.date)
    && ['cost', 'odometer', 'interval', 'liters', 'createdAt'].every((k) => isOptionalNumber(r[k]))
    && ['expiry', 'warrantyEnd'].every((k) => r[k] === undefined || isDate(r[k]))
    && isPhoto(r.photo);
}

function validSettings(s) {
  const { car, odometer, tiles, parking } = s;
  return (car === undefined || isObject(car))
    && (odometer === undefined || odometer === null
      || (isObject(odometer) && Number.isFinite(odometer.value) && isDate(odometer.date)))
    && (tiles === undefined || (Array.isArray(tiles)
      && tiles.every((t) => isObject(t) && typeof t.id === 'string' && typeof t.name === 'string')))
    && (parking === undefined || parking === null || (isObject(parking)
      && isOptionalNumber(parking.lat) && isOptionalNumber(parking.lng) && isPhoto(parking.photo)));
}

export function parseBackup(text) {
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error('الملف مو نسخة احتياطية صحيحة');
  }
  if (!isObject(data) || data.app !== APP || data.version !== 1
    || !Array.isArray(data.records) || !data.records.every(validRecord)
    || !isObject(data.settings) || !validSettings(data.settings)) {
    throw new Error('الملف مو نسخة احتياطية صحيحة');
  }
  const settings = Object.fromEntries(
    SETTING_KEYS.filter((k) => data.settings[k] !== undefined).map((k) => [k, data.settings[k]]),
  );
  return { records: data.records, settings };
}
