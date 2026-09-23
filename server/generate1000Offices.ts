import fs from 'fs';
import path from 'path';
import { PostOffice, SurveyData, SurveyResponseRecord } from '../src/types/survey';
import { EGYPT_GOVERNORATE_CENTROIDS } from '../src/utils/coordinates';

// Realistic Egyptian Towns, Neighborhoods & Districts per Governorate
const GOVERNORATE_DISTRICTS: Record<string, { sector: string; area: string; postalPrefix: string; districts: string[] }> = {
  'القاهرة': {
    sector: 'قطاع بريد القاهرة الكبرى',
    area: 'منطقة بريد وسط وغرب القاهرة',
    postalPrefix: '11',
    districts: [
      'العتبة', 'الأهرام الظاهر', 'السيدة زينب', 'باب اللوق', 'المعادي', 'مصر الجديدة', 'مدينة نصر أول', 'مدينة نصر ثان',
      'الزمالك', 'شبرا مصر', 'الروضة', 'عين شمس', 'المطرية', 'حلوان', 'التبين', 'المقطم', 'التجمع الخامس', 'التجمع الأول',
      'الشروق', 'بدر', 'الرحاب', 'مدينتي', 'العباسية', 'الوايلي', 'المرج', 'حدائق القبة', 'الزيتون', 'مصر القديمة',
      'البساتين', 'دار السلام', 'الجمالية', 'الدرب الأحمر', 'الموسكي', 'الأزبكية', 'بولاق أبو العلا', 'منشأة ناصر',
      'طرة', 'المعصرة', '15 مايو', 'النزهة', 'قصر النيل', 'الأميرية', 'الزاوية الحمراء', 'روض الفرج', 'الساحل',
    ],
  },
  'الجيزة': {
    sector: 'قطاع بريد القاهرة الكبرى',
    area: 'منطقة بريد الجيزة',
    postalPrefix: '12',
    districts: [
      'شارع مراد الرئيسي', 'الدقي', 'العجوزة', 'المهندسين', 'الهرم الرئيسي', 'فيصل', 'العمرانية', 'الطالبية',
      'بولاق الدكرور', 'إمبابة', 'الوراق', 'أوسيم', 'منشأة القناطر', 'كرداسة', 'أكتوبر الحي الأول', 'أكتوبر الحي السابع',
      'أكتوبر الحصري', 'الشيخ زايد الحي الأول', 'الشيخ زايد الحي الثاني عشر', 'حدائق الأهرام', 'أبو النمرس', 'الحوامدية',
      'البدرشين', 'ميت رهينة', 'العياط', 'الصف', 'أطفيح', 'الواحات البحرية', 'ناهيا', 'برك الخيام',
    ],
  },
  'الإسكندرية': {
    sector: 'قطاع بريد غرب الدلتا',
    area: 'منطقة بريد الإسكندرية',
    postalPrefix: '21',
    districts: [
      'المنشية الرئيسي', 'سيدي جابر', 'محطة الرمل', 'محرم بك', 'كرموز', 'العطارين', 'اللبان', 'الجمرك',
      'سبورتنج', 'كليوباترا', 'الإبراهيمية', 'سموحة', 'سيدي بشر قبلي', 'سيدي بشر بحري', 'ميامي', 'المندرة',
      'العصافرة', 'المعمورة', 'أبو قير', 'الدخيلة', 'المكس', 'الورديان', 'القباري', 'العجمي بيانيكي', 'العجمي الهانوفيل',
      'العجمي أكتوبر', 'الساحل الشمالي', 'برج العرب المدينة', 'برج العرب القديمة', 'العامرية أول', 'العامرية ثان', 'السيوف',
    ],
  },
  'القليوبية': {
    sector: 'قطاع بريد القاهرة الكبرى',
    area: 'منطقة بريد القليوبية',
    postalPrefix: '13',
    districts: [
      'بنها الرئيسي', 'شبرا الخيمة أول', 'شبرا الخيمة ثان', 'قليوب المحطة', 'القناطر الخيرية', 'طوخ', 'قها',
      'كفر شكر', 'الخانكة', 'الخصوص', 'العبور الحي الأول', 'العبور الحي الثاني', 'سرياقوس', 'بهتيم', 'مسطرد',
      'كفر حمزة', 'سنديون', 'ميت كنانة', 'ميت حلفا', 'أجهور الكبرى', 'مشتهر',
    ],
  },
  'الشرقية': {
    sector: 'قطاع بريد شرق الدلتا',
    area: 'منطقة بريد الشرقية',
    postalPrefix: '44',
    districts: [
      'الزقازيق الرئيسي', 'العاشر من رمضان الحي الأول', 'العاشر من رمضان الحي الثالث', 'بلبيس', 'منيا القمح',
      'أبو حماد', 'أبو كبير', 'فاقوس الرئيسي', 'الحسينية', 'ديرب نجم', 'كفر صقر', 'أولاد صقر', 'مشتول السوق',
      'الإبراهيمية', 'القرين', 'ههيا', 'الصالحية الجديدة', 'صان الحجر', 'القنايات', 'الزوامل', 'بني قريش',
    ],
  },
  'الدقهلية': {
    sector: 'قطاع بريد شرق الدلتا',
    area: 'منطقة بريد الدقهلية',
    postalPrefix: '35',
    districts: [
      'المنصورة الرئيسي', 'ميت غمر الرئيسي', 'السنبلاوين', 'دكرنس', 'بلقاس', 'شربين', 'طلخا', 'أجا',
      'الجمالية', 'منية النصر', 'المطرية دقهلية', 'ميت سلسيل', 'بني عبيد', 'تمى الأمديد', 'نبروه', 'جمصة الساحلي',
      'طناح', 'دماص', 'صهرجت الكبرى', 'برمبال القديمة',
    ],
  },
  'الغربية': {
    sector: 'قطاع بريد وسط الدلتا',
    area: 'منطقة بريد الغربية',
    postalPrefix: '31',
    districts: [
      'طنطا الرئيسي', 'طنطا المحطة', 'المحلة الكبرى الرئيسي', 'المحلة أول', 'المحلة ثان', 'كفر الزيات', 'زفتى',
      'السنطة', 'بسيون', 'قطور', 'سمنود', 'برما', 'محلة مرحوم', 'محلة أبو علي', 'صفط تراب', 'بشبيش', 'شبرا النملة',
    ],
  },
  'المنوفية': {
    sector: 'قطاع بريد وسط الدلتا',
    area: 'منطقة بريد المنوفية',
    postalPrefix: '32',
    districts: [
      'شبين الكوم الرئيسي', 'منوف', 'أشمون', 'سرس الليان', 'قويسنا', 'بركة السبع', 'تلا', 'الشهداء',
      'السادات المنطقة الأولى', 'السادات المنطقة السابعة', 'البتانون', 'سنتريس', 'شطانوف', 'سمادون', 'طملاي',
    ],
  },
  'البحيرة': {
    sector: 'قطاع بريد غرب الدلتا',
    area: 'منطقة بريد البحيرة',
    postalPrefix: '22',
    districts: [
      'دمنهور الرئيسي', 'كفر الدوار المحطة', 'رشيد التاريخي', 'إدكو', 'أبو المطامير', 'حوش عيسى', 'الدلنجات',
      'كوم حمادة', 'بدر مديرية التحرير', 'وادي النطرون', 'إيتاي البارود', 'شبراخيت', 'الرحمانية', 'المحمودية', 'النوبارية الجديدة',
    ],
  },
  'كفر الشيخ': {
    sector: 'قطاع بريد وسط الدلتا',
    area: 'منطقة بريد كفر الشيخ',
    postalPrefix: '33',
    districts: [
      'كفر الشيخ الرئيسي', 'دسوق المحطة', 'فوه', 'مطوبس', 'بلطيم المدينة', 'برج البرلس', 'سيدي سالم',
      'الرياض', 'بيلا', 'الحامول', 'قلين', 'سيدي غازي', 'شابة', 'محلة دياي',
    ],
  },
  'دمياط': {
    sector: 'قطاع بريد شرق الدلتا',
    area: 'منطقة بريد دمياط',
    postalPrefix: '34',
    districts: [
      'دمياط الرئيسي', 'رأس البر', 'دمياط الجديدة الحي الأول', 'دمياط الجديدة الحي الثاني', 'فارسكور',
      'الزرقا', 'كفر سعد', 'كفر البطيخ', 'ميت أبو غالب', 'عزبة البرج', 'السنانية', 'شرباص',
    ],
  },
  'بورسعيد': {
    sector: 'قطاع بريد السويس والقناة وسيناء',
    area: 'منطقة بريد بورسعيد',
    postalPrefix: '41',
    districts: [
      'بورسعيد الرئيسي (شارع الجمهورية)', 'بورفؤاد الرئيسي', 'حي الشرق', 'حي العرب', 'حي المناخ',
      'حي الضواحي', 'حي الزهور', 'حي الجنوب', 'غرب بورسعيد', 'منفذ الجميل', 'الرسوة',
    ],
  },
  'الإسماعيلية': {
    sector: 'قطاع بريد السويس والقناة وسيناء',
    area: 'منطقة بريد الإسماعيلية',
    postalPrefix: '42',
    districts: [
      'الإسماعيلية الرئيسي (ميدان الممر)', 'حي أول', 'حي ثان', 'حي ثالث', 'فايد', 'القنطرة غرب',
      'القنطرة شرق', 'التل الكبير', 'القصاصين', 'أبو صوير', 'سرابيوم', 'نفيشة',
    ],
  },
  'السويس': {
    sector: 'قطاع بريد السويس والقناة وسيناء',
    area: 'منطقة بريد السويس',
    postalPrefix: '43',
    districts: [
      'السويس الرئيسي (الأربعين)', 'حي السويس', 'حي عتاقة', 'حي فيصل السويس', 'حي الجناين',
      'العين السخنة', 'بور توفيق', 'حوض الدرس', 'الصباح', 'ميدان الخضر',
    ],
  },
  'الفيوم': {
    sector: 'قطاع بريد مصر الوسطى',
    area: 'منطقة بريد الفيوم',
    postalPrefix: '63',
    districts: [
      'الفيوم الرئيسي', 'سنورس', 'إطسا', 'طامية', 'يوسف الصديق', 'أبشواي', 'قارون', 'شديدة', 'قصر الباسل', 'دمو',
    ],
  },
  'بني سويف': {
    sector: 'قطاع بريد مصر الوسطى',
    area: 'منطقة بريد بني سويف',
    postalPrefix: '62',
    districts: [
      'بني سويف الرئيسي', 'الواسطى', 'ناصر (بوش)', 'إهناسيا', 'ببا', 'سمسطا', 'الفشن', 'بني سويف الجديدة شرق النيل', 'تزمنت الشرقية',
    ],
  },
  'المنيا': {
    sector: 'قطاع بريد مصر الوسطى',
    area: 'منطقة بريد المنيا',
    postalPrefix: '61',
    districts: [
      'المنيا الرئيسي (ميدان بالاس)', 'المنيا الجديدة', 'مغاغة', 'بني مزار', 'مطاي', 'سمالوط', 'أبو قرقاص',
      'ملوي الرئيسي', 'دير مواس', 'العدوة', 'تونا الجبل', 'بني أحمد الغربية',
    ],
  },
  'أسيوط': {
    sector: 'قطاع بريد مصر الوسطى',
    area: 'منطقة بريد أسيوط',
    postalPrefix: '71',
    districts: [
      'أسيوط الرئيسي (يسري راغب)', 'أسيوط الجديدة', 'ديروط', 'القوصية', 'منفلوط', 'أبنوب', 'الفتح',
      'أبو تيج', 'صدفا', 'الغنايم', 'ساحل سليم', 'البداري', 'منكباد', 'درنكة',
    ],
  },
  'سوهاج': {
    sector: 'قطاع بريد مصر العليا',
    area: 'منطقة بريد سوهاج',
    postalPrefix: '82',
    districts: [
      'سوهاج الرئيسي', 'سوهاج الجديدة', 'طهطا الرئيسي', 'طما', 'المراغة', 'جهينة', 'أخميم', 'ساقلتة',
      'المنشأة', 'جرجا الرئيسي', 'البلينا', 'دار السلام سوهاج', 'شندويل البلد',
    ],
  },
  'قنا': {
    sector: 'قطاع بريد مصر العليا',
    area: 'منطقة بريد قنا',
    postalPrefix: '83',
    districts: [
      'قنا الرئيسي', 'قنا الجديدة', 'نجع حمادي الرئيسي', 'أبو تشت', 'فرشوط', 'دشنا', 'الوقف', 'فاو قبلي',
      'قفط', 'قوص', 'نقادة', 'هو الصناعية', 'بهجورة',
    ],
  },
  'الأقصر': {
    sector: 'قطاع بريد مصر العليا',
    area: 'منطقة بريد الأقصر',
    postalPrefix: '85',
    districts: [
      'الأقصر الرئيسي (المحطة)', 'طيبة الجديدة', 'إسنا الرئيسي', 'أرمنت الوابورات', 'البياضية', 'القرنة', 'الزينية', 'العشى',
    ],
  },
  'أسوان': {
    sector: 'قطاع بريد مصر العليا',
    area: 'منطقة بريد أسوان',
    postalPrefix: '81',
    districts: [
      'أسوان الرئيسي (كورنيش النيل)', 'أسوان الجديدة', 'كوم أمبو الرئيسي', 'إدفو الرئيسي', 'دراو', 'نصر النوبة',
      'أبو سمبل السياحي', 'كلابشة', 'الرديسية', 'البصيلية', 'الشلال',
    ],
  },
  'البحر الأحمر': {
    sector: 'قطاع بريد مصر العليا',
    area: 'منطقة بريد البحر الأحمر',
    postalPrefix: '84',
    districts: [
      'الغردقة الرئيسي (الدهار)', 'الغردقة الميناء (السقالة)', 'الجونة', 'سفاجا الميناء', 'القصير القديم',
      'مرسى علم الدولي', 'رأس غارب', 'برنيس', 'الشلاتين', 'حلايب',
    ],
  },
  'الوادي الجديد': {
    sector: 'قطاع بريد مصر الوسطى',
    area: 'منطقة بريد الوادي الجديد',
    postalPrefix: '72',
    districts: [
      'الخارجة الرئيسي', 'الداخلة (موط)', 'الفرافرة الزراعية', 'باريس', 'بلاط', 'القصر الإسلامية', 'شرق العوينات',
    ],
  },
  'مطروح': {
    sector: 'قطاع بريد غرب الدلتا',
    area: 'منطقة بريد مطروح',
    postalPrefix: '51',
    districts: [
      'مرسى مطروح الرئيسي (شارع الإسكندرية)', 'العلمين الجديدة', 'مارينا العلمين', 'الحمام', 'الضبعة النووية',
      'النجيلة', 'سيدي براني', 'السلوم الحدودي', 'سيوة الأثري',
    ],
  },
  'شمال سيناء': {
    sector: 'قطاع بريد السويس والقناة وسيناء',
    area: 'منطقة بريد شمال سيناء',
    postalPrefix: '45',
    districts: [
      'العريش الرئيسي', 'حي ضاحية السلام', 'حي المساعيد', 'الشيخ زويد', 'رفح الجديدة', 'بئر العبد',
      'الحسنة', 'نخل سيناء', 'رمانة', 'القنطرة شرق سيناء',
    ],
  },
  'جنوب سيناء': {
    sector: 'قطاع بريد السويس والقناة وسيناء',
    area: 'منطقة بريد جنوب سيناء',
    postalPrefix: '46',
    districts: [
      'شرم الشيخ (هضبة أم السيد)', 'شرم الشيخ (خليج نعمة)', 'طور سيناء الرئيسي', 'دهب السياحي',
      'نويبع الميناء', 'طابا الحدودية', 'سانت كاترين التاريخي', 'رأس سدر', 'أبو رديس', 'أبو زنيمة',
    ],
  },
};

