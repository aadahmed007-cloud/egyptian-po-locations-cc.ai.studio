import React, { useState, useEffect } from 'react';
import { SurveyResponseRecord } from '../types/survey';
import { useAdminAuth } from '../context/AdminAuthContext';
import { SURVEY_CATEGORIES } from '../data/surveyCategories';
import {
  X,
  Printer,
  MapPin,
  CheckCircle,
  Building2,
  Cpu,
  CreditCard,
  Layers,
  Handshake,
  HeartHandshake,
  GraduationCap,
  Sparkles,
  ShieldCheck,
  Zap,
  TrendingUp,
  AlertTriangle,
  Info,
  Send,
  CheckCircle2,
  Compass,
  ExternalLink,
  Search,
} from 'lucide-react';
import { EgyptPostLogo } from './EgyptPostLogo';
import { MapsGroundingPanel } from './MapsGroundingPanel';
import { extractCoordinatesFromGoogleMapsUrl, buildGoogleMapsSearchUrl } from '../utils/coordinates';

interface ResponseDetailsModalProps {
  response: SurveyResponseRecord | null;
  onClose: () => void;
  onResponseUpdated?: (updated: SurveyResponseRecord) => void;
}

export const ResponseDetailsModal: React.FC<ResponseDetailsModalProps> = ({
  response,
  onClose,
  onResponseUpdated,
}) => {
  const { authFetch } = useAdminAuth();
  const [activeTab, setActiveTab] = useState<number | 'all'>('all');
  const [isSendingAlert, setIsSendingAlert] = useState(false);
  const [alertSuccess, setAlertSuccess] = useState<string | null>(null);
  const [showMapsGrounding, setShowMapsGrounding] = useState(false);
  const [isEditingLocation, setIsEditingLocation] = useState(false);
  const [locationDraft, setLocationDraft] = useState('');
  const [isSavingLocation, setIsSavingLocation] = useState(false);
  const [locationFeedback, setLocationFeedback] = useState<{ ok: boolean; message: string } | null>(null);

  useEffect(() => {
    setShowMapsGrounding(false);
    setIsEditingLocation(false);
    setLocationFeedback(null);
  }, [response?.response_id, response?.id]);

  if (!response) return null;

  const handleSaveOfficeLocation = async (rawUrlOrCoords: string) => {
    const trimmed = rawUrlOrCoords.trim();
    if (!trimmed) {
      setLocationFeedback({ ok: false, message: 'يرجى إدخال رابط Google Maps أو إحداثيات صحيحة.' });
      return;
    }

    setIsSavingLocation(true);
    setLocationFeedback(null);
    try {
      const res = await authFetch(`/api/offices/${encodeURIComponent(response.office_code)}/location`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ google_maps_url: trimmed }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        setLocationFeedback({ ok: false, message: data.error || 'تعذر حفظ موقع المكتب.' });
        return;
      }
      if (data.response && onResponseUpdated) {
        onResponseUpdated(data.response);
      }
      setIsEditingLocation(false);
      setLocationFeedback({
        ok: true,
        message: `تم تحديث موقع المكتب إلى (${Number(data.coordinates?.lat).toFixed(5)}, ${Number(data.coordinates?.lng).toFixed(5)})`,
      });
    } catch {
      setLocationFeedback({ ok: false, message: 'تعذر الاتصال بالخادم أثناء حفظ الإحداثيات.' });
    } finally {
      setIsSavingLocation(false);
    }
  };
  const a = response.answers;
  const officeCoords = extractCoordinatesFromGoogleMapsUrl(
    a?.google_maps_url,
    response.governorate,
    response.office_code
  );

  const pensionTx = Number(a?.monthly_tx_pensions) || 0;
  const isBelowAverage = pensionTx < 2618;
  const deficit = Math.max(0, 2618 - pensionTx);
  const deficitPct = Math.round((deficit / 2618) * 100);

  const handleSendAlert = async () => {
    setIsSendingAlert(true);
    try {
      const res = await authFetch('/api/alerts/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_office_codes: [response.office_code],
          custom_message: `تنبيه تشغيلي عاجل لمدير مكتب ${response.office_name}: متوسط عمليات المعاشات بمكتبكم (${pensionTx.toLocaleString('ar-EG')} عملية) يقل عن معدل الهيئة المستهدف (~2,618 عملية). يُرجى تفعيل خطة تيسير المعاملات واستقطاب بطاقات ميزة وتكثيف جهود الصرف.`,
          dispatched_by: 'لوحة التحكم الإدارية',
          channels: ['sms', 'internal_system'],
          threshold: 2618,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setAlertSuccess(`تم إرسال التنبيه التشغيلي بنجاح إلى مدير المكتب (${response.manager_name} - ${response.manager_mobile})`);
        setTimeout(() => setAlertSuccess(null), 5000);
      }
    } catch (err) {
      console.error('Failed to dispatch alert:', err);
    } finally {
      setIsSendingAlert(false);
    }
  };

  const getCategoryIcon = (id: number, className = 'w-4 h-4') => {
    switch (id) {
      case 1: return <Building2 className={className} />;
      case 2: return <Cpu className={className} />;
      case 3: return <CreditCard className={className} />;
      case 4: return <MapPin className={className} />;
      case 5: return <Handshake className={className} />;
      case 6: return <HeartHandshake className={className} />;
      case 7: return <GraduationCap className={className} />;
      default: return <Layers className={className} />;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-stone-200">
        {/* Header */}
        <div className="px-5 py-4 border-b border-stone-200 flex items-center justify-between bg-gradient-to-l from-emerald-950 via-emerald-900 to-emerald-850 text-white shrink-0">
          <div className="flex items-center gap-3">
            <EgyptPostLogo size="md" />
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold text-white">{response.office_name}</h2>
                <span className="px-2.5 py-0.5 rounded-full text-2xs font-mono font-extrabold bg-amber-400 text-emerald-950">
                  {response.response_id}
                </span>
                <span className="px-2 py-0.5 rounded-full text-2xs font-bold bg-emerald-800 text-emerald-100 border border-emerald-700">
                  {a.office_class}
                </span>
              </div>
              <p className="text-xs text-emerald-200 mt-0.5">
                كود: <span className="font-mono text-white font-bold">{response.office_code}</span> | 
                القطاع: <span className="text-white font-semibold">{a.postal_sector || response.postal_sector}</span> | 
                المنطقة: <span className="text-white font-semibold">{a.postal_area || response.postal_area}</span> | 
                المحافظة: <span className="text-white font-semibold">{response.governorate}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-800 hover:bg-emerald-750 rounded-lg transition-colors border border-emerald-700 shadow-2xs"
              title="طباعة الاستمارة"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-emerald-200 hover:text-white hover:bg-emerald-800/60 rounded-lg transition-colors"
              title="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Categories Tab Navigation Bar */}
        <div className="px-4 py-2 bg-stone-100/90 border-b border-stone-200 overflow-x-auto shrink-0 flex items-center gap-1.5 text-xs">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-lg font-bold transition-all shrink-0 flex items-center gap-1.5 ${
              activeTab === 'all'
                ? 'bg-emerald-800 text-white shadow-2xs'
                : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>عرض شامل (كافة الفئات)</span>
          </button>

          {SURVEY_CATEGORIES.map(cat => {
            const isCurrent = activeTab === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => setActiveTab(cat.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold transition-all shrink-0 flex items-center gap-1.5 ${
                  isCurrent
                    ? 'bg-emerald-800 text-white shadow-2xs'
                    : 'bg-white hover:bg-stone-50 text-stone-700 border border-stone-200'
                }`}
              >
                {getCategoryIcon(cat.id, 'w-3.5 h-3.5')}
                <span>فئة {cat.id}: {cat.titleArabic.replace('فئة ', '')}</span>
              </button>
            );
          })}
        </div>

        {/* Body Container */}
        <div className="p-5 sm:p-6 overflow-y-auto space-y-6 text-xs text-stone-800 flex-1">
          {/* Category 1: البنية الإنشائية والتجهيزات المكانية */}
          {(activeTab === 'all' || activeTab === 1) && (
            <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-emerald-50/70 border-b border-emerald-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-emerald-800 text-white flex items-center justify-center font-bold text-xs">
                    1
                  </div>
                  <div>
                    <h3 className="font-bold text-emerald-950 text-xs sm:text-sm">
                      فئة البنية الإنشائية والتجهيزات المكانية (Infrastructure & Physical Environment)
                    </h3>
                    <p className="text-3xs text-emerald-800">طبيعة المبنى، المساحات، السلامة، والوسائط التسويقية</p>
                  </div>
                </div>
                <span className="text-2xs font-mono font-bold bg-white text-emerald-900 px-2 py-0.5 rounded border border-emerald-200">
                  {a.office_building_type}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-stone-50/70 p-3 rounded-xl border border-stone-200/70 text-2xs">
                  <div>
                    <span className="text-stone-500 block">ملكية المكتب:</span>
                    <strong className="text-stone-900 text-xs">{a.office_ownership || 'ملك للهيئة'}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">مساحة المكتب الإجمالية:</span>
                    <strong className="text-stone-900 text-xs">{a.office_area_sqm || 120} م²</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">مساحة صالة العملاء:</span>
                    <strong className="text-stone-900 text-xs">{a.customer_hall_area_sqm || 50} م²</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">مساحة مكان العاملين:</span>
                    <strong className="text-stone-900 text-xs">{a.staff_area_sqm || 45} م²</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-2xs">
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">رامب / منحدر ذوي الهمم:</span>
                    <span className={`inline-flex items-center gap-1 font-bold ${a.accessibility_ramp === 'يوجد' ? 'text-emerald-700' : 'text-stone-500'}`}>
                      {a.accessibility_ramp === 'يوجد' ? '✓ متوفر ومجهز' : '✗ غير متاح'}
                    </span>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">الحالة الإنشائية للمبنى:</span>
                    <strong className="text-stone-900">{a.building_condition || 'ممتاز'}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">التكييفات والتهوية:</span>
                    <strong className="text-stone-900">{a.air_conditioning_status || 'ممتازة'}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">كاميرات المراقبة:</span>
                    <strong className="text-stone-900">{a.security_cameras || 'متوفر وتعمل'}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">شبكة إطفاء الحريق:</span>
                    <strong className="text-stone-900">{a.fire_fighting_system || 'متوفر وتعمل'}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">خزينة حديدية مجهزة:</span>
                    <strong className="text-stone-900">{a.equipped_safe || 'متوفر ومجهزة'}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">شبكة الكهرباء والمياه:</span>
                    <strong className="text-stone-900">{a.power_water_stability || 'مستقرة تماماً'}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">مولد كهرباء طوارئ:</span>
                    <strong className="text-stone-900">{a.emergency_generator || 'غير متوفر'}</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">وضوح اليفطة الخارجية:</span>
                    <strong className="text-stone-900">{a.signage_clarity || 'واضحة وممتازة'}</strong>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2 text-2xs text-stone-600 border-t border-stone-100">
                  <span className="font-semibold text-stone-800">الوسائط التسويقية الداخلية:</span>
                  <span className="px-2 py-0.5 rounded bg-stone-100 border border-stone-200">
                    لوحات إعلانية وبروشورات: <strong>{a.internal_advertising_signage || a.service_brochures_available || 'يوجد'}</strong>
                  </span>
                  <span className="px-2 py-0.5 rounded bg-stone-100 border border-stone-200">
                    شاشات عرض ترويجية تفاعلية: <strong>{a.interactive_promotional_screens || 'لا يوجد'}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Category 2: الكفاءة التشغيلية والشبكات والتكنولوجيا */}
          {(activeTab === 'all' || activeTab === 2) && (
            <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-sky-50/70 border-b border-sky-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-sky-700 text-white flex items-center justify-center font-bold text-xs">
                    2
                  </div>
                  <div>
                    <h3 className="font-bold text-sky-950 text-xs sm:text-sm">
                      فئة الكفاءة التشغيلية والشبكات والتكنولوجيا (Operational & Tech Infrastructure)
                    </h3>
                    <p className="text-3xs text-sky-800">طاقة الشبابيك، المعدات الآلية، الربط الشبكي، وتحليل الذروة</p>
                  </div>
                </div>
                <span className="text-2xs font-mono font-bold bg-white text-sky-900 px-2 py-0.5 rounded border border-sky-200">
                  {a.network_connection_type || 'ألياف ضوئية Fiber'}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-stone-50/70 p-3 rounded-xl border border-stone-200/70 text-2xs">
                  <div>
                    <span className="text-stone-500 block">الشبابيك العاملة:</span>
                    <strong className="text-stone-900 text-xs font-mono">{a.active_service_windows} من أصل {a.total_service_windows} شباك</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">نظام النداء الآلي Q-System:</span>
                    <strong className="text-stone-900 text-xs">{a.queue_system_status || 'يعمل بنجاح'}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">ماكينة صراف آلي ATM:</span>
                    <strong className="text-stone-900 text-xs">{a.atm_status || 'يوجد داخل المكتب'}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">انقطاع السيستم شهرياً:</span>
                    <strong className="text-stone-900 text-xs font-mono">{a.monthly_system_downtime_hours || 0} ساعة</strong>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-2xs">
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">الحواسب الآلية:</span>
                    <strong className="text-stone-900 font-mono">{a.working_computers} شغالة / {a.nonworking_computers} عاطلة</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">طابعات المستندات:</span>
                    <strong className="text-stone-900 font-mono">{a.printer_count} طابعة</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">قارئات الباركود:</span>
                    <strong className="text-stone-900 font-mono">{a.barcode_scanner_count} قارئ</strong>
                  </div>
                  <div className="p-2.5 rounded-lg border border-stone-200 bg-stone-50/50">
                    <span className="text-stone-500 block mb-0.5">ماكينات الـ POS:</span>
                    <strong className="text-stone-900 font-mono">{a.pos_machine_count} ماكينة</strong>
                  </div>
                </div>

                <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-1.5 text-2xs">
                  <div className="font-bold text-stone-900">ساعات وأيام الذروة والتعثر التشغيلي:</div>
                  <div className="text-stone-700">
                    ساعات الذروة اليومية: من <strong className="font-mono">{a.peak_hours_from || '09:00'}</strong> إلى <strong className="font-mono">{a.peak_hours_to || '13:00'}</strong>
                  </div>
                  <div className="flex flex-wrap gap-2 pt-1">
                    {a.peak_days?.map((pd, i) => (
                      <span key={i} className="px-2 py-0.5 rounded bg-white border border-stone-300 text-3xs font-medium">
                        {pd.day}: {pd.reason}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Category 3: المستهدفات التسويقية والشمول المالي */}
          {(activeTab === 'all' || activeTab === 3) && (
            <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-teal-50/70 border-b border-teal-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-teal-700 text-white flex items-center justify-center font-bold text-xs">
                    3
                  </div>
                  <div>
                    <h3 className="font-bold text-teal-950 text-xs sm:text-sm">
                      فئة المستهدفات التسويقية والشمول المالي (Financial Inclusion & Product Marketing)
                    </h3>
                    <p className="text-3xs text-teal-800">حجم المبيعات، الحسابات الجديدة، إصدار البطاقات، والعمليات الشهرية</p>
                  </div>
                </div>
                <span className="text-2xs font-mono font-bold bg-white text-teal-900 px-2 py-0.5 rounded border border-teal-200">
                  {a.monthly_tx_pensions ? `${a.monthly_tx_pensions} عملية معاشات` : 'معاملات نشطة'}
                </span>
              </div>

              <div className="p-4 space-y-3">
                {/* Top Services */}
                <div>
                  <span className="text-stone-600 font-bold block mb-1.5">الخدمات الأكثر طلباً بالمكتب (ترتيب 1 إلى 3):</span>
                  <div className="flex flex-wrap gap-2">
                    {a.top_services_ranked?.map((s, idx) => (
                      <span key={s} className="px-2.5 py-1 rounded-lg bg-teal-100 text-teal-900 font-bold border border-teal-200 text-2xs">
                        {idx + 1}. {s}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Financial inclusion monthly accounts */}
                <div className="space-y-1.5">
                  <span className="text-stone-600 font-bold block">فتح الحسابات وإصدار البطاقات شهرياً:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-2xs bg-stone-50 p-3 rounded-lg border border-stone-200">
                    <div>توفير عادي جديد: <strong className="font-mono text-stone-900 font-bold">{a.new_regular_savings_accounts_monthly || 0}</strong></div>
                    <div>سوبر توفير جديد: <strong className="font-mono text-stone-900 font-bold">{a.new_super_savings_accounts_monthly || 0}</strong></div>
                    <div>بطاقات ميزة معاشات: <strong className="font-mono text-stone-900 font-bold">{a.new_meza_pension_cards_monthly || 0}</strong></div>
                    <div>بطاقات إيزي باي: <strong className="font-mono text-stone-900 font-bold">{a.new_easypay_cards_monthly || 0}</strong></div>
                    <div>جارٍ فضي جديد: <strong className="font-mono text-stone-900 font-bold">{a.new_current_silver || 0}</strong></div>
                    <div>جارٍ ذهبي جديد: <strong className="font-mono text-stone-900 font-bold">{a.new_current_gold || 0}</strong></div>
                    <div>جارٍ يوم بيوم: <strong className="font-mono text-stone-900 font-bold">{a.new_current_day_by_day || 0}</strong></div>
                    <div>جارٍ بدون عائد: <strong className="font-mono text-stone-900 font-bold">{a.new_current_no_interest || 0}</strong></div>
                  </div>
                </div>

                {/* Pension Operations Highlight Card */}
                <div className="p-3 rounded-xl bg-gradient-to-r from-emerald-50 via-teal-50 to-amber-50/60 border border-emerald-300 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5">
                    <div className="w-8 h-8 rounded-lg bg-emerald-800 text-amber-300 font-bold flex items-center justify-center text-xs shadow-2xs">
                      EG
                    </div>
                    <div>
                      <div className="font-bold text-emerald-950 flex items-center gap-2">
                        <span>عمليات صرف المعاشات الشهرية:</span>
                        <span className="font-mono text-sm font-black text-emerald-900 bg-white px-2 py-0.5 rounded border border-emerald-300">
                          {(a.monthly_tx_pensions || 0).toLocaleString('ar-EG')} عملية / شهر
                        </span>
                      </div>
                      <p className="text-3xs text-stone-600 mt-0.5">
                        التقدير اليومي في أيام الذروة (أول 6 أيام): ~{Math.round((a.monthly_tx_pensions || 0) / 6).toLocaleString('ar-EG')} عملية / يوم — العبء لكل شباك عامل: ~{Math.round((a.monthly_tx_pensions || 0) / Math.max(1, a.active_service_windows || 1)).toLocaleString('ar-EG')} عملية
                      </p>
                    </div>
                  </div>
                  <span className={`text-2xs font-bold px-2.5 py-1 rounded-full ${
                    (a.monthly_tx_pensions || 0) >= 3500
                      ? 'bg-emerald-800 text-amber-300'
                      : (a.monthly_tx_pensions || 0) >= 2000
                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                      : 'bg-stone-100 text-stone-700'
                  }`}>
                    {(a.monthly_tx_pensions || 0) >= 3500 ? 'كثافة عالية جداً' : (a.monthly_tx_pensions || 0) >= 2000 ? 'كثافة متوسطة' : 'كثافة عادية'}
                  </span>
                </div>

                {/* Below Average Performance Alert Card */}
                {isBelowAverage && (
                  <div className="p-3 rounded-xl bg-amber-50/90 border border-amber-300 space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-amber-950">
                        <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
                        <span>أداء عمليات المعاشات يقل عن المتوسط العام للهيئة</span>
                      </div>
                      <span className="font-mono text-2xs font-black px-2 py-0.5 rounded bg-rose-100 text-rose-950 border border-rose-300">
                        {deficitPct}%- عجز ({deficit.toLocaleString('ar-EG')} عملية)
                      </span>
                    </div>

                    <p className="text-2xs text-stone-600 leading-relaxed">
                      متوسط عمليات المكتب الحالي ({pensionTx.toLocaleString('ar-EG')}) يقل عن متوسط الهيئة العام المستهدف (~2,618 عملية شهرياً). يُوصى بتوجيه تنبيه للمكتب لتيسير تدفق أصحاب المعاشات وتكثيف إصدار بطاقات ميزة.
                    </p>

                    <div className="flex items-center justify-between gap-3 pt-1 border-t border-amber-200">
                      {alertSuccess ? (
                        <div className="text-2xs text-emerald-800 font-bold flex items-center gap-1.5 animate-fadeIn">
                          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          <span>{alertSuccess}</span>
                        </div>
                      ) : (
                        <span className="text-3xs text-stone-500">
                          سيتم إرسال التنبيه عبر رسائل SMS إلى هاتف المدير ({response.manager_mobile}) والبوابة الداخلية.
                        </span>
                      )}

                      <button
                        onClick={handleSendAlert}
                        disabled={isSendingAlert}
                        className="px-3 py-1.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-white font-bold text-2xs flex items-center gap-1.5 shadow-xs transition-colors shrink-0 cursor-pointer disabled:opacity-50"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>{isSendingAlert ? 'جارٍ الإرسال...' : 'إرسال تنبيه تشغيلي لمدير المكتب'}</span>
                      </button>
                    </div>
                  </div>
                )}

                {/* Monthly operations */}
                <div className="space-y-1.5">
                  <span className="text-stone-600 font-bold block">متوسط عدد العمليات الشهرية المنفذة لباقي الخدمات:</span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-2xs bg-stone-50/70 p-3 rounded-lg border border-stone-200">
                    <div>توفير عادي وسوبر: <strong className="font-mono">{(a.monthly_tx_regular_savings || 0) + (a.monthly_tx_super_savings || 0)}</strong></div>
                    <div>حوالات فورية: <strong className="font-mono">{a.monthly_tx_instant_remittances || 0}</strong></div>
                    <div>خدمات حكومية: <strong className="font-mono">{a.monthly_tx_gov_services || 0}</strong></div>
                    <div>بريد سريع وطرود: <strong className="font-mono">{(a.monthly_tx_express_mail || 0) + (a.monthly_tx_parcels || 0)}</strong></div>
                  </div>
                </div>

                {/* Cross-selling */}
                <div className="text-2xs p-2.5 rounded-lg bg-teal-50/60 border border-teal-200 flex items-center justify-between">
                  <span className="font-semibold text-teal-950">الخدمة الأكثر قابلية للبيع الإضافي والمتقاطع (Cross-Selling):</span>
                  <span className="font-bold text-teal-900">{a.upsell_opportunity || 'فتح حساب توفير / سوبر توفير'}</span>
                </div>
              </div>
            </div>
          )}

          {/* Category 4: الاستهداف الديموغرافي والبيئة المحيطة */}
          {(activeTab === 'all' || activeTab === 4) && (
            <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-purple-50/70 border-b border-purple-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-purple-700 text-white flex items-center justify-center font-bold text-xs">
                    4
                  </div>
                  <div>
                    <h3 className="font-bold text-purple-950 text-xs sm:text-sm">
                      فئة الاستهداف الديموغرافي والبيئة المحيطة (Customer Profiling & Micro-Location)
                    </h3>
                    <p className="text-3xs text-purple-800">هوية المكتب، تصنيف النطاق الجغرافي، وسلوك المترددين</p>
                  </div>
                </div>
                <span className="text-2xs font-mono font-bold bg-white text-purple-900 px-2 py-0.5 rounded border border-purple-200">
                  {a.daily_customer_volume}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 bg-stone-50/70 p-3 rounded-xl border border-stone-200/70 text-2xs">
                  <div>
                    <span className="text-stone-500 block">العنوان التفصيلي:</span>
                    <strong className="text-stone-900">{a.office_detailed_address || 'مسجل'}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">المسافة لأقرب مكتب بديل:</span>
                    <strong className="text-stone-900 font-mono">{a.nearest_post_office_distance_km ? `${a.nearest_post_office_distance_km} كم` : 'غير محدد'}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">المستوى الاقتصادي للمترددين:</span>
                    <strong className="text-stone-900">{a.customer_economic_level}</strong>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-2xs">
                    <div className="flex flex-wrap items-center gap-3">
                      {a.google_maps_url ? (
                        <a
                          href={a.google_maps_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-purple-700 hover:text-purple-900 font-bold underline inline-flex items-center gap-1"
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>فتح الإحداثيات المسجلة ({officeCoords.lat.toFixed(5)}, {officeCoords.lng.toFixed(5)})</span>
                        </a>
                      ) : (
                        <span className="text-stone-400">لا يوجد رابط إحداثيات مسجل</span>
                      )}

                      <a
                        href={buildGoogleMapsSearchUrl(
                          response.office_name,
                          response.governorate,
                          a.office_detailed_address
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-emerald-800 hover:text-emerald-950 font-bold underline inline-flex items-center gap-1"
                      >
                        <Search className="w-3.5 h-3.5" />
                        <span>البحث باسم المكتب في Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (isEditingLocation) {
                            setIsEditingLocation(false);
                          } else {
                            setLocationDraft(
                              a.google_maps_url || `${officeCoords.lat.toFixed(6)}, ${officeCoords.lng.toFixed(6)}`
                            );
                            setLocationFeedback(null);
                            setIsEditingLocation(true);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg font-bold border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 transition-colors cursor-pointer"
                      >
                        <MapPin className="w-3.5 h-3.5 text-amber-700" />
                        <span>{isEditingLocation ? 'إلغاء التعديل' : 'تعديل / تثبيت الموقع الفعلي'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setShowMapsGrounding(prev => !prev)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-bold border transition-colors cursor-pointer ${
                          showMapsGrounding
                            ? 'bg-sky-800 text-white border-sky-800 shadow-2xs'
                            : 'bg-sky-50 hover:bg-sky-100 text-sky-900 border-sky-200'
                        }`}
                      >
                        <Compass className="w-3.5 h-3.5" />
                        <span>
                          {showMapsGrounding
                            ? 'إخفاء تحليل Google Maps الحي'
                            : 'استكشاف المحيط الجغرافي الحي (Google Maps)'}
                        </span>
                      </button>
                    </div>
                  </div>

                  {isEditingLocation && (
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 space-y-2 text-2xs">
                      <label className="block font-bold text-amber-950">
                        أدخل رابط Google Maps المباشر (أو رابط مشاركة maps.app.goo.gl أو إحداثيات مثل 30.05099, 31.24997):
                      </label>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <input
                          type="text"
                          dir="ltr"
                          value={locationDraft}
                          onChange={e => setLocationDraft(e.target.value)}
                          placeholder="https://maps.google.com/?q=30.05099,31.24997"
                          className="flex-1 px-3 py-1.5 text-xs font-mono bg-white border border-amber-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600/30 focus:border-emerald-700"
                        />
                        <button
                          type="button"
                          disabled={isSavingLocation}
                          onClick={() => handleSaveOfficeLocation(locationDraft)}
                          className="px-4 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded-lg transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                        >
                          {isSavingLocation ? 'جارٍ الحفظ...' : 'حفظ وتحديث الخريطة'}
                        </button>
                      </div>
                    </div>
                  )}

                  {locationFeedback && (
                    <div
                      className={`p-2 rounded-lg border text-2xs font-semibold ${
                        locationFeedback.ok
                          ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                          : 'bg-rose-50 border-rose-200 text-rose-800'
                      }`}
                    >
                      {locationFeedback.message}
                    </div>
                  )}
                </div>

                {showMapsGrounding && (
                  <MapsGroundingPanel
                    key={`${response.response_id}-${response.office_code}`}
                    officeName={response.office_name}
                    officeCode={response.office_code}
                    governorate={response.governorate}
                    address={a.office_detailed_address}
                    latitude={officeCoords.lat}
                    longitude={officeCoords.lng}
                    onClose={() => setShowMapsGrounding(false)}
                    onApplyLocation={url => handleSaveOfficeLocation(url)}
                  />
                )}

                {/* Ranked Customer Segments */}
                <div>
                  <span className="text-stone-600 font-bold block mb-1.5 text-2xs">ترتيب الشرائح الأكثر تعاملاً بالمكتب (من 1 إلى 7):</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-2xs">
                    {a.customer_segment_ranks?.map((seg, idx) => (
                      <div key={idx} className="flex items-center gap-2 p-1.5 rounded bg-stone-50 border border-stone-200">
                        <span className="w-4 h-4 rounded-full bg-purple-700 text-white font-mono text-3xs font-bold flex items-center justify-center">
                          {idx + 1}
                        </span>
                        <span className="text-stone-800 font-medium">{seg}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Category 5: الشراكات وتنمية أعمال الشركات */}
          {(activeTab === 'all' || activeTab === 5) && (
            <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-amber-50/70 border-b border-amber-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-amber-700 text-white flex items-center justify-center font-bold text-xs">
                    5
                  </div>
                  <div>
                    <h3 className="font-bold text-amber-950 text-xs sm:text-sm">
                      فئة الشراكات وتنمية أعمال الشركات (B2B Marketing & Merchant Partnerships)
                    </h3>
                    <p className="text-3xs text-amber-800">تحليل المنافسة، الحصة السوقية، الزيارات الميدانية، والاتفاقيات</p>
                  </div>
                </div>
                <span className="text-2xs font-mono font-bold bg-white text-amber-900 px-2 py-0.5 rounded border border-amber-200">
                  {a.b2b_agreements_count ? `${a.b2b_agreements_count} اتفاقيات مبرمة` : 'تنمية تجارية'}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 bg-stone-50/70 p-3 rounded-xl border border-stone-200/70 text-2xs">
                  <div>
                    <span className="text-stone-500 block">وجود منافسين في المحيط:</span>
                    <strong className="text-stone-900 font-bold">{a.nearby_competitors_exist}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">الميزة التنافسية للبريد:</span>
                    <strong className="text-stone-900">{a.local_competitive_advantage || 'الثقة في العلامة التجارية'}</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">حصة شحن طرود التجار:</span>
                    <strong className="text-stone-900">{a.estimated_market_share || '25%–50%'}</strong>
                  </div>
                </div>

                <div className="p-3 bg-stone-50 rounded-lg border border-stone-200 space-y-1.5 text-2xs">
                  <div className="font-bold text-stone-900">الزيارات الميدانية للتجار والمؤسسات:</div>
                  <div className="text-stone-700">
                    تنفيذ زيارات خلال الـ 6 أشهر الماضية: <strong>{a.field_visits_last_6_months}</strong> {a.field_visits_count ? `(${a.field_visits_count} زيارة)` : ''}
                  </div>
                  {a.no_field_visits_reason && (
                    <div className="text-stone-500">سبب عدم الزيارات: {a.no_field_visits_reason}</div>
                  )}
                </div>

                {a.agreement_examples && a.agreement_examples.some(x => x) && (
                  <div className="space-y-1 text-2xs">
                    <span className="text-stone-600 font-bold">أمثلة للاتفاقيات المبرمة:</span>
                    <ul className="list-disc list-inside text-stone-700 space-y-0.5">
                      {a.agreement_examples.filter(x => x).map((eg, i) => (
                        <li key={i}>{eg}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Category 6: جودة الخدمة ورضا العملاء */}
          {(activeTab === 'all' || activeTab === 6) && (
            <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-rose-50/70 border-b border-rose-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-rose-700 text-white flex items-center justify-center font-bold text-xs">
                    6
                  </div>
                  <div>
                    <h3 className="font-bold text-rose-950 text-xs sm:text-sm">
                      فئة جودة الخدمة ورضا العملاء (Customer Experience & Service Quality)
                    </h3>
                    <p className="text-3xs text-rose-800">معدل الشكاوى، أسباب التعثر، وصناديق المقترحات الميدانية</p>
                  </div>
                </div>
                <span className="text-2xs font-mono font-bold bg-white text-rose-900 px-2 py-0.5 rounded border border-rose-200">
                  {a.monthly_complaints_count || 0} شكوى شهرياً
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 gap-3 bg-stone-50/70 p-3 rounded-xl border border-stone-200/70 text-2xs">
                  <div>
                    <span className="text-stone-500 block">متوسط الشكاوى المسجلة شهرياً:</span>
                    <strong className="text-stone-900 font-mono text-xs">{a.monthly_complaints_count || 0} شكوى</strong>
                  </div>
                  <div>
                    <span className="text-stone-500 block">صندوق المقترحات والشكاوى:</span>
                    <strong className={`text-xs ${a.customer_feedback_measurement === 'يوجد' ? 'text-emerald-700' : 'text-stone-500'}`}>
                      {a.customer_feedback_measurement || 'يوجد'}
                    </strong>
                  </div>
                </div>

                <div>
                  <span className="text-stone-600 font-bold block mb-1 text-2xs">أبرز أسباب شكاوى المواطنين:</span>
                  <div className="flex flex-wrap gap-2">
                    {a.complaint_causes?.map(c => (
                      <span key={c} className="px-2.5 py-1 rounded bg-rose-50 text-rose-900 border border-rose-200 font-medium text-2xs">
                        {c}
                      </span>
                    ))}
                    {a.complaint_cause_other && (
                      <span className="px-2.5 py-1 rounded bg-stone-100 text-stone-700 border border-stone-200 text-2xs">
                        أخرى: {a.complaint_cause_other}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Category 7: التطوير البشري والتمكين التسويقي */}
          {(activeTab === 'all' || activeTab === 7) && (
            <div className="bg-white rounded-xl border border-stone-200 shadow-2xs overflow-hidden">
              <div className="px-4 py-3 bg-indigo-50/70 border-b border-indigo-100 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-indigo-700 text-white flex items-center justify-center font-bold text-xs">
                    7
                  </div>
                  <div>
                    <h3 className="font-bold text-indigo-950 text-xs sm:text-sm">
                      فئة التطوير البشري والتمكين التسويقي (Staff Empowerment & Skills)
                    </h3>
                    <p className="text-3xs text-indigo-800">هيكل العاملين، احتياجات التدريب، ومقترحات مدير المكتب</p>
                  </div>
                </div>
                <span className="text-2xs font-mono font-bold bg-white text-indigo-900 px-2 py-0.5 rounded border border-indigo-200">
                  {a.sales_training_need || 'تدريب معتمد'}
                </span>
              </div>

              <div className="p-4 space-y-3">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 bg-stone-50/70 p-3 rounded-xl border border-stone-200/70 text-2xs">
                  <div>موظفو الشبابيك: <strong className="font-mono text-stone-900">{a.counter_employees || 0}</strong></div>
                  <div>المراجعون: <strong className="font-mono text-stone-900">{a.reviewers || 0}</strong></div>
                  <div>عمال البريد: <strong className="font-mono text-stone-900">{a.postal_workers || 0}</strong></div>
                  <div>عمال التعاقد: <strong className="font-mono text-stone-900">{a.contract_workers || 0}</strong></div>
                  <div>خدمة عملاء بالمكتب: <strong className="text-stone-900">{a.customer_service_employee || 'يوجد'}</strong></div>
                  <div>مدير المكتب: <strong className="text-stone-900">{a.office_manager_name || 'مسجل'}</strong></div>
                  <div>هاتف المحمول: <strong className="font-mono text-stone-900" dir="ltr">{a.manager_mobile}</strong></div>
                  <div>احتياج التدريب البيعي: <strong className="text-stone-900">{a.sales_training_need}</strong></div>
                </div>

                {/* Manager Suggestions */}
                <div className="bg-amber-50/70 border border-amber-200 p-3.5 rounded-xl space-y-1.5 text-2xs">
                  <div className="font-bold text-amber-950 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-600" />
                    <span>أهم 3 مقترحات ومتطلبات عاجلة من مدير المكتب لزيادة المبيعات:</span>
                  </div>
                  {a.urgent_requirement_1 && <p className="text-stone-800">1. {a.urgent_requirement_1}</p>}
                  {a.urgent_requirement_2 && <p className="text-stone-700">2. {a.urgent_requirement_2}</p>}
                  {a.urgent_requirement_3 && <p className="text-stone-700">3. {a.urgent_requirement_3}</p>}
                  {!a.urgent_requirement_1 && !a.urgent_requirement_2 && !a.urgent_requirement_3 && (
                    <p className="text-stone-500 italic">لا توجد مقترحات عاجلة مسجلة.</p>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Sign-off & Audit Log */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-2xs text-stone-500 bg-stone-50 p-3.5 rounded-xl border border-stone-200">
            <div>
              <span>تم الاعتماد بواسطة: </span>
              <strong className="text-stone-900 font-bold">{a.final_manager_name || a.office_manager_name || response.manager_name}</strong>
            </div>
            <div>
              <span>تاريخ ووقت التوثيق الإلكتروني: </span>
              <span className="font-mono font-bold text-stone-800">{new Date(response.submitted_at || response.created_at).toLocaleString('ar-EG')}</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-stone-200 bg-stone-50 flex items-center justify-between shrink-0">
          <span className="text-2xs text-stone-500">
            مستند حصر رسمي معتمد — الهيئة القومية للبريد المصري
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-stone-700 bg-white border border-stone-300 rounded-xl hover:bg-stone-100 shadow-2xs transition-colors"
          >
            إغلاق النافذة
          </button>
        </div>
      </div>
    </div>
  );
};
