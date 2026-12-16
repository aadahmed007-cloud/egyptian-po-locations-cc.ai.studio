import fs from 'fs';
import path from 'path';
import { PostOffice, SurveyData, SurveyResponseRecord } from '../src/types/survey';
import { EGYPT_GOVERNORATE_CENTROIDS } from '../src/utils/coordinates';

interface DistrictCoordEntry {
  lat: number;
  lng: number;
  source?: string;
  matchedName?: string;
}

let DISTRICT_COORDS_MAP: Record<string, DistrictCoordEntry> = {};
try {
  const coordsPath = path.resolve(process.cwd(), 'server', 'egyptDistrictCoords.json');
  if (fs.existsSync(coordsPath)) {
    DISTRICT_COORDS_MAP = JSON.parse(fs.readFileSync(coordsPath, 'utf-8'));
  }
} catch {
  DISTRICT_COORDS_MAP = {};
}

// Realistic Egyptian Towns, Neighborhoods & Districts per Governorate mapped to the 8 Sectors & 38 Postal Regions
interface PostalAreaDistricts {
  area: string;
  districts: string[];
}

const GOVERNORATE_DISTRICTS: Record<string, { sector: string; postalPrefix: string; areaDistricts: PostalAreaDistricts[] }> = {
  'القاهرة': {
    sector: 'قطاع القاهرة',
    postalPrefix: '11',
    areaDistricts: [
      {
        area: 'منطقة بريد وسط وشمال القاهرة',
        districts: [
          'العتبة', 'الأهرام الظاهر', 'باب اللوق', 'الزمالك', 'شبرا مصر', 'الروضة', 'العباسية', 'الوايلي',
          'الجمالية', 'الدرب الأحمر', 'الموسكي', 'الأزبكية', 'بولاق أبو العلا', 'منشأة ناصر', 'قصر النيل',
          'الأميرية', 'الزاوية الحمراء', 'روض الفرج', 'الساحل',
        ],
      },
      {
        area: 'منطقة بريد شرق القاهرة',
        districts: [
          'مصر الجديدة', 'مدينة نصر أول', 'مدينة نصر ثان', 'النزهة', 'عين شمس', 'المطرية', 'المرج',
          'حدائق القبة', 'الزيتون', 'السلام أول', 'السلام ثان',
        ],
      },
      {
        area: 'منطقة بريد القطامية',
        districts: [
          'التجمع الخامس', 'التجمع الأول', 'التجمع الثالث', 'الشروق', 'بدر', 'الرحاب', 'مدينتي',
          'العاصمة الإدارية', 'المستقبل',
        ],
      },
      {
        area: 'منطقة بريد جنوب القاهرة',
        districts: [
          'السيدة زينب', 'المعادي', 'المقطم', 'مصر القديمة', 'البساتين', 'دار السلام', 'المنيل',
        ],
      },
      {
        area: 'منطقة بريد حلوان',
        districts: [
          'حلوان', 'التبين', 'طرة', 'المعصرة', '15 مايو', 'كفر العلو',
        ],
      },
    ],
  },
  'الجيزة': {
    sector: 'قطاع الجيزة والفيوم',
    postalPrefix: '12',
    areaDistricts: [
      {
        area: 'منطقة بريد الجيزة',
        districts: [
          'شارع مراد الرئيسي', 'الدقي', 'العجوزة', 'المهندسين', 'الهرم الرئيسي', 'فيصل', 'العمرانية', 'الطالبية',
          'بولاق الدكرور', 'إمبابة', 'الوراق', 'الحوامدية', 'البدرشين', 'ميت رهينة', 'العياط', 'الصف', 'أطفيح',
        ],
      },
      {
        area: 'منطقة بريد شمال اكتوبر',
        districts: [
          'الشيخ زايد الحي الأول', 'الشيخ زايد الحي الثاني عشر', 'أكتوبر الحي الأول', 'أكتوبر الحصري',
          'المحور المركزي', 'أوسيم', 'منشأة القناطر', 'كرداسة', 'ناهيا', 'برك الخيام',
        ],
      },
      {
        area: 'منطقة بريد جنوب اكتوبر',
        districts: [
          'أكتوبر الحي السابع', 'حدائق الأهرام', 'أبو النمرس', 'الواحات البحرية', 'المنطقة الصناعية بأكتوبر',
          'حدائق أكتوبر', 'أكتوبر الجديدة',
        ],
      },
    ],
  },
  'الفيوم': {
    sector: 'قطاع الجيزة والفيوم',
    postalPrefix: '63',
    areaDistricts: [
      {
        area: 'منطقة بريد الفيوم',
        districts: [
          'الفيوم الرئيسي', 'سنورس', 'إطسا', 'طامية', 'يوسف الصديق', 'أبشواي', 'قارون', 'شديدة', 'قصر الباسل', 'دمو',
        ],
      },
    ],
  },
  'القليوبية': {
    sector: 'قطاع وسط الدلتا',
    postalPrefix: '13',
    areaDistricts: [
      {
        area: 'منطقة بريد القليوبية',
        districts: [
          'بنها الرئيسي', 'شبرا الخيمة أول', 'شبرا الخيمة ثان', 'قليوب المحطة', 'القناطر الخيرية', 'طوخ', 'قها',
          'كفر شكر', 'الخانكة', 'الخصوص', 'العبور الحي الأول', 'العبور الحي الثاني', 'سرياقوس', 'بهتيم', 'مسطرد',
          'كفر حمزة', 'سنديون', 'ميت كنانة', 'ميت حلفا', 'أجهور الكبرى', 'مشتهر',
        ],
      },
    ],
  },
  'الغربية': {
    sector: 'قطاع وسط الدلتا',
    postalPrefix: '31',
    areaDistricts: [
      {
        area: 'منطقة بريد الغربية',
        districts: [
          'طنطا الرئيسي', 'طنطا المحطة', 'كفر الزيات', 'زفتى', 'السنطة', 'بسيون', 'قطور', 'برما',
          'محلة مرحوم', 'شبرا النملة',
        ],
      },
      {
        area: 'منطقة بريد المحلة الكبرى',
        districts: [
          'المحلة الكبرى الرئيسي', 'المحلة أول', 'المحلة ثان', 'سمنود', 'محلة أبو علي', 'صفط تراب', 'بشبيش',
        ],
      },
    ],
  },
  'المنوفية': {
    sector: 'قطاع وسط الدلتا',
    postalPrefix: '32',
    areaDistricts: [
      {
        area: 'منطقة بريد شمال المنوفية',
        districts: [
          'شبين الكوم الرئيسي', 'تلا', 'بركة السبع', 'الشهداء', 'قويسنا', 'البتانون',
        ],
      },
      {
        area: 'منطقة بريد جنوب المنوفية',
        districts: [
          'منوف', 'أشمون', 'سرس الليان', 'السادات المنطقة الأولى', 'السادات المنطقة السابعة', 'سنتريس',
          'شطانوف', 'سمادون', 'طملاي',
        ],
      },
    ],
  },
  'الدقهلية': {
    sector: 'قطاع شمال الدلتا',
    postalPrefix: '35',
    areaDistricts: [
      {
        area: 'منطقة بريد شمال الدقهلية',
        districts: [
          'دكرنس', 'بلقاس', 'شربين', 'منية النصر', 'المطرية دقهلية', 'ميت سلسيل', 'نبروه', 'جمصة الساحلي', 'برمبال القديمة',
        ],
      },
      {
        area: 'منطقة بريد جنوب الدقهلية',
        districts: [
          'المنصورة الرئيسي', 'ميت غمر الرئيسي', 'السنبلاوين', 'طلخا', 'أجا', 'الجمالية', 'بني عبيد',
          'تمى الأمديد', 'طناح', 'دماص', 'صهرجت الكبرى',
        ],
      },
    ],
  },
  'كفر الشيخ': {
    sector: 'قطاع شمال الدلتا',
    postalPrefix: '33',
    areaDistricts: [
      {
        area: 'منطقة بريد كفر الشيخ',
        districts: [
          'كفر الشيخ الرئيسي', 'دسوق المحطة', 'فوه', 'مطوبس', 'بلطيم المدينة', 'برج البرلس', 'سيدي سالم',
          'الرياض', 'بيلا', 'الحامول', 'قلين', 'سيدي غازي', 'شابة', 'محلة دياي',
        ],
      },
    ],
  },
  'دمياط': {
    sector: 'قطاع شمال الدلتا',
    postalPrefix: '34',
    areaDistricts: [
      {
        area: 'منطقة بريد دمياط',
        districts: [
          'دمياط الرئيسي', 'رأس البر', 'دمياط الجديدة الحي الأول', 'دمياط الجديدة الحي الثاني', 'فارسكور',
          'الزرقا', 'كفر سعد', 'كفر البطيخ', 'ميت أبو غالب', 'عزبة البرج', 'السنانية', 'شرباص',
        ],
      },
    ],
  },
  'الشرقية': {
    sector: 'قطاع شرق الدلتا',
    postalPrefix: '44',
    areaDistricts: [
      {
        area: 'منطقة بريد شمال الشرقية',
        districts: [
          'فاقوس الرئيسي', 'الحسينية', 'أبو كبير', 'كفر صقر', 'أولاد صقر', 'ههيا', 'الصالحية الجديدة', 'صان الحجر',
        ],
      },
      {
        area: 'منطقة بريد جنوب الشرقية',
        districts: [
          'الزقازيق الرئيسي', 'العاشر من رمضان الحي الأول', 'العاشر من رمضان الحي الثالث', 'بلبيس', 'منيا القمح',
          'أبو حماد', 'ديرب نجم', 'مشتول السوق', 'الإبراهيمية', 'القرين', 'القنايات', 'الزوامل', 'بني قريش',
        ],
      },
    ],
  },
  'بورسعيد': {
    sector: 'قطاع شرق الدلتا',
    postalPrefix: '41',
    areaDistricts: [
      {
        area: 'منطقة بريد بورسعيد',
        districts: [
          'بورسعيد الرئيسي (شارع الجمهورية)', 'بورفؤاد الرئيسي', 'حي الشرق', 'حي العرب', 'حي المناخ',
          'حي الضواحي', 'حي الزهور', 'حي الجنوب', 'غرب بورسعيد', 'منفذ الجميل', 'الرسوة',
        ],
      },
    ],
  },
  'الإسماعيلية': {
    sector: 'قطاع شرق الدلتا',
    postalPrefix: '42',
    areaDistricts: [
      {
        area: 'منطقة بريد الإسماعيلية',
        districts: [
          'الإسماعيلية الرئيسي (ميدان الممر)', 'حي أول', 'حي ثان', 'حي ثالث', 'فايد', 'القنطرة غرب',
          'القنطرة شرق', 'التل الكبير', 'القصاصين', 'أبو صوير', 'سرابيوم', 'نفيشة',
        ],
      },
    ],
  },
  'السويس': {
    sector: 'قطاع شرق الدلتا',
    postalPrefix: '43',
    areaDistricts: [
      {
        area: 'منطقة بريد السويس',
        districts: [
          'السويس الرئيسي (الأربعين)', 'حي السويس', 'حي عتاقة', 'حي فيصل السويس', 'حي الجناين',
          'العين السخنة', 'بور توفيق', 'حوض الدرس', 'الصباح', 'ميدان الخضر',
        ],
      },
    ],
  },
  'شمال سيناء': {
    sector: 'قطاع شرق الدلتا',
    postalPrefix: '45',
    areaDistricts: [
      {
        area: 'منطقة بريد شمال سيناء',
        districts: [
          'العريش الرئيسي', 'حي ضاحية السلام', 'حي المساعيد', 'الشيخ زويد', 'رفح الجديدة', 'بئر العبد',
          'الحسنة', 'نخل سيناء', 'رمانة', 'القنطرة شرق سيناء',
        ],
      },
    ],
  },
  'جنوب سيناء': {
    sector: 'قطاع شرق الدلتا',
    postalPrefix: '46',
    areaDistricts: [
      {
        area: 'منطقة بريد جنوب سيناء',
        districts: [
          'شرم الشيخ (هضبة أم السيد)', 'شرم الشيخ (خليج نعمة)', 'طور سيناء الرئيسي', 'دهب السياحي',
          'نويبع الميناء', 'طابا الحدودية', 'سانت كاترين التاريخي', 'رأس سدر', 'أبو رديس', 'أبو زنيمة',
        ],
      },
    ],
  },
  'الإسكندرية': {
    sector: 'قطاع غرب الدلتا',
    postalPrefix: '21',
    areaDistricts: [
      {
        area: 'منطقة بريد الإسكندرية',
        districts: [
          'المنشية الرئيسي', 'سيدي جابر', 'محطة الرمل', 'محرم بك', 'كرموز', 'العطارين', 'اللبان', 'الجمرك',
          'سبورتنج', 'كليوباترا', 'الإبراهيمية', 'سموحة', 'سيدي بشر قبلي', 'سيدي بشر بحري', 'ميامي', 'المندرة',
          'العصافرة', 'المعمورة', 'أبو قير', 'الدخيلة', 'المكس', 'الورديان', 'القباري', 'العجمي بيانيكي',
          'العجمي الهانوفيل', 'العجمي أكتوبر', 'الساحل الشمالي', 'السيوف',
        ],
      },
      {
        area: 'منطقة بريد برج العرب',
        districts: [
          'برج العرب المدينة', 'برج العرب القديمة', 'مطار برج العرب الدولي', 'العامرية أول', 'العامرية ثان',
          'كنج مريوط', 'الناصرية',
        ],
      },
    ],
  },
  'البحيرة': {
    sector: 'قطاع غرب الدلتا',
    postalPrefix: '22',
    areaDistricts: [
      {
        area: 'منطقة بريد البحيرة',
        districts: [
          'دمنهور الرئيسي', 'كفر الدوار المحطة', 'رشيد التاريخي', 'إدكو', 'أبو المطامير', 'حوش عيسى', 'الدلنجات',
          'كوم حمادة', 'بدر مديرية التحرير', 'وادي النطرون', 'إيتاي البارود', 'شبراخيت', 'الرحمانية', 'المحمودية', 'النوبارية الجديدة',
        ],
      },
    ],
  },
  'مطروح': {
    sector: 'قطاع غرب الدلتا',
    postalPrefix: '51',
    areaDistricts: [
      {
        area: 'منطقة بريد مرسى مطروح',
        districts: [
          'مرسى مطروح الرئيسي (شارع الإسكندرية)', 'العلمين الجديدة', 'مارينا العلمين', 'الحمام', 'الضبعة النووية',
          'النجيلة', 'سيدي براني', 'السلوم الحدودي', 'سيوة الأثري',
        ],
      },
    ],
  },
  'سوهاج': {
    sector: 'قطاع مصر العليا',
    postalPrefix: '82',
    areaDistricts: [
      {
        area: 'منطقة بريد سوهاج',
        districts: [
          'سوهاج الرئيسي', 'سوهاج الجديدة', 'طهطا الرئيسي', 'طما', 'المراغة', 'جهينة', 'أخميم', 'ساقلتة',
          'المنشأة', 'جرجا الرئيسي', 'البلينا', 'دار السلام سوهاج', 'شندويل البلد',
        ],
      },
    ],
  },
  'قنا': {
    sector: 'قطاع مصر العليا',
    postalPrefix: '83',
    areaDistricts: [
      {
        area: 'منطقة بريد قنا',
        districts: [
          'قنا الرئيسي', 'قنا الجديدة', 'نجع حمادي الرئيسي', 'أبو تشت', 'فرشوط', 'دشنا', 'الوقف', 'فاو قبلي',
          'قفط', 'قوص', 'نقادة', 'هو الصناعية', 'بهجورة',
        ],
      },
    ],
  },
  'الأقصر': {
    sector: 'قطاع مصر العليا',
    postalPrefix: '85',
    areaDistricts: [
      {
        area: 'منطقة بريد الاقصر',
        districts: [
          'الأقصر الرئيسي (المحطة)', 'طيبة الجديدة', 'إسنا الرئيسي', 'أرمنت الوابورات', 'البياضية', 'القرنة', 'الزينية', 'العشى',
        ],
      },
    ],
  },
  'أسوان': {
    sector: 'قطاع مصر العليا',
    postalPrefix: '81',
    areaDistricts: [
      {
        area: 'منطقة بريد اسوان',
        districts: [
          'أسوان الرئيسي (كورنيش النيل)', 'أسوان الجديدة', 'كوم أمبو الرئيسي', 'إدفو الرئيسي', 'دراو', 'نصر النوبة',
          'أبو سمبل السياحي', 'كلابشة', 'الرديسية', 'البصيلية', 'الشلال',
        ],
      },
    ],
  },
  'البحر الأحمر': {
    sector: 'قطاع مصر العليا',
    postalPrefix: '84',
    areaDistricts: [
      {
        area: 'منطقة بريد البحر الاحمر',
        districts: [
          'الغردقة الرئيسي (الدهار)', 'الغردقة الميناء (السقالة)', 'الجونة', 'سفاجا الميناء', 'القصير القديم',
          'مرسى علم الدولي', 'رأس غارب', 'برنيس', 'الشلاتين', 'حلايب',
        ],
      },
    ],
  },
  'بني سويف': {
    sector: 'قطاع مصر الوسطى',
    postalPrefix: '62',
    areaDistricts: [
      {
        area: 'منطقة بريد بنى سويف',
        districts: [
          'بني سويف الرئيسي', 'الواسطى', 'ناصر (بوش)', 'إهناسيا', 'ببا', 'سمسطا', 'الفشن', 'بني سويف الجديدة شرق النيل', 'تزمنت الشرقية',
        ],
      },
    ],
  },
  'المنيا': {
    sector: 'قطاع مصر الوسطى',
    postalPrefix: '61',
    areaDistricts: [
      {
        area: 'منطقة بريد المنيا',
        districts: [
          'المنيا الرئيسي (ميدان بالاس)', 'المنيا الجديدة', 'مغاغة', 'بني مزار', 'مطاي', 'سمالوط', 'أبو قرقاص',
          'ملوي الرئيسي', 'دير مواس', 'العدوة', 'تونا الجبل', 'بني أحمد الغربية',
        ],
      },
    ],
  },
  'أسيوط': {
    sector: 'قطاع مصر الوسطى',
    postalPrefix: '71',
    areaDistricts: [
      {
        area: 'منطقة بريد اسيوط',
        districts: [
          'أسيوط الرئيسي (يسري راغب)', 'أسيوط الجديدة', 'ديروط', 'القوصية', 'منفلوط', 'أبنوب', 'الفتح',
          'أبو تيج', 'صدفا', 'الغنايم', 'ساحل سليم', 'البداري', 'منكباد', 'درنكة',
        ],
      },
    ],
  },
  'الوادي الجديد': {
    sector: 'قطاع مصر الوسطى',
    postalPrefix: '72',
    areaDistricts: [
      {
        area: 'منطقة بريد الوادى الجديد',
        districts: [
          'الخارجة الرئيسي', 'الداخلة (موط)', 'الفرافرة الزراعية', 'باريس', 'بلاط', 'القصر الإسلامية', 'شرق العوينات',
        ],
      },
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

const CLASSES = [
  'رئيسي',
  'فئة أولى',
  'فئة ثانية',
  'فئة ثانية',
  'فئة ثالثة',
  'فئة ثالثة',
  'كشك بريدي',
  'سيارة بريد متنقلة',
  'مكاتب بالنوادي',
  'مكاتب بالجامعات',
];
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

    const areaDistrictsList = govInfo.areaDistricts;
    const areaGroupIndex = Math.floor(i / govKeys.length) % areaDistrictsList.length;
    const selectedAreaGroup = areaDistrictsList[areaGroupIndex];
    const postalArea = selectedAreaGroup.area;
    const districtList = selectedAreaGroup.districts;
    const districtIndex = Math.floor(i / (govKeys.length * areaDistrictsList.length)) % districtList.length;
    const districtName = districtList[districtIndex];

    // Suffix for office variation if repeated district
    const subNum = Math.floor(i / (govKeys.length * areaDistrictsList.length * districtList.length)) + 1;
    const nameSuffix = subNum > 1 ? ` - فرع ${subNum}` : '';

    const officeCode = `${govInfo.postalPrefix}${Math.floor(100 + (i % 890))}-${(officeCounter % 1000).toString().padStart(3, '0')}`;
    const officeClass = CLASSES[i % CLASSES.length];
    
    let officeName = `مكتب بريد ${districtName}${nameSuffix}`;
    if (officeClass === 'مكاتب بالنوادي') {
      officeName = `مكتب بريد نادي ${districtName} الرياضي`;
    } else if (officeClass === 'مكاتب بالجامعات') {
      officeName = `مكتب بريد جامعة ${districtName}`;
    }

    const postalCode = `${govInfo.postalPrefix}${Math.floor(100 + (i % 890))}`;

    const firstName = FIRST_NAMES[(i * 3 + officeCounter) % FIRST_NAMES.length];
    const lastName = LAST_NAMES[(i * 7 + officeCounter) % LAST_NAMES.length];
    const managerName = `${firstName} ${lastName}`;

    const prefix = MOBILE_PREFIXES[i % MOBILE_PREFIXES.length];
    const mobileSuffix = (10000000 + ((i * 1337 + 7654321) % 89999999)).toString();
    const managerMobile = `${prefix}${mobileSuffix.substring(0, 8)}`;

    let buildingType = BUILDING_TYPES[i % BUILDING_TYPES.length];
    if (officeClass === 'مكاتب بالنوادي') {
      buildingType = 'داخل مجمع خدمي';
    } else if (officeClass === 'مكاتب بالجامعات') {
      buildingType = 'داخل مجمع خدمي';
    }
    const opStatus = i % 25 === 0 ? 'مغلق مؤقتاً' : i % 14 === 0 ? 'تحت الصيانة' : 'نشط';

    // Use real geocoded district/town coordinates when available; fall back to governorate centroid
    const districtEntry = DISTRICT_COORDS_MAP[`${govName}|${districtName}`];
    const baseCoord = districtEntry && Number.isFinite(districtEntry.lat) && Number.isFinite(districtEntry.lng)
      ? { lat: districtEntry.lat, lng: districtEntry.lng }
      : centroid;

    // Tiny deterministic offset (~120m to 350m) only when multiple branches share a district so pins stay inside the real neighborhood
    const hash = (i * 9973 + 12345) % 100000;
    const angle = ((hash % 360) * Math.PI) / 180;
    const radius = subNum > 1 ? 0.0014 + ((hash % 12) * 0.00018) : (districtEntry?.source === 'FALLBACK' ? 0.002 + ((hash % 10) * 0.0003) : 0);
    const officeLat = Number((baseCoord.lat + Math.sin(angle) * radius).toFixed(6));
    const officeLng = Number((baseCoord.lng + Math.cos(angle) * radius).toFixed(6));
    const googleMapsUrl = `https://www.google.com/maps?q=${officeLat},${officeLng}`;
    const detailedAddress = `جمهورية مصر العربية، محافظة ${govName}، ${postalArea}، ${districtName}`;

    const officeId = `off-${officeCounter.toString().padStart(4, '0')}`;
    const officeRecord: PostOffice = {
      id: officeId,
      office_code: officeCode,
      office_name: officeName,
      postal_code: postalCode,
      postal_sector: govInfo.sector,
      postal_area: postalArea,
      governorate_district: govName,
      office_manager_name: managerName,
      manager_mobile: managerMobile,
      office_internal_number: (100 + (officeCounter % 400)).toString(),
      office_class: officeClass,
      office_building_type: buildingType,
      operational_status: opStatus,
      google_maps_url: googleMapsUrl,
      office_detailed_address: detailedAddress,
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

    // Timestamp spread over the last 30 days
    const submitDate = new Date(now.getTime() - ((targetTotal - i) * 35 * 60 * 1000));
    const startDate = new Date(submitDate.getTime() - 25 * 60 * 1000);

    const answers: SurveyData = {
      office_code: officeCode,
      office_name: officeName,
      postal_code: postalCode,
      postal_sector: govInfo.sector,
      postal_area: postalArea,
      governorate_district: govName,
      office_manager_name: managerName,
      manager_mobile: managerMobile,
      office_internal_number: officeRecord.office_internal_number || '101',
      office_class: officeClass,
      office_building_type: buildingType,
      operational_status: opStatus,

      office_detailed_address: `جمهورية مصر العربية، محافظة ${govName}، ${postalArea}، ${districtName}، بجوار المحطة الرئيسية`,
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
      monthly_tx_pensions: officeClass === 'فئة أولى' ? 4500 + ((i % 35) * 110) : officeClass === 'فئة ثانية' ? 2600 + ((i % 25) * 75) : 1100 + ((i % 20) * 60),
      daily_peak_pension_tx: Math.round((officeClass === 'فئة أولى' ? 4500 + ((i % 35) * 110) : officeClass === 'فئة ثانية' ? 2600 + ((i % 25) * 75) : 1100 + ((i % 20) * 60)) / 6),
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
      postal_area: postalArea,
      office_class: officeClass,
      operational_status: opStatus,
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