const FIRST_NAMES = [
  'أحمد', 'محمد', 'محمود', 'إبراهيم', 'مصطفى', 'طارق', 'أشرف', 'سامح', 'هشام', 'خالد',
  'عمرو', 'ياسر', 'حسام', 'علي', 'عمر', 'حسن', 'حسين', 'شريف', 'عادل', 'ماجد',
  'وليد', 'أيمن', 'مدحت', 'كريم', 'هاني', 'عصام', 'إيهاب', 'عاطف', 'نبيل', 'جمال',
  'صلاح', 'فرج', 'رمضان', 'شعبان', 'صابر', 'مبروك', 'عيد', 'عطية', 'سالم', 'سليمان',
];

const LAST_NAMES = [
  'عبد الغني', 'الدسوقي', 'الشريف', 'النجار', 'منصور', 'الباز', 'فؤاد', 'الشرقاوي', 'عثمان', 'رضوان',
  'حماد', 'سليمان', 'الشناوي', 'البحيري', 'الفيومي', 'المنياوي', 'الأسيوطي', 'السوهاجي', 'القناوي', 'الأسواني',
  'السيناوي', 'البدري', 'غنيم', 'جاد الحق', 'عبد العال', 'صقر', 'شاهين', 'بركات', 'موسى', 'طه',
  'خليل', 'حمدي', 'زهران', 'شطا', 'سلامة', 'حجازي', 'عوض', 'متولي', 'أبو زيد', 'عمارة',
];

