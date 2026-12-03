import * as db from './db.js';
import {
  parseNumber, todayStr, shiftMonth, sortNewest, latestOf, currentOdometer,
  oilStatus, dateStatus, latestExpiry, totals, odometerAge,
} from './calc.js';
import { TYPES, customType } from './types.js';
import { h, money, toast, openForm, photoField, showPhoto } from './ui.js';
import { parkingView } from './parking.js';
import { icon } from './icons.js';
import { buildBackup, parseBackup } from './backup.js';

const view = document.getElementById('view');
const nav = document.getElementById('tabs');
let navigated = false;
let state = { records: [], settings: {} };
let summaryMonth = todayStr().slice(0, 7);

const carName = () => state.settings.car?.name || state.settings.car?.customName || '';
const customTiles = () => state.settings.tiles || [];
const odometerNow = () => currentOdometer(state.records, state.settings.odometer);

function typeOf(key) {
  if (TYPES[key]) return TYPES[key];
  const tile = customTiles().find((t) => `custom:${t.id}` === key);
  return tile ? customType(tile) : null;
}

const allTypeKeys = () => [...Object.keys(TYPES), ...customTiles().map((t) => `custom:${t.id}`)];

async function refresh() {
  state = await db.loadAll();
  render();
}

async function setSetting(key, value) {
  await db.saveSetting(key, value);
  await refresh();
}

// ───────── التنبيهات ─────────

function daysText(days) {
  if (days < 0) return `انتهى من ${-days} يوم`;
  if (days === 0) return 'ينتهي اليوم';
  return `باقي ${days} يوم`;
}

function tileStatus(key) {
  const records = state.records.filter((r) => r.type === key);
  const latest = latestOf(records, key);
  if (key === 'oil') {
    const s = oilStatus(state.records, state.settings.odometer);
    if (!s) return { line: 'ما سجلت تغيير زيت' };
    return {
      level: s.level,
      line: s.level === 'red' ? `غيّر زيتك! وصلت ${s.due}` : `إذا وصل العداد ${s.due} غيّر زيتك`,
      sub: s.remaining > 0 ? `باقي ${s.remaining} كيلو` : s.remaining === 0 ? 'وصلت الموعد' : `تجاوزت بـ ${-s.remaining} كيلو`,
    };
  }
  if (key === 'fuel') {
    const month = todayStr().slice(0, 7);
    const now = totals(records, month).total;
    const before = totals(records, shiftMonth(month, -1)).total;
    return { line: `هذا الشهر: ${money(now)}`, sub: `الشهر اللي قبله: ${money(before)}` };
  }
  if (key === 'insurance' || key === 'inspection') {
    const s = dateStatus(latestExpiry(records, key), todayStr());
    return s ? { level: s.level, line: daysText(s.days), sub: `ينتهي ${s.expiry}` } : { line: 'ما سجلت تاريخ' };
  }
  if (key === 'battery' && latest?.warrantyEnd) {
    const s = dateStatus(latest.warrantyEnd, todayStr());
    return { level: s.level, line: `الضمان: ${daysText(s.days)}`, sub: latest.kind };
  }
  if (key === 'fine') {
    const unpaid = records.filter((r) => !r.paid);
    if (unpaid.length) {
      return { level: 'red', line: `غير مدفوعة: ${unpaid.length}`, sub: money(unpaid.reduce((sum, r) => sum + (r.cost || 0), 0)) };
    }
    return { line: records.length ? 'كلها مدفوعة' : 'ما فيه مخالفات' };
  }
  if (!latest) return { line: 'ما فيه سجلات' };
  return { line: `آخر مرة: ${latest.date}`, sub: Number.isFinite(latest.cost) ? money(latest.cost) : undefined };
}

// ───────── الصفحات ─────────

const BADGES = { green: 'تمام', yellow: 'قرّب', red: 'الحين!' };

