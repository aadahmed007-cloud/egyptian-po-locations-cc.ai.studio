export interface SurveyCategoryItem {
  subtitle: string;
  questions: string[];
}

export interface SurveyCategory {
  id: number;
  slug: string;
  titleArabic: string;
  titleEnglish: string;
  description: string;
  color: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  accentColor: string;
  items: SurveyCategoryItem[];
  wizardStepIndices: number[]; // which steps in the 12-step wizard cover this
  iconName: string;
}

export const SURVEY_CATEGORIES: SurveyCategory[] = [
  {
    id: 1,
    slug: 'infrastructure-physical',
    titleArabic: 'فئة البنية الإنشائية والتجهيزات المكانية',
    titleEnglish: 'Infrastructure & Physical Environment',
    description: 'تختص بالأسئلة المتعلقة بطبيعة المبنى، المساحات، السلامة الإنشائية، والتجهيزات المادية المتاحة للعملاء.',
    color: '#047857',
    badgeBg: 'bg-emerald-50',
    badgeBorder: 'border-emerald-200',
    badgeText: 'text-emerald-800',
    accentColor: 'border-r-emerald-600',
    wizardStepIndices: [4],
    iconName: 'Building2',
    items: [
      {
        subtitle: 'نوع المبنى',
        questions: [
          'نوع المبنى: (مبنى منفصل / داخل مبنى سكني أو إداري / داخل مجمع خدمي).',
        ],
      },
      {
        subtitle: 'ملكيات المبنى والمساحات',
        questions: [
          'ملكية المكتب (ملك للهيئة / إيجار / حق انتفاع / تبرع).',
          'مساحة المكتب التقريبية (م²).',
          'مساحة صالة العملاء (م²).',
          'مساحة المكان الخاص بالعاملين (م²).',
        ],
      },
      {
        subtitle: 'الحالة الإنشائية والتجهيزات',
        questions: [
          'مدى إتاحة رامب/منحدر لذوي الهمم.',
          'الحالة الإنشائية للمبنى (ممتاز / يحتاج دهانات / يحتاج ترميم شامل).',
          'التكييفات والتهوية (ممتازة / متوسطة / لا يوجد).',
        ],
      },
      {
        subtitle: 'وسائل الأمان والمرافق',
        questions: [
          'توفر وسائل الأمان (كاميرات مراقبة تعمل / شبكة إطفاء الحريق / خزينة حديدية مجهزة).',
          'استقرار شبكة الكهرباء والمياه / توفر مولد كهربائي طوارئ (Generator).',
        ],
      },
      {
        subtitle: 'الوسائط التسويقية والإرشادية بالمكان',
        questions: [
          'وضوح اليفطة الخارجية واللوحات الإرشادية للعملاء.',
          'لوحات إعلانية داخل المكتب / بروشورات ومطبوعات تعريفية بالخدمات في صالة الانتظار.',
          'توفر شاشات عرض تفاعلية تروج للخدمات أثناء انتظار العملاء.',
        ],
      },
    ],
  },
  {
    id: 2,
    slug: 'operational-tech',
    titleArabic: 'فئة الكفاءة التشغيلية والشبكات والتكنولوجيا',
    titleEnglish: 'Operational & Tech Infrastructure',
    description: 'تختص بالأسئلة الخاصة بالتشغيل الميداني، طاقة الشبابيك، المعدات الآلية، والاتصالات.',
    color: '#0284c7',
    badgeBg: 'bg-sky-50',
    badgeBorder: 'border-sky-200',
    badgeText: 'text-sky-800',
    accentColor: 'border-r-sky-600',
    wizardStepIndices: [5, 6],
    iconName: 'Cpu',
    items: [
      {
        subtitle: 'الطاقة التشغيلية للشبابيك',
        questions: [
          'إجمالي عدد الشبابيك المُجهزة بالمكتب.',
          'عدد الشبابيك العاملة فعلياً حالياً.',
        ],
      },
      {
        subtitle: 'البنية التحتية التكنولوجية والشبكات',
        questions: [
          'نوع خط الربط بالشبكة (ألياف ضوئية Fiber / خطوط نحاسية / شريحة 4G&5G).',
          'استقرار الخدمة: متوسط ساعات انقطاع السيستم أو الشبكة شهرياً.',
        ],
      },
      {
        subtitle: 'الأجهزة والمعدات',
        questions: [
          'عدد أجهزة الحاسب الآلي (شغالة / عاطلة).',
          'عدد الطابعات وقارئات البار كود (Barcode Scanners).',
          'عدد ماكينات الـ POS لتنفيذ المعاملات المالية بالبطاقات.',
        ],
      },
      {
        subtitle: 'الخدمات الآلية المساعدة',
        questions: [
          'نظام النداء الآلي Q-System (يعمل بنجاح / معطل / غير متاح).',
          'ماكينة صراف آلي ATM (يوجد/لا يوجد - داخل/خارج المكتب).',
        ],
      },
      {
        subtitle: 'تحليل الذروة والتعثر التشغيلي',
        questions: [
          'ساعات الذروة اليومية (من.. إلى..).',
          'أيام الذروة خلال الشهر والأسباب المرتبطة بها (صرف معاشات، حوالات..).',
          'أسباب تعثر الإيراد: بسبب ضعف التغطية (الشبكة) / عدم توفر سيولة مالية كافية بالخزينة.',
        ],
      },
    ],
  },
  {
    id: 3,
    slug: 'financial-marketing',
    titleArabic: 'فئة المستهدفات التسويقية والشمول المالي',
    titleEnglish: 'Financial Inclusion & Product Marketing',
    description: 'تختص بالأسئلة المتعلقة بحجم المبيعات، الإقبال على المنتجات المالية والبريدية، والبيع المتقاطع.',
    color: '#0d9488',
    badgeBg: 'bg-teal-50',
    badgeBorder: 'border-teal-200',
    badgeText: 'text-teal-800',
    accentColor: 'border-r-teal-600',
    wizardStepIndices: [6, 7],
    iconName: 'CreditCard',
    items: [
      {
        subtitle: 'الخدمات الأكثر طلباً',
        questions: [
          'ترتيب الخدمات من 1 إلى 3 (خدمات مالية / خدمات بريدية / خدمات حكومية).',
        ],
      },
      {
        subtitle: 'أسباب تعثر الإيراد وتسويق المنتجات',
        questions: [
          'هل هناك ضعف إقبال على خدمات معينة؟ (مع ذكر الخدمات الضعيفة).',
        ],
      },
      {
        subtitle: 'حجم الإقبال على خدمات الشمول المالي (فتح حسابات وإصدار بطاقات شهرياً)',
        questions: [
          'حسابات جارية جديدة شهرياً (ذهبي / فضي / يوم على يوم / بدون عائد).',
          'حسابات توفير عادي وسوبر توفير جديدة شهرياً.',
          'إصدار بطاقات ميزا معاشات وبطاقات إيزي باي شهرياً.',
        ],
      },
      {
        subtitle: 'متوسط عدد العمليات الشهرية تفصيلياً',
        questions: [
          'عمليات الحسابات الجارية والتوفير (عادي/سوبر)، المعاشات، والحوالات الفورية.',
          'عمليات الخدمات الحكومية.',
          'عمليات البريد السريع، الطرود، وإيزي بوكس (EasyBox).',
        ],
      },
      {
        subtitle: 'البيع الإضافي والمتقاطع (Cross-Selling)',
        questions: [
          'الخدمات الأكثر قابلية للبيع الإضافي عند تقديم خدمة (صرف المعاشات أو الحوالات).',
        ],
      },
    ],
  },
  {
    id: 4,
    slug: 'demographics-location',
    titleArabic: 'فئة الاستهداف الديموغرافي والبيئة المحيطة',
    titleEnglish: 'Customer Profiling & Micro-Location',
    description: 'تختص بأسئلة تحديد هوية المكتب الجغرافية، طبيعة السكان، والكثافة السكنية والاقتصادية.',
    color: '#8b5cf6',
    badgeBg: 'bg-purple-50',
    badgeBorder: 'border-purple-200',
    badgeText: 'text-purple-800',
    accentColor: 'border-r-purple-600',
    wizardStepIndices: [1, 2, 3],
    iconName: 'MapPin',
    items: [
      {
        subtitle: 'البيانات التعريفية والموقع',
        questions: [
          'اسم المكتب، الكود، القطاع، المنطقة، المحافظة/المركز، درجة المكتب (أولى/ثانية/ثالثة/وكيل مفرد، إلخ).',
          'العنوان التفصيلي وإحداثيات الموقع الجغرافي (Google Maps).',
        ],
      },
      {
        subtitle: 'طبيعة وميزة المنطقة المحيطة',
        questions: [
          'تصنيف المنطقة (تجارية / سكنية شعبية / سكنية راقية / صناعية / استثمارية / ريفية / مجمع خدمات حكومية / مدمجة / سياحية).',
          'المحيط التجاري في نطاق (1 - 3 كم) مثل الأسواق، التجار، المدارس، المستشفيات، إلخ.',
          'أبرز 3 معالم تجارية أو خدمية في محيط المكتب مباشرة.',
        ],
      },
      {
        subtitle: 'تحليل سلوك ومواصفات العملاء (Customer Profiling)',
        questions: [
          'الشريحة الأكثر تعاملاً من 1 إلى 7 (أصحاب معاشات، تجار/إلكتروني، طلاب، موظفون، أجانب، أسر، إعانات).',
          'متوسط عدد العملاء المترددين يومياً (أقل من 100 / 100-300 / 300-600 / أكثر من 600).',
          'المستوى الاقتصادي والقدرة الشرائية التقريبية (مرتفع / فوق المتوسط / متوسط / محدود الدخل).',
        ],
      },
    ],
  },
  {
    id: 5,
    slug: 'b2b-partnerships',
    titleArabic: 'فئة الشراكات وتنمية أعمال الشركات',
    titleEnglish: 'B2B Marketing & Merchant Partnerships',
    description: 'تختص بالأسئلة الموجهة للتعامل مع التجار والشركات المنافسة والمحلية.',
    color: '#d97706',
    badgeBg: 'bg-amber-50',
    badgeBorder: 'border-amber-200',
    badgeText: 'text-amber-800',
    accentColor: 'border-r-amber-600',
    wizardStepIndices: [9, 10],
    iconName: 'Handshake',
    items: [
      {
        subtitle: 'تحليل المنافسة المحيطة',
        questions: [
          'توجد منافذ منافسة بالقرب من المكتب؟ (شركات شحن، بنوك، منافذ دفع مثل فوري وأمان) واسمها.',
          'الميزة التنافسية المحلية التي تفضل مكتبك عن المنافسين (السعر / القرب / السرعة / الثقة / التعامل الإنساني).',
        ],
      },
      {
        subtitle: 'الحصة السوقية للتجارة الإلكترونية',
        questions: [
          'نسبة التجار/أصحاب الأعمال في المحيط الذين يستخدمون البريد لشحن طرودهم حالياً (أقل من 25% / 25%-50% / أكثر من 50%).',
        ],
      },
      {
        subtitle: 'فرص الشراكات الميدانية (B2B Marketing)',
        questions: [
          'هل تم تنفيذ زيارات ميدانية للتجار/المصانع/المدارس خلال الـ 6 أشهر الماضية؟ (عدد الزيارات / أسباب عدم التنفيذ).',
          'عدد العقود أو الاتفاقيات المبرمة مع تجار إلكترونيين/شركات (مع ذكر أمثلة للاتفاقيات).',
        ],
      },
    ],
  },
  {
    id: 6,
    slug: 'customer-experience',
    titleArabic: 'فئة جودة الخدمة ورضا العملاء',
    titleEnglish: 'Customer Experience & Service Quality',
    description: 'تختص بالأسئلة التي تقيس تجربة العميل والشكاوى وآليات الرصد الميداني.',
    color: '#e11d48',
    badgeBg: 'bg-rose-50',
    badgeBorder: 'border-rose-200',
    badgeText: 'text-rose-800',
    accentColor: 'border-r-rose-600',
    wizardStepIndices: [8],
    iconName: 'HeartHandshake',
    items: [
      {
        subtitle: 'معدل وأسباب الشكاوى',
        questions: [
          'متوسط عدد الشكاوى المسجلة شهرياً.',
          'أبرز أسباب شكاوى المواطنين (طول زمن الانتظار / عطل في السيستم / عدم توفر سيولة / سوء معاملة / عدم توفر ATM / أخرى).',
        ],
      },
      {
        subtitle: 'أدوات قياس الرضا الميداني',
        questions: [
          'مدى تفعيل صندوق المقترحات والشكاوى لقياس رضا العميل الميداني داخل المكتب (يوجد / لا يوجد).',
        ],
      },
    ],
  },
  {
    id: 7,
    slug: 'staff-empowerment',
    titleArabic: 'فئة التطوير البشري والتمكين التسويقي',
    titleEnglish: 'Staff Empowerment & Skills',
    description: 'تختص بأسئلة هيكل العاملين، الكوادر البشرية، والاحتياجات التدريبية للموظفين.',
    color: '#4f46e5',
    badgeBg: 'bg-indigo-50',
    badgeBorder: 'border-indigo-200',
    badgeText: 'text-indigo-800',
    accentColor: 'border-r-indigo-600',
    wizardStepIndices: [4, 9, 10],
    iconName: 'GraduationCap',
    items: [
      {
        subtitle: 'هيكل العاملين وإدارتهم',
        questions: [
          'بيانات الموظفين والإدارة (اسم مدير المكتب، الهواتف).',
          'عدد العاملين بالمكتب حالياً وتوزيعهم (موظفو شبابيك / مراجعون / إداريون وأمن ونظافة).',
          'موظف خدمة عملاء (يوجد / لا يوجد).',
        ],
      },
      {
        subtitle: 'التمكين والتطوير التسويقي',
        questions: [
          'مدى احتياج ممثلي الشبابيك للتدريب على مهارات البيع والتواصل مع العملاء (عاجل / متوسط / مؤهل تماماً).',
          'أهم 3 متطلبات تسويقية أو تشغيلية عاجلة يقترحها مدير المكتب لزيادة المبيعات.',
        ],
      },
    ],
  },
];
