import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, parseBackup } from '../js/backup.js';

const records = [{ id: 'a', type: 'oil', date: '2026-11-01', cost: 150, photo: 'data:image/jpeg;base64,AA==' }];
const settings = { car: { model: 'corolla', year: 2015 }, parking: null };

test('التصدير ثم الاستيراد يرجع نفس البيانات', () => {
  assert.deepEqual(parseBackup(buildBackup(records, settings)), { records, settings });
});

test('يرفض الملفات الغلط', () => {
  assert.throws(() => parseBackup('abc'));
  assert.throws(() => parseBackup('{"app":"other"}'));
  assert.throws(() => parseBackup(buildBackup([{ id: 'a', type: 'oil' }], {})));
  assert.throws(() => parseBackup(buildBackup([{ ...records[0], photo: 'https://x/y.png' }], {})));
  assert.throws(() => parseBackup(buildBackup([], { tiles: [{}] })));
});