function row(key, look, { line, sub, level } = {}) {
  return h('a', { className: `row ${level || ''}`, href: `#/t/${key}`, style: `--c:${look.color}` },
    h('span', { className: 'row-icon' }, icon(look.icon)),
    h('span', { className: 'row-text' },
      h('strong', {}, look.name),
      h('span', { className: 'line' }, line || ''),
      sub && h('span', { className: 'sub' }, sub)),
    level && h('span', { className: 'badge' }, BADGES[level]));
}

function hero() {
  const name = carName();
  const odometer = odometerNow();
  const age = odometerAge(state.records, state.settings.odometer, todayStr());
  return h('section', { className: 'hero' },
    h('h1', {}, h('button', { className: 'car-name', onclick: editCarName },
      name || 'اكتب اسم سيارتك', h('span', { ariaHidden: 'true' }, ' ✎'))),
    h('div', { className: 'odo' },
      h('span', { className: 'odo-value' }, odometer === null ? '------' : String(odometer)),
      h('span', {}, 'كم'),
      h('button', { className: 'btn small', onclick: () => editOdometer() }, 'حدّث العداد')),
    age !== null && h('p', { className: 'stale' }, `مر ${age} يوم على آخر تحديث، حدّث العداد`));
}

const MAIN_KEYS = ['oil', 'fuel', 'insurance', 'fine'];
const URGENCY = { red: 0, yellow: 1 };

function home() {
  const items = allTypeKeys()
    .map((key) => ({ key, status: tileStatus(key) }))
    .filter(({ key, status }) => MAIN_KEYS.includes(key) || status.level in URGENCY)
    .sort((a, b) => (URGENCY[a.status.level] ?? 2) - (URGENCY[b.status.level] ?? 2));
  return [
    h('div', { className: 'top' },
      h('a', { className: 'link', href: '#/settings' }, icon('gear'), 'الإعدادات')),
    hero(),
    h('div', { className: 'list' }, items.map(({ key, status }) => row(key, typeOf(key), status))),
  ];
}

function sectionsPage() {
  return [
    header('الأقسام', 'list', false),
    h('div', { className: 'list' }, allTypeKeys().map((key) => row(key, typeOf(key), tileStatus(key)))),
    h('button', { className: 'btn add', onclick: () => editTile() }, icon('plus'), 'قسم جديد'),
  ];
}

function pickRecordType() {
  const dialog = h('dialog', { className: 'sheet picker', onclose: () => dialog.remove() },
    h('h2', {}, 'وش تبي تسجل؟'),
    h('div', { className: 'choices' }, allTypeKeys().map((key) => {
      const type = typeOf(key);
      return h('button', {
        className: 'choice', style: `--c:${type.color}`,
        onclick: () => { dialog.close(); editRecord(key); },
      }, h('span', { className: 'row-icon' }, icon(type.icon)), type.name);
    })),
    h('button', { className: 'btn', onclick: () => dialog.close() }, 'إلغاء'));
  document.body.append(dialog);
  dialog.showModal();
}

function renderTabs(page) {
  const active = { sections: 'sections', t: 'sections', summary: 'summary', parking: 'parking' }[page] || '';
  const tab = (id, iconName, label) => h('a', {
    className: 'tab', href: `#/${id}`, ariaCurrent: id === active ? 'page' : undefined,
  }, icon(iconName), label);
  nav.replaceChildren(
    tab('', 'home', 'الرئيسية'),
    tab('sections', 'list', 'الأقسام'),
    h('button', { className: 'fab', ariaLabel: 'سجل جديد', onclick: pickRecordType }, icon('plus')),
    tab('summary', 'wallet', 'المصاريف'),
    tab('parking', 'parking', 'الموقف'));
}

const goBack = () => { if (navigated) history.back(); else location.hash = '#/'; };

const header = (title, iconName, back = true) => h('header', { className: 'page-head' },
  back && h('button', { className: 'btn small', onclick: goBack }, '→ رجوع'),
  h('h1', { className: 'title' }, icon(iconName), title));

const ODOMETER_FIELD = { key: 'odometer', label: 'العداد وقت التغيير (للتصحيح)', short: 'العداد', kind: 'number', required: true };