const MOBILE_PREFIXES = ['010', '011', '012', '015'];

const CLASSES = ['رئيسي', 'فئة أولى', 'فئة أولى', 'فئة ثانية', 'فئة ثانية', 'فئة ثانية', 'فئة ثالثة', 'فئة ثالثة', 'كشك بريدي', 'سيارة بريد متنقلة'];
const BUILDING_TYPES = ['مبنى منفصل', 'داخل مبنى حكومي', 'داخل مبنى سكني', 'داخل مجمع خدمي', 'داخل مبنى إداري'];

const TOP_SERVICES_POOL = [
  ['مالية: معاشات', 'مالية: توفير', 'بريدية: بريد سريع'],
  ['مالية: توفير', 'مالية: معاشات', 'حكومية: دفع فواتير ومصالح'],
  ['مالية: معاشات', 'مالية: حوالات فورية', 'بريدية: طرود'],
  ['مالية: توفير', 'مالية: حسابات جارية', 'بريدية: بريد سريع'],
  ['مالية: معاشات', 'حكومية: خدمات الأحوال المدنية', 'مالية: توفير'],
  ['بريدية: بريد سريع', 'بريدية: طرود وإيزي بوكس', 'مالية: توفير'],
  ['مالية: كروت ميزة وتكافل وكرامة', 'مالية: معاشات', 'مالية: توفير'],
];

