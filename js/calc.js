// دوال الحساب: بدون أي اعتماد على المتصفح عشان تنختبر بـ node --test

export const OIL_WARN_KM = 500;
export const DATE_WARN_DAYS = 30;
export const ODOMETER_STALE_DAYS = 14;

const ARABIC_DIGITS = /[٠-٩۰-۹]/g;

/** يحول النص لرقم، ويقبل الأرقام العربية. يرجع null إذا فاضي أو غلط */
export function parseNumber(value) {
  const text = String(value ?? '')
    .replace(ARABIC_DIGITS, (d) => String(d.charCodeAt(0) & 0xf))
    .replace(/٫/g, '.')
    .replace(/[,٬\s]/g, '');
  if (!/^\d+(\.\d+)?$/.test(text)) return null;
  return Number(text);
}

/** تاريخ اليوم بتوقيت الجهاز بصيغة YYYY-MM-DD */
export function todayStr(now = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function daysBetween(from, to) {
  return Math.round((Date.parse(to) - Date.parse(from)) / 86400000);
}

export function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + delta, 1));
  return d.toISOString().slice(0, 7);
}

const newest = (a, b) => b.date.localeCompare(a.date) || (b.createdAt || 0) - (a.createdAt || 0);

export function sortNewest(records) {
  return [...records].sort(newest);
}

export function latestOf(records, type) {
  return sortNewest(records.filter((r) => r.type === type))[0] || null;
}

/**
 * العداد الحالي = اللي انكتب بالرئيسية.
 * السجلات اللي نسخت العداد منها (odometerCopied) ما تعتبر قراءة جديدة،
 * وقراءات السجلات القديمة تنحسب إذا كانت أحدث
 */
export function currentOdometer(records, manual) {
  const readings = records
    .filter((r) => Number.isFinite(r.odometer) && !(manual && r.odometerCopied))
    .map((r) => ({ value: r.odometer, date: r.date, createdAt: r.createdAt }));
  if (manual) readings.push(manual);
  return readings.length ? sortNewest(readings)[0].value : null;
}

/** كم يوم مر على آخر تحديث للعداد، إذا صار قديم. غير كذا null */
export function odometerAge(records, manual, today) {
  const last = manual?.date
    ?? sortNewest(records.filter((r) => Number.isFinite(r.odometer)))[0]?.date;
  if (!last) return null;
  const days = daysBetween(last, today);
  return days >= ODOMETER_STALE_DAYS ? days : null;
}

export function oilStatus(records, manual) {
  const oil = latestOf(records, 'oil');
  if (!oil || !Number.isFinite(oil.odometer) || !Number.isFinite(oil.interval)) return null;
  const due = oil.odometer + oil.interval;
  const current = currentOdometer(records, manual) ?? oil.odometer;
  const remaining = due - current;
  const level = remaining <= 0 ? 'red' : remaining <= OIL_WARN_KM ? 'yellow' : 'green';
  return { due, current, remaining, level };
}

export function dateStatus(expiry, today) {
  if (!expiry) return null;
  const days = daysBetween(today, expiry);
  const level = days < 0 ? 'red' : days <= DATE_WARN_DAYS ? 'yellow' : 'green';
  return { days, level, expiry };
}

/** أبعد تاريخ انتهاء بين سجلات النوع (التأمين والفحص) */
export function latestExpiry(records, type) {
  return records
    .filter((r) => r.type === type && r.expiry)
    .map((r) => r.expiry)
    .sort()
    .pop() || null;
}

/** مجموع التكاليف للسجلات اللي تاريخها يبدأ بـ prefix (شهر YYYY-MM أو سنة YYYY) */
export function totals(records, prefix) {
  const byType = {};
  let total = 0;
  for (const r of records) {
    if (!r.date?.startsWith(prefix) || !Number.isFinite(r.cost)) continue;
    byType[r.type] = (byType[r.type] || 0) + r.cost;
    total += r.cost;
  }
  return { total, byType };
}