function recordCard(type, record) {
  const details = type.fields.filter((f) => f.key !== 'date' && f.kind !== 'check' && record[f.key] !== undefined);
  if (record.odometer !== undefined) details.push(ODOMETER_FIELD);
  return h('article', { className: 'card' },
    h('div', { className: 'card-head' }, h('h3', {}, type.title(record)), h('time', {}, record.date)),
    h('dl', {}, details.map((f) => [
      h('dt', {}, f.short || f.label.replace(/ \(.*\)|؟/g, '')),
      h('dd', {}, f.key === 'cost' ? money(record.cost) : String(record[f.key])),
    ])),
    h('div', { className: 'chips' }, type.fields.filter((f) => f.kind === 'check').map((f) =>
      h('span', { className: record[f.key] ? 'chip on' : 'chip' }, `${record[f.key] ? '✓' : '✗'} ${f.label}`))),
    record.photo && h('img', { className: 'thumb', src: record.photo, alt: 'صورة الفاتورة', onclick: () => showPhoto(record.photo) }),
    h('div', { className: 'actions' },
      h('button', { className: 'btn small', onclick: () => editRecord(record.type, record) }, 'تعديل'),
      h('button', {
        className: 'btn small danger',
        onclick: async () => {
          if (!confirm('تحذف هذا السجل؟')) return;
          await db.deleteRecords([record.id]);
          await refresh();
        },
      }, 'حذف')));
}

function typePage(key) {
  const type = typeOf(key);
  const records = sortNewest(state.records.filter((r) => r.type === key));
  const status = tileStatus(key);
  return [
    header(type.name, type.icon),
    records.length > 0 && h('div', { className: `banner ${status.level || ''}` },
      h('strong', {}, status.line), status.sub && h('span', {}, status.sub)),
    h('button', { className: 'btn primary big', onclick: () => editRecord(key) }, '＋ سجل جديد'),
    type.custom && h('div', { className: 'actions' },
      h('button', { className: 'btn small', onclick: () => editTile(key.slice(7)) }, 'تعديل الاسم'),
      h('button', { className: 'btn small danger', onclick: () => removeTile(key.slice(7)) }, 'حذف القسم')),
    records.length ? records.map((r) => recordCard(type, r)) : h('p', { className: 'empty' }, 'ما فيه سجلات للحين.'),
  ];
}

function summaryPage() {
  const month = totals(state.records, summaryMonth);
  const year = totals(state.records, summaryMonth.slice(0, 4));
  const move = (delta) => { summaryMonth = shiftMonth(summaryMonth, delta); render(); };
  const breakdown = (title, data) => {
    const rows = Object.entries(data.byType).sort((a, b) => b[1] - a[1]);
    return h('article', { className: 'card' },
      h('div', { className: 'card-head' }, h('h3', {}, title), h('strong', {}, money(data.total))),
      rows.length ? rows.map(([key, value]) => h('div', { className: 'bar-row' },
        h('span', {}, typeOf(key)?.name || 'أخرى'),
        h('span', {}, money(value)),
        h('div', { className: 'bar' }, h('i', { style: `width:${data.total ? (value / data.total) * 100 : 0}%` }))))
        : h('p', { className: 'empty' }, 'ما فيه مصاريف'));
  };
  return [
    header('ملخص المصاريف', 'wallet', false),
    h('div', { className: 'month-nav' },
      h('button', { className: 'btn small', onclick: () => move(-1) }, 'السابق'),
      h('strong', {}, summaryMonth),
      h('button', { className: 'btn small', onclick: () => move(1) }, 'التالي')),
    breakdown(`شهر ${summaryMonth}`, month),
    breakdown(`سنة ${summaryMonth.slice(0, 4)}`, year),
  ];
}