export function generate1000OfficesAndResponses(): {
  offices: PostOffice[];
  responses: SurveyResponseRecord[];
} {
  const offices: PostOffice[] = [];
  const responses: SurveyResponseRecord[] = [];
  const now = new Date();

  const govKeys = Object.keys(GOVERNORATE_DISTRICTS);
  const targetTotal = 1000;

  // Distribute 1000 offices across all 27 governorates proportionally
  let officeCounter = 1;

  for (let i = 0; i < targetTotal; i++) {
    const govIndex = i % govKeys.length;
    const govName = govKeys[govIndex];
    const govInfo = GOVERNORATE_DISTRICTS[govName];
    const centroid = EGYPT_GOVERNORATE_CENTROIDS[govName] || { lat: 30.0444, lng: 31.2357 };

    const districtList = govInfo.districts;
    const districtName = districtList[Math.floor(i / govKeys.length) % districtList.length];

    // Suffix for office variation if repeated district
    const subNum = Math.floor(i / (govKeys.length * districtList.length)) + 1;
    const nameSuffix = subNum > 1 ? ` - فرع ${subNum}` : '';

    const officeCode = `${govInfo.postalPrefix}${Math.floor(100 + (i % 890))}-${(officeCounter % 1000).toString().padStart(3, '0')}`;
    const officeName = `مكتب بريد ${districtName}${nameSuffix}`;
    const postalCode = `${govInfo.postalPrefix}${Math.floor(100 + (i % 890))}`;

    const firstName = FIRST_NAMES[(i * 3 + officeCounter) % FIRST_NAMES.length];
    const lastName = LAST_NAMES[(i * 7 + officeCounter) % LAST_NAMES.length];
    const managerName = `${firstName} ${lastName}`;

    const prefix = MOBILE_PREFIXES[i % MOBILE_PREFIXES.length];
    const mobileSuffix = (10000000 + ((i * 1337 + 7654321) % 89999999)).toString();
    const managerMobile = `${prefix}${mobileSuffix.substring(0, 8)}`;

    const officeClass = CLASSES[i % CLASSES.length];
    const buildingType = BUILDING_TYPES[i % BUILDING_TYPES.length];

    // Compute realistic coordinates near governorate centroid
    // Pseudo-random deterministic dispersion
    const hash = (i * 9973 + 12345) % 100000;
    const angle = ((hash % 360) * Math.PI) / 180;
    // Radius in degrees: approx 0.015 to 0.12 deg (~1.5 km to 12 km dispersion)
    const radius = 0.012 + ((hash % 70) * 0.0016);
    const officeLat = Number((centroid.lat + Math.sin(angle) * radius).toFixed(6));
    const officeLng = Number((centroid.lng + Math.cos(angle) * radius).toFixed(6));

    const officeId = `off-${officeCounter.toString().padStart(4, '0')}`;
    const officeRecord: PostOffice = {
      id: officeId,
      office_code: officeCode,
      office_name: officeName,
      postal_code: postalCode,
      postal_sector: govInfo.sector,
      postal_area: govInfo.area,
      governorate_district: govName,
      office_manager_name: managerName,
      manager_mobile: managerMobile,
      office_internal_number: (100 + (officeCounter % 400)).toString(),
      office_class: officeClass,
      office_building_type: buildingType,
      created_at: new Date(now.getTime() - (targetTotal - i) * 60000).toISOString(),
      updated_at: new Date(now.getTime() - (targetTotal - i) * 60000).toISOString(),
    };

    offices.push(officeRecord);

    // Build realistic completed survey response
    const distanceKnown = i % 10 !== 0; // 90% known, 10% unknown
    const distanceKm = distanceKnown ? Number((0.5 + ((i % 15) * 0.45)).toFixed(2)) : null;

    const totalWindows = officeClass === 'فئة أولى' ? 6 + (i % 6) : officeClass === 'فئة ثانية' ? 4 + (i % 3) : 2 + (i % 2);
    const activeWindows = Math.max(1, totalWindows - (i % 2));
    const counterEmployees = activeWindows;

    const downtimeHours = Number((((i % 7) * 1.5) + ((i % 3) * 0.5)).toFixed(1));
    const atmStatus = i % 5 === 0 ? 'لا يوجد' : i % 3 === 0 ? 'يوجد خارج المكتب' : 'يوجد داخل المكتب';
    const queueStatus = i % 6 === 0 ? 'معطل' : i % 8 === 0 ? 'لا يوجد' : 'يعمل بنجاح';
    const fiber = i % 4 !== 0;

    const googleMapsUrl = `https://www.google.com/maps?q=${officeLat},${officeLng}`;

    // Timestamp spread over the last 30 days
    const submitDate = new Date(now.getTime() - ((targetTotal - i) * 35 * 60 * 1000));
    const startDate = new Date(submitDate.getTime() - 25 * 60 * 1000);

    const answers: SurveyData = {
      office_code: officeCode,
      office_name: officeName,
      postal_code: postalCode,
      postal_sector: govInfo.sector,
      postal_area: govInfo.area,
      governorate_district: govName,
      office_manager_name: managerName,
      manager_mobile: managerMobile,
      office_internal_number: officeRecord.office_internal_number || '101',
      office_class: officeClass,
      office_building_type: buildingType,

      office_detailed_address: `جمهورية مصر العربية، محافظة ${govName}، ${govInfo.area}، ${districtName}، بجوار المحطة الرئيسية`,
      google_maps_url: googleMapsUrl,
      nearest_post_office_distance_km: distanceKm,
      nearest_post_office_distance_known: distanceKnown,
      surrounding_area_types: [
        'تجارية (أسواق / شركات / محلات تجارية / مولات)',
        i % 2 === 0 ? 'سكنية شعبية / عالية الكثافة' : 'سكنية راقية / متوسطة الكثافة',
        i % 3 === 0 ? 'منطقة مجمع خدمات حكومية / إدارية / مدارس ... إلخ' : 'منطقة مدمجة سكني / تجاري',
      ],
      commercial_environment: [
        'محال تجارية وأسواق تجزئة',
        'تجار تجارة إلكترونية (E-Commerce) وموردين أونلاين',
        'مكاتب / شركات / ورش وحرف يدوية / مولات',
      ],
      landmark_1: `ميدان ${districtName} الرئيسي`,
      landmark_2: 'البنك الأهلي المصري / بنك مصر',
      landmark_3: 'مجمع المحاكم ومجلس المدينة',

      customer_segment_ranks: [
        'أصحاب المعاشات وكبار السن',
        'الأسر والمواطنون (حوالات ومعاملات يومية)',
        'صغار المستثمرين والتجار وأصحاب التجارة الإلكترونية',
        'موظفو الجهاز الإداري للحكومة',
        'طلاب وعمالة شبابية',
        'صرف إعانات وحياة كريمة وجهات خيرية',
        'العمالة الوافدة / الأجانب / منظمات أجنبية مانحة',
      ],
      daily_customer_volume:
        i % 4 === 0
          ? 'أكثر من 600 عميل (كثافة عالية جدًا)'
          : i % 3 === 0
          ? 'من 300 إلى 600 عميل'
          : i % 2 === 0
          ? 'من 100 إلى 300 عميل'
          : 'أقل من 100 عميل',
      customer_economic_level:
        i % 4 === 0
          ? 'فوق المتوسط (Upper-Middle)'
          : i % 3 === 0
          ? 'محدود الدخل (Low-Income)'
          : 'متوسط (Middle-Income)',
      top_services_ranked: TOP_SERVICES_POOL[i % TOP_SERVICES_POOL.length] as [string, string, string],

      total_service_windows: totalWindows,
      active_service_windows: activeWindows,
      counter_employees: counterEmployees,
      reviewers: Math.max(1, Math.floor(counterEmployees / 3)),
      postal_workers: 2 + (i % 3),
      contract_workers: 1 + (i % 2),
      customer_service_employee: i % 3 === 0 ? 'لا يوجد' : 'يوجد',
      queue_system_status: queueStatus as any,
      air_conditioning_status: i % 4 === 0 ? 'لا يوجد' : i % 2 === 0 ? 'ممتازة' : 'متوسطة',
      atm_status: atmStatus as any,
      internal_advertising_signage: 'يوجد',
      office_ownership: i % 3 === 0 ? 'إيجار' : 'ملك للهيئة',
      office_area_sqm: 100 + ((i % 15) * 15),
      customer_hall_area_sqm: 45 + ((i % 10) * 8),
      staff_area_sqm: 35 + ((i % 8) * 6),
      accessibility_ramp: i % 3 === 0 ? 'لا يوجد' : 'يوجد',
      building_condition: i % 6 === 0 ? 'يحتاج ترميم شامل' : i % 3 === 0 ? 'يحتاج دهانات' : 'ممتاز',
      security_cameras: i % 15 === 0 ? 'غير متوفر' : 'متوفر وتعمل',
      fire_fighting_system: 'متوفر وتعمل',
      equipped_safe: 'متوفر ومجهزة',
      power_water_stability: 'مستقرة تماماً',
      emergency_generator: i % 3 === 0 ? 'غير متوفر' : 'متوفر ويعمل',

      network_connection_type: fiber ? 'ألياف ضوئية Fiber' : 'خطوط نحاسية',
      monthly_system_downtime_hours: downtimeHours,
      working_computers: counterEmployees + 2,
      nonworking_computers: i % 4 === 0 ? 1 : 0,
      printer_count: Math.max(1, Math.floor(counterEmployees / 2)),
      barcode_scanner_count: counterEmployees,
      pos_machine_count: Math.max(1, Math.floor(counterEmployees / 2)),

      peak_hours_from: '09:00',
      peak_hours_to: '13:30',
      peak_days: [
        { day: 'أول الشهر (1-5)', reason: 'صرف المعاشات والمرتبات الشهرية' },
        { day: 'منتصف الشهر (15)', reason: 'صرف تكافل وكرامة والإعانات الاجتماعية' },
        { day: 'أيام الأحد والخميس', reason: 'معاملات الحوالات الفورية والتجارية' },
      ],

      nearby_competitors_exist: i % 2 === 0 ? 'نعم' : 'لا',
      nearby_competitors_details:
        i % 2 === 0
          ? ['فروع للبنوك', 'منافذ دفع إلكتروني مثل فوري وأمان', 'شركات شحن سريع']
          : [],

      weakness_network_coverage: i % 3 === 0 ? 'نعم' : 'لا',
      weakness_insufficient_cash: i % 4 === 0 ? 'نعم' : 'لا',
      weakness_low_service_demand: i % 5 === 0 ? 'نعم' : 'لا',
      weak_services: ['حسابات جارية يوم على يوم', 'إيزي بوكس'],

      new_regular_savings_accounts_monthly: 60 + ((i % 20) * 12),
      new_super_savings_accounts_monthly: 20 + ((i % 10) * 5),
      new_current_gold: 5 + (i % 8),
      new_current_silver: 10 + (i % 15),
      new_current_day_by_day: 3 + (i % 6),
      new_current_no_interest: 8 + (i % 10),
      new_meza_pension_cards_monthly: 50 + ((i % 15) * 8),
      new_easypay_cards_monthly: 30 + ((i % 12) * 5),

      monthly_tx_regular_savings: 800 + ((i % 30) * 80),
      monthly_tx_super_savings: 250 + ((i % 15) * 35),
      monthly_tx_current_silver: 150 + ((i % 10) * 20),
      monthly_tx_current_gold: 80 + ((i % 8) * 12),
      monthly_tx_current_day_by_day: 40 + ((i % 6) * 8),
      monthly_tx_current_no_interest: 60 + ((i % 8) * 10),
      monthly_tx_pensions: 2500 + ((i % 50) * 150),
      monthly_tx_instant_remittances: 1200 + ((i % 30) * 90),
      monthly_tx_gov_services: 600 + ((i % 20) * 50),
      monthly_tx_express_mail: 180 + ((i % 15) * 25),
      monthly_tx_parcels: 90 + ((i % 12) * 15),
      monthly_tx_easybox: 35 + ((i % 8) * 8),

      monthly_complaints_count: i % 4 === 0 ? 3 : i % 2 === 0 ? 1 : 0,
      complaint_causes:
        i % 4 === 0
          ? ['طول زمن الانتظار', 'عطل في السيستم']
          : i % 2 === 0
          ? ['طول زمن الانتظار']
          : [],
      complaint_cause_other: '',
      customer_feedback_measurement: i % 2 === 0 ? 'يوجد' : 'لا يوجد',

      local_competitive_advantage:
        i % 3 === 0
          ? 'الثقة في العلامة التجارية للبريد'
          : i % 2 === 0
          ? 'القرب المباشر والانتشار الجغرافي'
          : 'انخفاض تكلفة ورسوم الخدمات مقارنة بالبنوك',
      estimated_market_share: i % 3 === 0 ? 'أكثر من 50%' : i % 2 === 0 ? '25%–50%' : 'أقل من 25%',
      upsell_opportunity:
        i % 2 === 0 ? 'فتح حساب توفير / سوبر توفير' : 'الاشتراك في كروت إيزي باي وبطاقات ميزة مسبقة الدفع',

      service_brochures_available: 'يوجد',
      interactive_promotional_screens: i % 2 === 0 ? 'يوجد' : 'لا يوجد',
      signage_clarity: 'واضحة وممتازة',
      sales_training_need: i % 3 === 0 ? 'نعم، بشكل عاجل' : 'متوسط',

      field_visits_last_6_months: i % 2 === 0 ? 'نعم' : 'لا',
      field_visits_count: i % 2 === 0 ? 2 + (i % 6) : 0,
      no_field_visits_reason: i % 2 === 0 ? '' : 'ضغط العمل التشغيلي الداخلي ونقص مسؤولي التسويق الميداني بالمكتب',
      b2b_agreements_count: i % 2 === 0 ? 1 + (i % 4) : 0,
      agreement_examples: [
        'اتفاقية شحن طرود مع متجر وتجار تجزئة بالمنطقة',
        'بروتوكول صرف مرتبات ومخصصات لجهة محلية',
        '',
      ],

      urgent_requirement_1: 'زيادة موظفي الشبابيك والصرافين لاستيعاب كثافة أوقات المعاشات والمرتبات',
      urgent_requirement_2:
        atmStatus === 'لا يوجد'
          ? 'توفير وتركيب ماكينة صراف آلي ATM خارجية لتقليل التزاحم على الشبابيك'
          : 'تحديث أجهزة الحاسب الآلي والماسحات الضوئية الباركود وزيادة سرعة خط الإنترنت',
      urgent_requirement_3: 'دعم المكتب بحملات تسويقية ومطبوعات للخدمات الحديثة وإيزي بوكس وبطاقات ميزة',

      final_manager_name: managerName,
      submission_date: submitDate.toISOString(),
      official_acknowledgment: true,
    };

    const responseRecord: SurveyResponseRecord = {
      id: `resp-${officeId}-${i + 1}`,
      response_id: `EGP-PO-${postalCode}-${(officeCounter % 1000).toString().padStart(4, '0')}`,
      office_id: officeId,
      office_code: officeCode,
      office_name: officeName,
      governorate: govName,
      postal_sector: govInfo.sector,
      postal_area: govInfo.area,
      office_class: officeClass,
      manager_name: managerName,
      manager_mobile: managerMobile,
      started_at: startDate.toISOString(),
      submitted_at: submitDate.toISOString(),
      status: 'completed',
      completion_duration_minutes: 20 + (i % 15),
      answers,
      created_at: submitDate.toISOString(),
      updated_at: submitDate.toISOString(),
    };

    responses.push(responseRecord);
    officeCounter++;
  }

  return { offices, responses };
}

// Script runner if executed directly
if (process.argv[1] && process.argv[1].endsWith('generate1000Offices.ts')) {
  const result = generate1000OfficesAndResponses();
  const dbDir = path.resolve(process.cwd(), 'data');
  if (!fs.existsSync(dbDir)) {
    fs.mkdirSync(dbDir, { recursive: true });
  }
  const dbFile = path.resolve(dbDir, 'database.json');
  fs.writeFileSync(
    dbFile,
    JSON.stringify(
      {
        offices: result.offices,
        responses: result.responses,
        auditLogs: [],
      },
      null,
      2
    ),
    'utf-8'
  );
  console.log(`Successfully generated ${result.offices.length} offices and ${result.responses.length} survey responses in ${dbFile}!`);
}
