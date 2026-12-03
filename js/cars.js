// قائمة أشهر السيارات

export const CARS = [
  { id: 'corolla', name: 'تويوتا كورولا' },
  { id: 'camry', name: 'تويوتا كامري' },
  { id: 'yaris', name: 'تويوتا يارس' },
  { id: 'hilux', name: 'تويوتا هايلكس' },
  { id: 'landcruiser', name: 'تويوتا لاندكروزر' },
  { id: 'accent', name: 'هيونداي أكسنت' },
  { id: 'elantra', name: 'هيونداي النترا' },
  { id: 'sonata', name: 'هيونداي سوناتا' },
  { id: 'sunny', name: 'نيسان صني' },
  { id: 'altima', name: 'نيسان التيما' },
  { id: 'patrol', name: 'نيسان باترول' },
  { id: 'cerato', name: 'كيا سيراتو' },
  { id: 'accord', name: 'هوندا أكورد' },
  { id: 'civic', name: 'هوندا سيفيك' },
  { id: 'taurus', name: 'فورد تورس' },
  { id: 'tahoe', name: 'شفروليه تاهو' },
  { id: 'yukon', name: 'GMC يوكن' },
  { id: 'mazda6', name: 'مازدا 6' },
  { id: 'other', name: 'سيارة ثانية' },
];

export const DEFAULT_CAR = { model: 'corolla', year: 2015, customName: '' };

export const carName = (car) =>
  car.model === 'other'
    ? car.customName || 'سيارتي'
    : (CARS.find((c) => c.id === car.model) || CARS[0]).name;