function settingsPage() {
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true });
  file.addEventListener('change', async () => {
    if (!file.files[0]) return;
    try {
      const data = parseBackup(await file.files[0].text());
      if (!confirm(`النسخة فيها ${data.records.length} سجل، وبتحل محل بياناتك الحالية (${state.records.length} سجل). تكمل؟`)) return;
      await db.replaceAll(data);
      await refresh();
      toast('رجعت بياناتك');
    } catch (e) {
      toast(e?.message || 'ما قدرت أستورد الملف');
    } finally {
      file.value = '';
    }
  });
  const download = () => {
    const url = URL.createObjectURL(new Blob([buildBackup(state.records, state.settings)], { type: 'application/json' }));
    h('a', { href: url, download: `mycar-backup-${todayStr()}.json` }).click();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  return [
    header('الإعدادات', 'gear'),
    h('article', { className: 'card' },
      h('h3', {}, 'نسخة احتياطية'),
      h('p', { className: 'hint' }, 'بياناتك محفوظة بهذا الجهاز فقط. صدّر نسخة كل فترة واحفظها بمكان آمن.'),
      h('div', { className: 'actions' },
        h('button', { className: 'btn primary', onclick: download }, 'تصدير'),
        h('button', { className: 'btn', onclick: () => file.click() }, 'استيراد')),
      file),
  ];
}

// ───────── النماذج ─────────

function buildInput(field, record) {
  const value = record ? record[field.key] : field.today ? todayStr() : undefined;
  if (field.kind === 'check') {
    const input = h('input', { type: 'checkbox', name: field.key, checked: Boolean(value) });
    return { input, element: h('label', { className: 'check' }, input, field.label) };
  }
  const input = field.kind === 'area'
    ? h('textarea', { name: field.key, rows: 2 })
    : h('input', {
      name: field.key,
      type: field.kind === 'date' ? 'date' : 'text',
      inputMode: field.kind === 'number' ? 'decimal' : undefined,
      placeholder: field.placeholder,
      autocomplete: 'off',
    });
  input.value = value ?? '';
  return { input, element: h('div', { className: 'field' }, h('label', {}, field.label, input)) };
}

function readFields(fields, inputs) {
  const data = {};
  for (const field of fields) {
    const { input } = inputs[field.key];
    if (field.kind === 'check') { data[field.key] = input.checked; continue; }
    const raw = input.value.trim();
    if (!raw) {
      if (field.today) data[field.key] = todayStr();
      if (field.required) throw new Error(`عبّ خانة: ${field.label}`);
      continue;
    }
    if (field.kind === 'number') {
      const n = parseNumber(raw);
      if (n === null) throw new Error(`اكتب رقم صحيح في: ${field.label}`);
      data[field.key] = n;
    } else data[field.key] = raw;
  }
  if (data.interval === 0) throw new Error('اكتب بعد كم كيلو أذكرك');
  return data;
}

function editRecord(key, record) {
  // سجل زيت جديد يحتاج العداد: إذا ما انكتب للحين نطلبه أول
  if (key === 'oil' && !record && odometerNow() === null) {
    editOdometer(() => editRecord(key));
    return;
  }
  const type = typeOf(key);
  const fields = key === 'oil' && record ? [...type.fields, ODOMETER_FIELD] : type.fields;
  const inputs = Object.fromEntries(fields.map((f) => [f.key, buildInput(f, record)]));
  const photo = photoField(record?.photo);
  const content = [fields.map((f) => inputs[f.key].element), photo.element];

  if (key === 'oil') {
    const hint = h('p', { className: 'banner' });
    const update = () => {
      const odo = record ? parseNumber(inputs.odometer.input.value) : odometerNow();
      const interval = parseNumber(inputs.interval.input.value);
      hint.hidden = odo === null;
      const base = record ? '' : `العداد الحالي ${odo}`;
      const due = interval ? `إذا وصل العداد ${odo + interval} غيّر زيتك` : '';
      hint.textContent = [base, due].filter(Boolean).join('، ');
      hint.hidden ||= !hint.textContent;
    };
    inputs.odometer?.input.addEventListener('input', update);
    inputs.interval.input.addEventListener('input', update);
    update();
    content.splice(1, 0, hint);
  }

  openForm(record ? `تعديل: ${type.name}` : type.name, content.flat(), async () => {
    const data = readFields(fields, inputs);
    const image = await photo.value();
    // العداد ينكتب من الرئيسية: السجل الجديد ياخذه تلقائياً، والقديم يحتفظ بقراءته
    const auto = record ? record.odometer
      : key === 'oil' || data.date === todayStr() ? odometerNow() : null;
    await db.saveRecord({
      ...(Number.isFinite(auto) ? { odometer: auto } : {}),
      ...data,
      ...(Number.isFinite(data.odometer ?? auto) ? { odometerCopied: record && key !== 'oil' ? Boolean(record.odometerCopied) : true } : {}),
      ...(image ? { photo: image } : {}),
      id: record?.id || crypto.randomUUID(),
      type: key,
      createdAt: record?.createdAt || Date.now(),
    });
    await refresh();
    toast('انحفظ');
  });
}

