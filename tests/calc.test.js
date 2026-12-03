import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseNumber, todayStr, shiftMonth, currentOdometer, oilStatus,
  dateStatus, latestExpiry, totals, odometerAge,
} from '../js/calc.js';

const oil = { type: 'oil', date: '2026-11-01', createdAt: 1, odometer: 200000, interval: 5000, cost: 150 };
const fuel = (odometer, date = '2026-11-20', createdAt = 2) => ({ type: 'fuel', date, createdAt, odometer, cost: 90 });

test('موعد الزيت = العداد + الفاصل', () => {
  assert.deepEqual(oilStatus([oil]), { due: 205000, current: 200000, remaining: 5000, level: 'green' });
});

test('ألوان تنبيه الزيت', () => {
  assert.equal(oilStatus([oil, fuel(204499)]).level, 'green');
  assert.equal(oilStatus([oil, fuel(204500)]).level, 'yellow');
  assert.equal(oilStatus([oil, fuel(204600)]).level, 'yellow');
  assert.equal(oilStatus([oil, fuel(205000)]).level, 'red');
  assert.equal(oilStatus([fuel(1)]), null);
});

test('سجل بتاريخ قديم ما يغير العداد الحالي', () => {
  assert.equal(currentOdometer([oil, fuel(150000, '2026-01-01', 99)]), 200000);
});

test('التحديث اليدوي الأحدث يصحح قراءة غلط', () => {
  const records = [oil, fuel(2040000)];
  assert.equal(currentOdometer(records, { value: 204000, date: '2026-11-20', createdAt: 3 }), 204000);
  assert.equal(currentOdometer([], null), null);
});

test('تصحيح عداد سجل الزيت ما يغير العداد الحالي', () => {
  const manual = { value: 205000, date: '2026-11-01', createdAt: 0 };
  const corrected = { ...oil, odometer: 204000, odometerCopied: true };
  assert.equal(currentOdometer([corrected], manual), 205000);
  assert.equal(oilStatus([corrected], manual).due, 209000);
  assert.equal(currentOdometer([corrected], null), 204000);
});

test('تذكير تحديث العداد', () => {
  const manual = { value: 205000, date: '2026-11-19', createdAt: 5 };
  assert.equal(odometerAge([], manual, '2026-12-02'), null); // 13 يوم
  assert.equal(odometerAge([], manual, '2026-12-03'), 14);
  assert.equal(odometerAge([oil], null, '2026-12-03'), 32);
  assert.equal(odometerAge([], null, '2026-12-03'), null);
  // سجل جديد ياخذ العداد تلقائياً ما يعتبر تحديث
  assert.equal(odometerAge([fuel(205000, '2026-12-03')], manual, '2026-12-03'), 14);
});

test('تنبيه التواريخ', () => {
  assert.equal(dateStatus('2027-01-02', '2026-12-03').level, 'yellow'); // 30 يوم
  assert.equal(dateStatus('2027-01-03', '2026-12-03').level, 'green'); // 31 يوم
  assert.equal(dateStatus('2026-12-03', '2026-12-03').level, 'yellow');
  assert.equal(dateStatus('2026-12-02', '2026-12-03').level, 'red');
  assert.equal(dateStatus(undefined, '2026-12-03'), null);
});

test('أبعد تاريخ انتهاء', () => {
  const r = [{ type: 'insurance', expiry: '2027-05-01' }, { type: 'insurance', expiry: '2026-05-01' }];
  assert.equal(latestExpiry(r, 'insurance'), '2027-05-01');
  assert.equal(latestExpiry(r, 'inspection'), null);
});

test('مجاميع الشهر والسنة', () => {
  const r = [oil, fuel(1), fuel(2, '2026-12-01'), fuel(3, '2025-11-01')];
  assert.deepEqual(totals(r, '2026-11'), { total: 240, byType: { oil: 150, fuel: 90 } });
  assert.equal(totals(r, '2026').total, 330);
});

test('الأرقام العربية والتواريخ', () => {
  assert.equal(parseNumber('٢٠٠٠٠٠'), 200000);
  assert.equal(parseNumber('۱۲٫۵'), 12.5);
  assert.equal(parseNumber('200,000'), 200000);
  assert.equal(parseNumber(''), null);
  assert.equal(parseNumber('-5'), null);
  assert.equal(shiftMonth('2026-01', -1), '2025-12');
  assert.equal(todayStr(new Date(2026, 0, 5)), '2026-01-05');
});
