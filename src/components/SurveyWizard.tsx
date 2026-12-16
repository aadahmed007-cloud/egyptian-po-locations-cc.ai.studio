import React, { useState, useEffect } from 'react';
import {
  SurveyData,
  PostOffice,
  SurveyResponseRecord,
} from '../types/survey';
import {
  SectionBasic,
  SectionLocation,
  SectionDemographics,
} from './survey/SurveySections';
import {
  SectionInfrastructure,
  SectionTechnology,
  SectionFinanceOps,
  SectionFinancialInclusion,
} from './survey/SurveySectionsPart2';
import {
  SectionComplaints,
  SectionMarketingTraining,
  SectionB2BAndSubmit,
} from './survey/SurveySectionsPart3';
import { SurveyOfficeQuickSearchMap } from './survey/SurveyOfficeQuickSearchMap';
import { SurveyCategoriesGuideModal } from './SurveyCategoriesGuideModal';
import { EgyptPostLogo } from './EgyptPostLogo';
import {
  CheckCircle,
  CheckCircle2,
  Check,
  Save,
  ArrowRight,
  ArrowLeft,
  Search,
  Building,
  Printer,
  QrCode,
  AlertTriangle,
  RotateCcw,
  MapPin,
  List,
  Compass,
  BookOpen,
  Layers,
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface SurveyWizardProps {
  onSurveySubmitted?: (record: SurveyResponseRecord) => void;
  onOpenScanner?: () => void;
  targetStep?: number;
}

const INITIAL_DATA: SurveyData = {
  office_code: '',
  office_name: '',
  postal_code: '',
  postal_sector: '',
  postal_area: '',
  governorate_district: '',
  office_manager_name: '',
  manager_mobile: '',
  office_internal_number: '',
  office_class: 'فئة أولى',
  office_building_type: 'مبنى منفصل',
  operational_status: 'نشط',

  office_detailed_address: '',
  google_maps_url: '',
  nearest_post_office_distance_km: 1.5,
  nearest_post_office_distance_known: false,
  surrounding_area_types: [],
  commercial_environment: [],
  landmark_1: '',
  landmark_2: '',
  landmark_3: '',

  customer_segment_ranks: [
    'أصحاب المعاشات وكبار السن',
    'صغار المستثمرين والتجار وأصحاب التجارة الإلكترونية',
    'طلاب وعمالة شبابية',
    'موظفو الجهاز الإداري للحكومة',
    'العمالة الوافدة / الأجانب / منظمات أجنبية مانحة',
    'الأسر والمواطنون (حوالات ومعاملات يومية)',
    'صرف إعانات وحياة كريمة وجهات خيرية',
  ],
  daily_customer_volume: 'من 100 إلى 300 عميل',
  customer_economic_level: 'متوسط (Middle-Income)',
  top_services_ranked: [],

  total_service_windows: 5,
  active_service_windows: 4,
  counter_employees: 4,
  reviewers: 1,
  postal_workers: 2,
  contract_workers: 1,
  customer_service_employee: 'يوجد',
  queue_system_status: 'يعمل بنجاح',
  air_conditioning_status: 'ممتازة',
  atm_status: 'يوجد داخل المكتب',
  internal_advertising_signage: 'يوجد',
  office_ownership: 'ملك للهيئة',
  office_area_sqm: 120,
  customer_hall_area_sqm: 55,
  staff_area_sqm: 45,
  accessibility_ramp: 'يوجد',
  building_condition: 'ممتاز',
  security_cameras: 'متوفر وتعمل',
  fire_fighting_system: 'متوفر وتعمل',
  equipped_safe: 'متوفر ومجهزة',
  power_water_stability: 'مستقرة تماماً',
  emergency_generator: 'غير متوفر',

  network_connection_type: 'ألياف ضوئية Fiber',
  monthly_system_downtime_hours: 1.5,
  working_computers: 5,
  nonworking_computers: 0,
  printer_count: 2,
  barcode_scanner_count: 3,
  pos_machine_count: 2,

  peak_hours_from: '09:00',
  peak_hours_to: '13:00',
  peak_days: [
    { day: 'أول الشهر (1-5)', reason: 'صرف المعاشات والمرتبات' },
    { day: 'منتصف الشهر (15)', reason: 'صرف تكافل وكرامة' },
    { day: 'الخميس أسبوعياً', reason: 'سحب وإيداع الحوالات' },
  ],
  nearby_competitors_exist: 'نعم',
  nearby_competitors_details: ['شركات شحن سريع', 'منافذ دفع إلكتروني مثل فوري وأمان'],
  weakness_network_coverage: 'لا',
  weakness_insufficient_cash: 'لا',
  weakness_low_service_demand: 'لا',
  weak_services: ['', '', '', '', ''],

  new_current_gold: 5,
  new_current_silver: 15,
  new_current_day_by_day: 4,
  new_current_no_interest: 8,
  new_regular_savings_accounts_monthly: 90,
  new_super_savings_accounts_monthly: 30,
  new_meza_pension_cards_monthly: 40,
  new_easypay_cards_monthly: 25,
  monthly_tx_regular_savings: 800,
  monthly_tx_super_savings: 250,
  monthly_tx_current_silver: 180,
  monthly_tx_current_gold: 80,
  monthly_tx_current_day_by_day: 50,
  monthly_tx_current_no_interest: 60,
  monthly_tx_pensions: 3500,
  daily_peak_pension_tx: 583,
  monthly_tx_instant_remittances: 1400,
  monthly_tx_gov_services: 600,
  monthly_tx_express_mail: 210,
  monthly_tx_parcels: 140,
  monthly_tx_easybox: 35,

  monthly_complaints_count: 2,
  complaint_causes: ['طول زمن الانتظار'],
  complaint_cause_other: '',
  customer_feedback_measurement: 'يوجد',

  local_competitive_advantage: 'الثقة في العلامة التجارية للبريد',
  estimated_market_share: '25%–50%',
  upsell_opportunity: 'فتح حساب توفير / سوبر توفير',

  service_brochures_available: 'يوجد',
  interactive_promotional_screens: 'لا يوجد',
  signage_clarity: 'واضحة وممتازة',

  sales_training_need: 'متوسط',

  field_visits_last_6_months: 'لا',
  field_visits_count: 0,
  no_field_visits_reason: 'ضغط العمل اليومي الداخلي',
  b2b_agreements_count: 1,
  agreement_examples: ['اتفاقية شحن طرود تاجر ملابس أونلاين', '', ''],

  urgent_requirement_1: '',
  urgent_requirement_2: '',
  urgent_requirement_3: '',

  final_manager_name: '',
  submission_date: '',
  official_acknowledgment: false,
};

const STEP_TITLES = [
  'التعريف بالاستبيان واختيار المكتب',
  'البيانات الأساسية للمكتب',
  'الموقع الجغرافي والبيئة المحيطة',
  'التحليل الديموغرافي وسلوك العملاء',
  'البنية التحتية والتشغيلية',
  'البنية التكنولوجية والشبكات',
  'التحليل المالي والعمليات والتنافسية',
  'خدمات الشمول المالي',
  'رضا العملاء ورصد الشكاوى',
  'الفرص التنافسية والترويج والتدريب',
  'الشراكات B2B والمقترحات والاعتماد',
  'المراجعة الشاملة قبل الإرسال',
];

const STEP_CATEGORIES = [
  { step: 0, categoryId: 4, name: 'تمهيد: تحديد وحصر المكتب', badge: 'حصر المكاتب', color: 'emerald' },
  { step: 1, categoryId: 4, name: 'فئة 4: الاستهداف الديموغرافي والبيئة المحيطة', badge: 'الفئة 4', color: 'purple' },
  { step: 2, categoryId: 4, name: 'فئة 4: الاستهداف الديموغرافي والبيئة المحيطة', badge: 'الفئة 4', color: 'purple' },
  { step: 3, categoryId: 4, name: 'فئة 4: الاستهداف الديموغرافي والبيئة المحيطة', badge: 'الفئة 4', color: 'purple' },
  { step: 4, categoryId: 1, name: 'فئة 1: البنية الإنشائية والتجهيزات المكانية', badge: 'الفئة 1', color: 'emerald' },
  { step: 5, categoryId: 2, name: 'فئة 2: الكفاءة التشغيلية والشبكات والتكنولوجيا', badge: 'الفئة 2', color: 'sky' },
  { step: 6, categoryId: 2, name: 'فئة 2 & 3: الكفاءة التشغيلية والمستهدفات التسويقية', badge: 'الفئة 2 و 3', color: 'teal' },
  { step: 7, categoryId: 3, name: 'فئة 3: المستهدفات التسويقية والشمول المالي', badge: 'الفئة 3', color: 'teal' },
  { step: 8, categoryId: 6, name: 'فئة 6: جودة الخدمة ورضا العملاء', badge: 'الفئة 6', color: 'rose' },
  { step: 9, categoryId: 5, name: 'فئة 5 & 7: الشراكات وتنمية الأعمال والتطوير البشري', badge: 'الفئة 5 و 7', color: 'amber' },
  { step: 10, categoryId: 5, name: 'فئة 5 & 7: الشراكات B2B والتمكين التسويقي', badge: 'الفئة 5 و 7', color: 'amber' },
  { step: 11, categoryId: 1, name: 'المراجعة الشاملة المعتمدة لكافة الفئات السبعة', badge: 'كافة الفئات 1-7', color: 'emerald' },
];

export const SurveyWizard: React.FC<SurveyWizardProps> = ({ onSurveySubmitted, onOpenScanner, targetStep }) => {
  const [currentStep, setCurrentStep] = useState<number>(() => {
    if (typeof targetStep === 'number' && targetStep >= 0 && targetStep < STEP_TITLES.length) {
      return targetStep;
    }
    return 0;
  });
  const [step0ViewMode, setStep0ViewMode] = useState<'map' | 'list'>('map');
  const [data, setData] = useState<SurveyData>(INITIAL_DATA);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [officesList, setOfficesList] = useState<PostOffice[]>([]);
  const [selectedOffice, setSelectedOffice] = useState<PostOffice | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submissionSuccess, setSubmissionSuccess] = useState<SurveyResponseRecord | null>(null);
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);
  const [isGuideOpen, setIsGuideOpen] = useState(false);

  // Sync step if targetStep changes externally
  useEffect(() => {
    if (typeof targetStep === 'number' && targetStep >= 0 && targetStep < STEP_TITLES.length) {
      setCurrentStep(targetStep);
    }
  }, [targetStep]);

  // Load registered offices for instant selection
  useEffect(() => {
    fetch('/api/offices')
      .then(res => res.json())
      .then(res => {
        if (res.success && res.offices) {
          setOfficesList(res.offices);
        }
      })
      .catch(() => {});
  }, []);

  // Sync selectedOffice if data.office_code is set
  useEffect(() => {
    if (data.office_code && officesList.length > 0 && !selectedOffice) {
      const match = officesList.find(o => o.office_code === data.office_code);
      if (match) setSelectedOffice(match);
    }
  }, [data.office_code, officesList, selectedOffice]);

  const updateData = (fields: Partial<SurveyData>) => {
    setData(prev => ({ ...prev, ...fields }));
    setErrors(prev => {
      const next = { ...prev };
      Object.keys(fields).forEach(k => delete next[k]);
      return next;
    });
  };

  const handleSelectOffice = async (office: PostOffice, autoProceed = false) => {
    // Check if this office has already been submitted
    try {
      const checkRes = await fetch(`/api/offices/${encodeURIComponent(office.office_code)}`).then(r => r.json());
      if (checkRes.is_submitted) {
        setDuplicateWarning(
          `تنبيه: تم اعتماد استبيان هذا المكتب (${office.office_name} - كود ${office.office_code}) مسبقاً برقم ${checkRes.existing_response?.response_id}. لا يمكن إعادة الإرسال لنفس المكتب.`
        );
        return;
      }
    } catch (e) {
      console.error(e);
    }

    setDuplicateWarning(null);
    setSelectedOffice(office);
    updateData({
      office_code: office.office_code,
      office_name: office.office_name,
      postal_code: office.postal_code,
      postal_sector: office.postal_sector,
      postal_area: office.postal_area,
      governorate_district: office.governorate_district,
      office_manager_name: office.office_manager_name,
      manager_mobile: office.manager_mobile,
      office_internal_number: office.office_internal_number || '',
      office_class: office.office_class as any,
      office_building_type: office.office_building_type as any,
      operational_status: (office.operational_status as any) || 'نشط',
      final_manager_name: office.office_manager_name,
    });

    if (autoProceed) {
      setCurrentStep(1);
    }
  };

  const validateStep = (step: number): boolean => {
    const errs: Record<string, string> = {};

    if (step === 1) {
      if (!data.office_code?.trim()) errs.office_code = 'كود المكتب البريدي مطلوب';
      if (!data.office_name?.trim()) errs.office_name = 'اسم المكتب مطلوب';
      if (!data.postal_code?.trim()) errs.postal_code = 'الكود البريدي مطلوب (5 أرقام)';
      if (!data.postal_sector) errs.postal_sector = 'القطاع البريدي مطلوب';
      if (!data.postal_area) errs.postal_area = 'المنطقة البريدية مطلوبة';
      if (!data.governorate_district) errs.governorate_district = 'المحافظة مطلوبة';
      if (!data.office_manager_name?.trim()) errs.office_manager_name = 'اسم مدير المكتب مطلوب';
      if (!data.manager_mobile?.trim() || !/^01[0125][0-9]{8}$/.test(data.manager_mobile)) {
        errs.manager_mobile = 'رقم الهاتف يجب أن يكون رقم محمول مصري صحيح (11 رقم يبدأ بـ 01)';
      }
      if (!data.operational_status) {
        errs.operational_status = 'يرجى تحديد الحالة التشغيلية للمكتب (نشط، تحت الصيانة، مغلق مؤقتاً)';
      }
    } else if (step === 2) {
      if (!data.office_detailed_address?.trim()) errs.office_detailed_address = 'العنوان التفصيلي مطلوب';
      if (!data.nearest_post_office_distance_known && (data.nearest_post_office_distance_km === null || data.nearest_post_office_distance_km === undefined)) {
        errs.nearest_post_office_distance_km = 'المسافة لأقرب مكتب مطلوبة أو قم باختيار "لا يمكن التحديد"';
      }
      if (data.surrounding_area_types.length === 0) {
        errs.surrounding_area_types = 'يرجى اختيار ميزة المنطقة المحيطة واحدة على الأقل';
      }
      if (data.commercial_environment.length === 0) {
        errs.commercial_environment = 'يرجى اختيار عنصر تجاري واحد على الأقل';
      }
      if (!data.landmark_1?.trim()) errs.landmark_1 = 'المعلم الأول مطلوب';
    } else if (step === 3) {
      if (data.top_services_ranked.length < 3) {
        errs.top_services_ranked = 'يرجى اختيار وتحديد أهم 3 خدمات بالترتيب';
      }
    } else if (step === 10) {
      if (!data.urgent_requirement_1?.trim()) {
        errs.urgent_requirement_1 = 'المتطلب التسويقي أو التشغيلي الأول مطلوب';
      }
      if (!data.final_manager_name?.trim()) {
        errs.final_manager_name = 'اسم مدير المكتب مطلوب للاعتماد';
      }
      if (!data.official_acknowledgment) {
        errs.official_acknowledgment = 'يجب الموافقة على الإقرار والتعهد بصحة البيانات للمتابعة';
      }
    }

    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, STEP_TITLES.length - 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrev = () => {
    setCurrentStep(prev => Math.max(prev - 1, 0));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDraft = async () => {
    try {
      const res = await fetch('/api/responses/draft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answers: data }),
      }).then(r => r.json());

      if (res.success) {
        setDraftNotice(`تم حفظ مسودة الاستبيان بنجاح برقم (${res.record.response_id}). يمكنك الرجوع إليها واستكمالها في أي وقت.`);
        setTimeout(() => setDraftNotice(null), 6000);
      } else {
        alert(res.error || 'تعذر حفظ المسودة');
      }
    } catch (e: any) {
      alert('خطأ أثناء حفظ المسودة: ' + e.message);
    }
  };

  const handleSubmitFinal = async () => {
    if (!validateStep(10)) {
      setCurrentStep(10);
      return;
    }

    setIsSubmitting(true);
    setDuplicateWarning(null);

    try {
      const res = await fetch('/api/responses/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          answers: {
            ...data,
            submission_date: new Date().toISOString(),
          },
          office: {
            office_code: data.office_code,
            office_name: data.office_name,
            postal_code: data.postal_code,
            postal_sector: data.postal_sector,
            postal_area: data.postal_area,
            governorate_district: data.governorate_district,
            office_manager_name: data.office_manager_name,
            manager_mobile: data.manager_mobile,
            office_internal_number: data.office_internal_number,
            office_class: data.office_class,
            office_building_type: data.office_building_type,
          },
        }),
      }).then(r => r.json());

      if (res.success && res.record) {
        setSubmissionSuccess(res.record);
        confetti({
          particleCount: 80,
          spread: 70,
          origin: { y: 0.6 },
        });
        if (onSurveySubmitted) onSurveySubmitted(res.record);
      } else {
        setDuplicateWarning(res.error || 'تعذر إرسال الاستبيان');
      }
    } catch (e: any) {
      setDuplicateWarning('حدث خطأ في الاتصال بالخادم: ' + e.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const filteredOffices = officesList.filter(o =>
    o.office_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.office_code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    o.governorate_district.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // If already submitted successfully
  if (submissionSuccess) {
    return (
      <div className="max-w-3xl mx-auto py-8 px-4">
        <div className="bg-white border border-emerald-200 rounded-xl p-6 sm:p-8 shadow-sm text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center mx-auto shadow-inner">
            <CheckCircle className="w-10 h-10" />
          </div>

          <div>
            <h2 className="text-xl font-bold text-emerald-950">
              تم اعتماد وإرسال استبيان المكتب البريدي بنجاح!
            </h2>
            <p className="text-sm text-stone-600 mt-1">
              تم تسجيل كافة المؤشرات الميدانية والتشغيلية وربطها بقاعدة البيانات المركزية للهيئة القومية للبريد.
            </p>
          </div>

          {/* Secure Thermal Label representation */}
          <div className="max-w-md mx-auto bg-stone-50 border-2 border-dashed border-stone-300 rounded-lg p-5 text-right font-mono text-xs space-y-3">
            <div className="flex items-center justify-between border-b border-stone-200 pb-2">
              <div className="flex items-center gap-2">
                <EgyptPostLogo size="xs" />
                <span className="font-bold text-emerald-900 text-sm">البريد المصري — Survey ID</span>
              </div>
              <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded text-2xs font-bold">
                COMPLETED
              </span>
            </div>

            <div className="space-y-1 text-stone-700">
              <div className="flex justify-between">
                <span className="text-stone-500 font-sans">كود الاستجابة:</span>
                <span className="font-bold text-stone-900">{submissionSuccess.response_id}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 font-sans">كود المكتب:</span>
                <span>{submissionSuccess.office_code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 font-sans">اسم المكتب:</span>
                <span className="font-sans font-semibold">{submissionSuccess.office_name}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 font-sans">المحافظة / القطاع:</span>
                <span className="font-sans">{submissionSuccess.governorate} — {submissionSuccess.postal_sector}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-stone-500 font-sans">تاريخ الاعتماد:</span>
                <span>{new Date(submissionSuccess.submitted_at || '').toLocaleString('ar-EG')}</span>
              </div>
            </div>

            {/* Barcode & QR representation - satisfies secure UID rules */}
            <div className="pt-3 border-t border-stone-200 flex flex-col items-center justify-center gap-2">
              <div className="text-center font-mono text-2xs text-stone-500">
                Secure UID: {submissionSuccess.id.slice(0, 16)}
              </div>
              <div className="h-10 w-48 bg-stone-900 flex items-center justify-center text-white text-2xs tracking-widest px-2">
                || | ||| | |||| | || |
              </div>
              <div className="text-3xs text-stone-400">
                * لا يتضمن أي بيانات شخصية للمواطنين وفقاً للوائح الأمان *
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-4 border-t border-stone-100">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-sm font-semibold transition-colors shadow-xs"
            >
              <Printer className="w-4 h-4" />
              <span>طباعة إشعار الاعتماد والملصق الحراري</span>
            </button>

            <button
              onClick={() => {
                setSubmissionSuccess(null);
                setData(INITIAL_DATA);
                setCurrentStep(0);
              }}
              className="flex items-center gap-2 px-4 py-2 border border-stone-300 hover:bg-stone-100 text-stone-700 rounded-lg text-sm font-semibold transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              <span>تسجيل استبيان لمكتب آخر</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  const progressPercent = Math.round((currentStep / (STEP_TITLES.length - 1)) * 100);

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-5">
      {/* Draft Notification Banner */}
      {draftNotice && (
        <div className="p-3 bg-amber-50 border border-amber-300 rounded-xl text-xs font-semibold text-amber-900 flex items-center justify-between shadow-2xs">
          <span>{draftNotice}</span>
          <button onClick={() => setDraftNotice(null)} className="text-amber-700 hover:underline">
            إغلاق
          </button>
        </div>
      )}

      {/* Duplicate Warning */}
      {duplicateWarning && (
        <div className="p-3 bg-red-50 border border-red-300 rounded-xl text-xs font-semibold text-red-900 flex items-start gap-2 shadow-2xs">
          <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
          <span>{duplicateWarning}</span>
        </div>
      )}

      {/* Wizard Header & Progress */}
      <div className="bg-white border border-stone-200/90 rounded-xl p-4 sm:p-5 shadow-2xs">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div className="flex items-center gap-3">
            <EgyptPostLogo size="md" />
            <div>
              <div className="flex items-center gap-2">
                <span className="text-2xs font-bold uppercase tracking-wider text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  خطوة {currentStep + 1} من {STEP_TITLES.length}
                </span>
                <span className="text-2xs font-bold text-stone-500">
                  ({progressPercent}% مكتمل)
                </span>
                {STEP_CATEGORIES[currentStep] && (
                  <span className="hidden sm:inline-flex items-center gap-1 text-2xs font-bold px-2 py-0.5 rounded-full bg-stone-100 text-stone-800 border border-stone-200">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-600" />
                    <span>{STEP_CATEGORIES[currentStep].name}</span>
                  </span>
                )}
              </div>
              <h2 className="text-base sm:text-lg font-bold text-emerald-950 mt-0.5">
                {STEP_TITLES[currentStep]}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsGuideOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-900 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors border border-emerald-200 shadow-2xs"
              title="عرض الدليل المعتمد لفئات ومحاور استبيان المكاتب البريدية"
            >
              <BookOpen className="w-3.5 h-3.5 text-emerald-700" />
              <span>دليل الفئات السبعة</span>
            </button>

            {currentStep > 0 && (
              <span className="text-xs text-stone-500 font-mono hidden sm:inline-block ml-1">
                {data.office_name ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-950 font-bold border border-emerald-300 text-2xs shadow-2xs">
                    <span className="w-2 h-2 rounded-full bg-emerald-600" />
                    <span>مكتب:</span>
                    <span>{data.office_name}</span>
                  </span>
                ) : 'مكتب غير مسمى'}
              </span>
            )}
            {currentStep > 0 && currentStep < STEP_TITLES.length - 1 && (
              <button
                type="button"
                onClick={handleSaveDraft}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-emerald-950 bg-stone-50 hover:bg-stone-100 rounded-lg transition-colors border border-stone-200"
                title="حفظ ما تم إدخاله كمسودة"
              >
                <Save className="w-3.5 h-3.5 text-stone-500" />
                <span>حفظ مسودة</span>
              </button>
            )}
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-stone-100 h-2 rounded-full overflow-hidden">
          <div
            className="bg-emerald-800 h-full transition-all duration-300 rounded-full"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <div className="flex justify-between items-center text-2xs text-stone-500 mt-1.5 font-medium">
          <span>اختيار المكتب</span>
          <span className="font-semibold text-emerald-800 font-mono">{progressPercent}% مكتمل</span>
          <span>الاعتماد الرسمي</span>
        </div>
      </div>

      {/* Step Content */}
      <div className="bg-white border border-stone-200 rounded-xl p-6 shadow-2xs min-h-[420px]">
        {currentStep === 0 && (
          <div className="space-y-6">
            <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4">
              <h3 className="text-sm font-bold text-emerald-950 mb-1">
                استطلاع رأي وحصر شامل للمكاتب البريدية
              </h3>
              <p className="text-xs text-emerald-900 leading-relaxed">
                يهدف هذا الاستبيان إلى قياس الفرص التنافسية والتسويقية للمكتب البريدي، ورصد القوة الشرائية
                والطبيعة السكانية للمحيط الجغرافي. يرجى توخي الدقة في تقديم البيانات واستكمال الأرقام والتقديرات
                الواقعية، حيث تبنى عليها قرارات تطوير الخدمات وتخصيص الموارد وزيادة القدرة التنافسية.
              </p>
            </div>

            <div>
              {/* Mode Switcher */}
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3 bg-stone-100/90 p-2 rounded-xl border border-stone-200">
                <div className="flex items-center gap-1 bg-white p-1 rounded-lg border border-stone-200 shadow-2xs">
                  <button
                    type="button"
                    onClick={() => setStep0ViewMode('map')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                      step0ViewMode === 'map'
                        ? 'bg-emerald-800 text-amber-300 shadow-xs ring-1 ring-emerald-900'
                        : 'text-stone-600 hover:text-emerald-950 hover:bg-stone-50'
                    }`}
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>خريطة المكاتب والبحث السريع</span>
                    <span className="px-1.5 py-0.2 rounded-full text-3xs font-mono bg-amber-400 text-emerald-950">
                      تمركز فوري
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setStep0ViewMode('list')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                      step0ViewMode === 'list'
                        ? 'bg-emerald-800 text-amber-300 shadow-xs ring-1 ring-emerald-900'
                        : 'text-stone-600 hover:text-emerald-950 hover:bg-stone-50'
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                    <span>قائمة المكاتب</span>
                  </button>
                </div>

                <div className="flex items-center gap-2 text-2xs text-stone-600 font-medium">
                  <span>المكاتب المسجلة:</span>
                  <strong className="font-mono text-emerald-900 bg-white px-2 py-0.5 rounded border border-stone-200">
                    {filteredOffices.length} مكتب
                  </strong>
                </div>
              </div>

              {/* Selected Office Confirmation Panel - High-contrast luminous green highlight */}
              {selectedOffice && (
                <div className="mb-4 p-4.5 rounded-2xl bg-gradient-to-r from-emerald-50 via-green-50 to-teal-50 border-2 border-emerald-600 shadow-md ring-4 ring-emerald-500/25 space-y-3 animate-in fade-in duration-200 office-highlight-active">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-200 pb-3">
                    <div className="flex items-center gap-3">
                      <span className="relative flex h-4 w-4 shrink-0">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-600 border-2 border-white"></span>
                      </span>
                      <div>
                        <div className="text-xs font-extrabold text-stone-900 flex flex-wrap items-center gap-2">
                          <span className="text-emerald-950 font-bold">المكتب المُظلل والمُختار:</span>
                          <span className="bg-emerald-700 text-white font-black text-sm px-3 py-1 rounded-lg ring-2 ring-emerald-800 shadow-xs inline-flex items-center gap-1.5">
                            <span>🖍️</span>
                            <span>{selectedOffice.office_name}</span>
                          </span>
                          <span className="px-2.5 py-0.5 text-3xs font-extrabold bg-emerald-800 text-emerald-100 rounded-full shadow-2xs border border-emerald-700">
                            ✓ تم التظليل بالأخضر
                          </span>
                        </div>
                        <div className="text-2xs text-stone-600 font-medium mt-1">
                          كود المكتب: <span className="font-mono font-bold text-stone-900">{selectedOffice.office_code}</span> | المحافظة: <span className="font-semibold text-stone-800">{selectedOffice.governorate_district}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOffice(null);
                          setData(INITIAL_DATA);
                        }}
                        className="text-2xs font-semibold text-stone-600 hover:text-red-700 hover:underline px-2.5 py-1.5 rounded-lg border border-stone-200 bg-white"
                      >
                        إلغاء التظليل
                      </button>
                      <button
                        type="button"
                        onClick={() => setCurrentStep(1)}
                        className="flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow-sm ring-2 ring-emerald-600/40"
                      >
                        <span>تأكيد وبدء الاستبيان</span>
                        <ArrowLeft className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs bg-white/95 p-3 rounded-lg border border-emerald-300 shadow-2xs">
                    <div>
                      <span className="text-stone-500 text-3xs block">الرقم البريدي:</span>
                      <span className="font-mono font-bold text-stone-900">{selectedOffice.postal_code || '—'}</span>
                    </div>
                    <div>
                      <span className="text-stone-500 text-3xs block">القطاع البريدي:</span>
                      <span className="font-semibold text-stone-800">{selectedOffice.postal_sector || '—'}</span>
                    </div>
                    <div>
                      <span className="text-stone-500 text-3xs block">المدير المسؤول:</span>
                      <span className="font-semibold text-stone-800">{selectedOffice.office_manager_name || '—'}</span>
                    </div>
                    <div>
                      <span className="text-stone-500 text-3xs block">فئة المكتب:</span>
                      <span className="font-bold text-emerald-800">{selectedOffice.office_class || '—'}</span>
                    </div>
                  </div>
                </div>
              )}

              {/* View 1: Quick Search & Map Centering */}
              {step0ViewMode === 'map' && (
                <div className="animate-in fade-in duration-200">
                  <SurveyOfficeQuickSearchMap
                    offices={officesList}
                    selectedOffice={selectedOffice}
                    onSelectOffice={(office) => handleSelectOffice(office, false)}
                  />
                </div>
              )}

              {/* View 2: Traditional Search & List View */}
              {step0ViewMode === 'list' && (
                <div className="space-y-3 animate-in fade-in duration-200">
                  <div className="relative">
                    <Search className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
                    <input
                      type="text"
                      placeholder="ابحث باسم المكتب أو الكود أو المحافظة..."
                      value={searchQuery}
                      onChange={e => setSearchQuery(e.target.value)}
                      className="w-full pr-9 pl-3 py-2.5 text-xs border rounded-lg bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-emerald-700/20"
                    />
                  </div>

                  {/* Extended height database office list */}
                  <div className="max-h-[440px] overflow-y-auto space-y-2 border border-stone-200 rounded-xl p-2.5 bg-stone-50/70">
                    {filteredOffices.length === 0 ? (
                      <div className="text-center py-6 text-xs text-stone-500">
                        لا توجد مكاتب مطابقة لبحثك. يمكنك النقر على زر "إدخال مكتب جديد" بالأسفل.
                      </div>
                    ) : (
                      filteredOffices.slice(0, 40).map(off => {
                        const isSelected = selectedOffice?.office_code === off.office_code;
                        return (
                          <div
                            key={off.office_code}
                            onClick={() => {
                              if (isSelected) {
                                setCurrentStep(1);
                              } else {
                                handleSelectOffice(off, false);
                              }
                            }}
                            className={`w-full text-right p-3.5 rounded-xl transition-all flex flex-wrap sm:flex-nowrap items-center justify-between gap-3 cursor-pointer group ${
                              isSelected
                                ? 'bg-gradient-to-r from-emerald-100/90 via-emerald-50 to-green-100/80 border-2 border-emerald-600 ring-4 ring-emerald-500/30 shadow-md border-r-6 border-r-emerald-700 office-highlight-active'
                                : 'bg-white hover:bg-emerald-50/40 border border-stone-200 hover:border-emerald-300 shadow-2xs hover:shadow-sm'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <div
                                className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 text-xs transition-colors shadow-2xs ${
                                  isSelected
                                    ? 'bg-emerald-700 text-white font-black'
                                    : 'bg-stone-100 text-stone-500 group-hover:bg-emerald-100 group-hover:text-emerald-900'
                                }`}
                              >
                                {isSelected ? '✓' : <Building className="w-4 h-4" />}
                              </div>

                              <div>
                                <div className="text-xs font-bold text-stone-900 flex flex-wrap items-center gap-2">
                                  {/* Office Name with green highlighter effect when clicked */}
                                  <span
                                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-black transition-all ${
                                      isSelected
                                        ? 'bg-emerald-700 text-white ring-2 ring-emerald-800 shadow-xs'
                                        : 'text-stone-900 group-hover:bg-emerald-100/80 group-hover:text-emerald-950'
                                    }`}
                                  >
                                    {isSelected && <span>🖍️</span>}
                                    <span>{off.office_name}</span>
                                  </span>

                                  {isSelected && (
                                    <span className="text-3xs font-black text-emerald-900 bg-emerald-100 border border-emerald-300 px-2 py-0.5 rounded shadow-2xs">
                                      ★ مُظلل ومُختار
                                    </span>
                                  )}
                                </div>

                                <div className="text-2xs text-stone-600 mt-1">
                                  كود: <span className="font-mono font-bold text-stone-900">{off.office_code}</span> | المحافظة: {off.governorate_district} | المدير: {off.office_manager_name || 'غير مسجل'}
                                </div>
                              </div>
                            </div>

                            <div className="shrink-0 mr-auto sm:mr-0">
                              {isSelected ? (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setCurrentStep(1);
                                  }}
                                  className="flex items-center gap-1.5 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-900 px-3.5 py-1.5 rounded-lg shadow-xs transition-colors"
                                >
                                  <CheckCircle2 className="w-4 h-4 text-amber-300" />
                                  <span>تأكيد ومتابعة ←</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleSelectOffice(off, false);
                                  }}
                                  className="text-2xs font-semibold text-stone-600 group-hover:text-amber-950 bg-stone-100 group-hover:bg-amber-200/80 px-3 py-1.5 rounded-lg border border-stone-200 group-hover:border-amber-400 transition-colors shadow-2xs"
                                >
                                  تظليل واختيار هذا المكتب
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-stone-200 flex items-center justify-between">
              <span className="text-xs text-stone-500">مكتبك غير مدرج في القائمة أعلاه؟</span>
              <button
                type="button"
                onClick={() => {
                  setSelectedOffice(null);
                  setData(INITIAL_DATA);
                  setCurrentStep(1);
                }}
                className="px-3.5 py-1.5 bg-emerald-800 text-white rounded-md text-xs font-semibold hover:bg-emerald-900"
              >
                إدخال بيانات مكتب جديد يدويًا
              </button>
            </div>
          </div>
        )}

        {currentStep === 1 && <SectionBasic data={data} updateData={updateData} errors={errors} />}
        {currentStep === 2 && <SectionLocation data={data} updateData={updateData} errors={errors} />}
        {currentStep === 3 && <SectionDemographics data={data} updateData={updateData} errors={errors} />}
        {currentStep === 4 && <SectionInfrastructure data={data} updateData={updateData} errors={errors} />}
        {currentStep === 5 && <SectionTechnology data={data} updateData={updateData} errors={errors} />}
        {currentStep === 6 && <SectionFinanceOps data={data} updateData={updateData} errors={errors} />}
        {currentStep === 7 && <SectionFinancialInclusion data={data} updateData={updateData} errors={errors} />}
        {currentStep === 8 && <SectionComplaints data={data} updateData={updateData} errors={errors} />}
        {currentStep === 9 && <SectionMarketingTraining data={data} updateData={updateData} errors={errors} />}
        {currentStep === 10 && <SectionB2BAndSubmit data={data} updateData={updateData} errors={errors} />}

        {/* Step 11: Review before final submission */}
        {currentStep === 11 && (
          <div className="space-y-4">
            <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
              الخطوة الأخيرة: مراجعة البيانات قبل الإرسال النهائي
            </h3>
            <p className="text-xs text-stone-600">
              يرجى مراجعة ملخص بيانات المكتب أدناه قبل الضغط على زر الاعتماد والإرسال. بمجرد الإرسال،
              سيتم قفل الاستبيان وإصدار كود الاستجابة والملصق المعتمد.
            </p>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs bg-stone-50 p-4 rounded-lg border border-stone-200">
              <div>
                <span className="text-stone-500 block">اسم المكتب:</span>
                <span className="font-bold text-stone-900">{data.office_name || '—'}</span>
              </div>
              <div>
                <span className="text-stone-500 block">كود المكتب:</span>
                <span className="font-bold text-stone-900 font-mono">{data.office_code || '—'}</span>
              </div>
              <div>
                <span className="text-stone-500 block">المحافظة والمنطقة:</span>
                <span className="font-medium text-stone-800">{data.governorate_district} — {data.postal_area}</span>
              </div>
              <div>
                <span className="text-stone-500 block">الحالة التشغيلية للمكتب:</span>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  data.operational_status === 'نشط'
                    ? 'bg-emerald-100 text-emerald-950 border border-emerald-300'
                    : data.operational_status === 'تحت الصيانة'
                    ? 'bg-amber-100 text-amber-950 border border-amber-300'
                    : 'bg-rose-100 text-rose-950 border border-rose-300'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${
                    data.operational_status === 'نشط'
                      ? 'bg-emerald-600'
                      : data.operational_status === 'تحت الصيانة'
                      ? 'bg-amber-600'
                      : 'bg-rose-600'
                  }`} />
                  <span>{data.operational_status || 'نشط'}</span>
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">المدير ورقم الهاتف:</span>
                <span className="font-medium text-stone-800">{data.office_manager_name} ({data.manager_mobile})</span>
              </div>
              <div>
                <span className="text-stone-500 block">المسافة لأقرب مكتب:</span>
                <span className="font-medium text-stone-800">
                  {data.nearest_post_office_distance_known ? 'لا يمكن التحديد' : `${data.nearest_post_office_distance_km} كم`}
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">أهم 3 خدمات طلباً:</span>
                <span className="font-medium text-stone-800">{data.top_services_ranked.join(' | ') || '—'}</span>
              </div>
              <div>
                <span className="text-stone-500 block">إجمالي الشبابيك العاملة:</span>
                <span className="font-medium text-stone-800">{data.active_service_windows} من {data.total_service_windows}</span>
              </div>
              <div>
                <span className="text-stone-500 block">عمليات صرف المعاشات:</span>
                <span className="font-bold text-emerald-900 font-mono">
                  {(Number(data.monthly_tx_pensions) || 0).toLocaleString('ar-EG')} عملية / شهر (~{Math.round((Number(data.monthly_tx_pensions) || 0) / 6).toLocaleString('ar-EG')} يومياً في الذروة)
                </span>
              </div>
              <div>
                <span className="text-stone-500 block">المتطلب العاجل:</span>
                <span className="font-medium text-stone-800">{data.urgent_requirement_1}</span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Navigation Footer */}
      <div className="flex items-center justify-between mt-5">
        <button
          type="button"
          onClick={handlePrev}
          disabled={currentStep === 0}
          className="flex items-center gap-1.5 px-4 py-2 border border-stone-300 text-stone-700 rounded-lg text-xs font-semibold hover:bg-stone-50 disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>السابق</span>
        </button>

        <div className="flex items-center gap-2">
          {currentStep < STEP_TITLES.length - 1 ? (
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center gap-1.5 px-5 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs"
            >
              <span>التالي</span>
              <ArrowLeft className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleSubmitFinal}
              disabled={isSubmitting}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-colors shadow-md disabled:opacity-50"
            >
              <CheckCircle className="w-4 h-4" />
              <span>{isSubmitting ? 'جارٍ الاعتماد والإرسال...' : 'اعتماد وإرسال الاستبيان نهائياً'}</span>
            </button>
          )}
        </div>
      </div>

      <SurveyCategoriesGuideModal
        isOpen={isGuideOpen}
        onClose={() => setIsGuideOpen(false)}
        activeCategoryId={STEP_CATEGORIES[currentStep]?.categoryId || 1}
      />
    </div>
  );
};
