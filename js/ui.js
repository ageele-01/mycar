// أدوات صغيرة لبناء الواجهة. نصوص المستخدم تنضاف كنص فقط، مو HTML

export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key in el && key !== 'list') el[key] = value;
    else el.setAttribute(key, value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export const money = (n) => `${n.toLocaleString('en-US', { maximumFractionDigits: 2 })} ريال`;

export function toast(message) {
  document.querySelector('.toast')?.remove();
  const el = h('div', { className: 'toast', role: 'status' }, message);
  (document.querySelector('dialog[open]') || document.body).append(el);
  setTimeout(() => el.remove(), 3500);
}

/** يصغر الصورة قبل الحفظ عشان ما تاخذ مساحة */
export async function shrinkImage(file, max = 1280) {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, max / Math.max(img.width, img.height));
    const canvas = h('canvas', {
      width: Math.round(img.width * scale),
      height: Math.round(img.height * scale),
    });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.7);
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function showPhoto(src) {
  const dialog = h('dialog', { className: 'viewer', onclose: () => dialog.remove() },
    h('img', { src, alt: 'الصورة المرفقة' }),
    h('button', { className: 'btn', onclick: () => dialog.close() }, 'إغلاق'));
  document.body.append(dialog);
  dialog.showModal();
}

/** حقل رفع صورة. يرجع العنصر ودالة تعطي الصورة الحالية */
export function photoField(initial, label = 'صورة الفاتورة (اختياري)') {
  let photo = initial;
  let pending = Promise.resolve();
  const preview = h('div', { className: 'photo-preview' });
  const input = h('input', { type: 'file', accept: 'image/*' });
  const draw = () => {
    preview.replaceChildren(...(photo ? [
      h('img', { src: photo, alt: 'معاينة الصورة', onclick: () => showPhoto(photo) }),
      h('button', { type: 'button', className: 'link danger', onclick: () => { photo = undefined; input.value = ''; draw(); } }, 'شيل الصورة'),
    ] : []));
  };
  input.addEventListener('change', () => {
    const file = input.files[0];
    if (!file) return;
    pending = shrinkImage(file)
      .then((data) => { photo = data; draw(); })
      .catch(() => toast('ما قدرت أقرأ الصورة'));
  });
  draw();
  return {
    element: h('div', { className: 'field' }, h('label', {}, label, input), preview),
    value: async () => { await pending; return photo; },
  };
}

/** نافذة نموذج. onSave يرمي Error برسالة إذا المدخلات غلط */
export function openForm(title, content, onSave) {
  const error = h('p', { className: 'error', role: 'alert' });
  const save = h('button', { className: 'btn primary', type: 'submit' }, 'حفظ');
  const form = h('form', {
    noValidate: true,
    onsubmit: async (event) => {
      event.preventDefault();
      save.disabled = true;
      try {
        await onSave();
        dialog.close();
      } catch (e) {
        error.textContent = e?.name === 'QuotaExceededError' ? 'مساحة الجهاز ما تكفي' : e?.message || 'صار خطأ بالحفظ';
        error.scrollIntoView({ block: 'nearest' });
      } finally {
        save.disabled = false;
      }
    },
  },
  h('h2', {}, title),
  content,
  error,
  h('div', { className: 'actions' }, save,
    h('button', { className: 'btn', type: 'button', onclick: () => dialog.close() }, 'إلغاء')));
  const dialog = h('dialog', { className: 'sheet', onclose: () => dialog.remove() }, form);
  document.body.append(dialog);
  dialog.showModal();
}
