// "وين وقفت سيارتي": موقع من المتصفح مع ملاحظة وصورة

import { h, openForm, photoField, showPhoto, toast } from './ui.js';
import { icon } from './icons.js';

function getPosition() {
  return new Promise((resolve) => {
    if (!navigator.geolocation) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: Math.round(coords.accuracy) }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 },
    );
  });
}

const mapsUrl = (p) => `https://www.google.com/maps/dir/?api=1&destination=${Number(p.lat)},${Number(p.lng)}&travelmode=walking`;
const hasLocation = (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lng);
const when = (p) => new Date(p.at).toLocaleString('ar-SA-u-ca-gregory-nu-latn', { dateStyle: 'medium', timeStyle: 'short' });

export function parkingSummary(parking) {
  if (!parking) return 'ما حفظت موقف';
  return parking.note || (hasLocation(parking) ? 'الموقع محفوظ' : 'محفوظ بدون موقع');
}

function edit(parking, save, location) {
  const note = h('input', { type: 'text', value: parking?.note || '', placeholder: 'مثلاً: الدور الثاني، عمود B4' });
  const photo = photoField(parking?.photo, 'صورة للمكان (اختياري)');
  const status = h('p', { className: 'hint' });
  let position = location ? null : parking;
  let locating = Promise.resolve();
  if (location) {
    status.textContent = 'جاري تحديد موقعك...';
    locating = getPosition().then((found) => {
      position = found;
      status.textContent = found
        ? `تم تحديد الموقع (دقة ${found.accuracy} متر تقريباً)`
        : 'ما قدرت أحدد الموقع. تقدر تحفظ الملاحظة والصورة بدونه';
    });
  }
  openForm(location ? 'احفظ موقفي' : 'تعديل الموقف',
    [status, h('div', { className: 'field' }, h('label', {}, 'ملاحظة', note)), photo.element],
    async () => {
      await locating;
      const image = await photo.value();
      if (!hasLocation(position) && !note.value.trim() && !image) throw new Error('اكتب ملاحظة أو أضف صورة');
      await save({
        ...(hasLocation(position) ? { lat: position.lat, lng: position.lng } : {}),
        note: note.value.trim(),
        photo: image,
        at: location ? Date.now() : parking.at,
      });
      toast('انحفظ الموقف');
    });
}

export function parkingView(parking, save) {
  const saveButton = h('button', { className: 'btn primary big', onclick: () => edit(null, save, true) }, icon('pin'), 'احفظ موقفي');
  if (!parking) return [h('p', { className: 'empty' }, 'لما توقف سيارتك اضغط الزر وأنا أحفظ لك مكانها.'), saveButton];
  return [
    h('article', { className: 'card' },
      h('h3', {}, parking.note || 'موقف سيارتك'),
      h('p', { className: 'hint' }, `انحفظ: ${when(parking)}`),
      !hasLocation(parking) && h('p', { className: 'hint' }, 'محفوظ بدون موقع على الخريطة'),
      parking.photo && h('img', { className: 'parking-photo', src: parking.photo, alt: 'صورة الموقف', onclick: () => showPhoto(parking.photo) }),
      h('div', { className: 'actions' },
        hasLocation(parking) && h('a', { className: 'btn primary', href: mapsUrl(parking), target: '_blank', rel: 'noopener' }, icon('navigate'), 'ودّني لها'),
        h('button', { className: 'btn', onclick: () => edit(parking, save, false) }, 'تعديل'),
        h('button', { className: 'btn danger', onclick: () => confirm('تمسح الموقف المحفوظ؟') && save(null) }, 'مسح'))),
    saveButton,
  ];
}
