// تعريف المربعات وحقول كل واحد

const date = (label = 'التاريخ') => ({ key: 'date', label, kind: 'date', today: true });
const cost = (label = 'التكلفة (ريال)', required = false) => ({ key: 'cost', label, short: 'التكلفة', kind: 'number', required });
const text = (key, label, extra = {}) => ({ key, label, kind: 'text', ...extra });
const check = (key, label) => ({ key, label, kind: 'check' });
const notes = { key: 'notes', label: 'ملاحظات', kind: 'area' };

export const TYPES = {
  oil: {
    name: 'زيت المحرك', icon: 'oil', color: '#c77800', title: (r) => r.oilType || 'تغيير زيت',
    fields: [cost('كم كلفك؟ (ريال)'), text('oilType', 'نوع العلبة'), date('متى غيرت الزيت؟'),
      { key: 'interval', label: 'بعد كم كيلو أذكرك؟', short: 'التذكير بعد (كيلو)', kind: 'number', required: true, placeholder: 'مثلاً 5000 أو 7000 أو 10000' },
      check('airFilter', 'غيرت فلتر الهواء'), check('acFilter', 'غيرت فلتر المكيف'), notes],
  },
  fuel: {
    name: 'البنزين', icon: 'fuel', color: '#16875a', title: () => 'تعبئة بنزين',
    fields: [cost('المبلغ (ريال)', true), { key: 'liters', label: 'اللترات (اختياري)', kind: 'number' }, date()],
  },
  brake: {
    name: 'زيت الفرامل', icon: 'brake', color: '#d1365c', title: (r) => r.kind || 'تغيير زيت الفرامل',
    fields: [cost(), text('kind', 'النوع'), date(), notes],
  },
  tires: {
    name: 'الكفرات', icon: 'tire', color: '#4d5b75', title: (r) => r.kind || 'كفرات',
    fields: [cost(), text('kind', 'النوع'), date('تاريخ التركيب أو الخدمة'), text('pressure', 'ضغط الهواء'), check('alignment', 'سويت ترصيص'), notes],
  },
  battery: {
    name: 'البطارية', icon: 'battery', color: '#5f8c12', title: (r) => r.kind || 'بطارية',
    fields: [cost(), text('kind', 'النوع'), date('تاريخ التركيب'), { key: 'warrantyEnd', label: 'انتهاء الضمان', kind: 'date' }, notes],
  },
  repair: {
    name: 'الصيانة والأعطال', icon: 'wrench', color: '#d2601a', title: (r) => r.problem,
    fields: [text('problem', 'وش العطل أو الصيانة؟', { required: true }), cost(), date(), text('workshop', 'الورشة'), notes],
  },
  insurance: {
    name: 'التأمين', icon: 'shield', color: '#2266d3', title: (r) => r.company || 'تأمين',
    fields: [text('company', 'شركة التأمين'), cost(), date('تاريخ الدفع'), { key: 'expiry', label: 'تاريخ الانتهاء', kind: 'date', required: true }, notes],
  },
  inspection: {
    name: 'الفحص الدوري', icon: 'clipboard', color: '#7b4bd0', title: () => 'فحص دوري',
    fields: [cost(), { key: 'expiry', label: 'تاريخ الانتهاء', kind: 'date', required: true }, date('تاريخ الفحص'), notes],
  },
  fine: {
    name: 'المخالفات', icon: 'alert', color: '#cc3a2b', title: (r) => r.reason || 'مخالفة',
    fields: [cost('المبلغ (ريال)', true), text('reason', 'السبب'), date(), check('paid', 'مدفوعة')],
  },
  wash: {
    name: 'الغسيل', icon: 'wash', color: '#0b87a8', title: () => 'غسيل',
    fields: [cost('التكلفة (ريال)', true), notes, date()],
  },
};

export const customType = (tile) => ({
  name: tile.name, icon: 'tag', color: '#5a6178', title: () => tile.name, custom: true,
  fields: [cost(), notes, date()],
});