function editOdometer(then) {
  const input = h('input', { type: 'text', inputMode: 'numeric', value: odometerNow() ?? '', autocomplete: 'off' });
  openForm('حدّث العداد', h('div', { className: 'field' }, h('label', {}, 'كم العداد الحين؟', input)), async () => {
    const value = parseNumber(input.value);
    if (value === null) throw new Error('اكتب رقم العداد');
    await setSetting('odometer', { value, date: todayStr(), createdAt: Date.now() });
    then?.();
  });
}

function editCarName() {
  const input = h('input', { type: 'text', value: carName(), placeholder: 'مثلاً: كورولا 2015', maxLength: 40, autocomplete: 'off' });
  openForm('اسم سيارتك', h('div', { className: 'field' }, h('label', {}, 'اكتب اسم سيارتك', input)), async () => {
    const name = input.value.trim();
    if (!name) throw new Error('اكتب اسم سيارتك');
    await setSetting('car', { name });
  });
}

function editTile(id) {
  const existing = customTiles().find((t) => t.id === id);
  const input = h('input', { type: 'text', value: existing?.name || '', placeholder: 'مثلاً: تظليل', maxLength: 30 });
  openForm(existing ? 'تعديل اسم القسم' : 'قسم جديد', h('div', { className: 'field' }, h('label', {}, 'اسم القسم', input)), async () => {
    const name = input.value.trim();
    if (!name) throw new Error('اكتب اسم القسم');
    const tiles = existing
      ? customTiles().map((t) => (t.id === id ? { ...t, name } : t))
      : [...customTiles(), { id: crypto.randomUUID(), name }];
    await setSetting('tiles', tiles);
  });
}

async function removeTile(id) {
  const ids = state.records.filter((r) => r.type === `custom:${id}`).map((r) => r.id);
  if (!confirm(`تحذف القسم ومعه ${ids.length} سجل؟`)) return;
  await db.deleteRecords(ids);
  await db.saveSetting('tiles', customTiles().filter((t) => t.id !== id));
  location.replace('#/sections');
  await refresh();
}

// ───────── التنقل ─────────

function render() {
  const [, page, key] = location.hash.split('/');
  let content;
  if (page === 't' && typeOf(key)) content = typePage(key);
  else if (page === 'parking') content = [header('وين وقفت سيارتي', 'parking', false), ...parkingView(state.settings.parking, (p) => setSetting('parking', p))];
  else if (page === 'sections') content = sectionsPage();
  else if (page === 'summary') content = summaryPage();
  else if (page === 'settings') content = settingsPage();
  else content = home();
  view.replaceChildren(...content.flat().filter(Boolean));
  renderTabs(page);
}

window.addEventListener('hashchange', () => {
  navigated = true;
  document.querySelectorAll('dialog').forEach((d) => d.close());
  render();
  window.scrollTo(0, 0);
});

// إذا رجعت للتطبيق بيوم ثاني، تتحدث التنبيهات
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && !document.querySelector('dialog[open]')) render();
});

refresh().catch(() => {
  view.textContent = 'ما قدرت أفتح مخزن البيانات. تأكد إنك مو بوضع التصفح الخاص.';
});
navigator.storage?.persist?.();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
