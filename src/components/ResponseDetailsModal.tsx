import React, { useState } from 'react';
import { SurveyResponseRecord } from '../types/survey';
import { X, Printer, MapPin, CheckCircle, Clock, Sparkles } from 'lucide-react';
import { AIOperationalAuditModal } from './AIOperationalAuditModal';

interface ResponseDetailsModalProps {
  response: SurveyResponseRecord | null;
  onClose: () => void;
}

export const ResponseDetailsModal: React.FC<ResponseDetailsModalProps> = ({ response, onClose }) => {
  const [showAiAudit, setShowAiAudit] = useState(false);
  if (!response) return null;
  const a = response.answers;

  return (
    <>
      <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
        <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-emerald-800 text-amber-400 flex items-center justify-center font-bold text-sm shadow-xs shrink-0">
                EG
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-base font-bold text-emerald-950">{response.office_name}</h2>
                  <span className="px-2 py-0.5 rounded-full text-2xs font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                    {response.response_id}
                  </span>
                </div>
                <p className="text-xs text-stone-500 mt-0.5">
                  كود المكتب: <span className="font-mono">{response.office_code}</span> | المحافظة: {response.governorate} | المدير: {response.manager_name}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setShowAiAudit(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-amber-300 hover:bg-amber-400 rounded-lg transition-colors shadow-2xs"
                title="تدقيق تشغيلي ذكي عبر Gemini"
              >
                <Sparkles className="w-3.5 h-3.5 text-emerald-900" />
                <span>تدقيق ذكي (AI)</span>
              </button>

              <button
                onClick={() => window.print()}
                className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded-lg transition-colors border border-stone-200"
                title="طباعة"
              >
                <Printer className="w-4 h-4" />
              </button>
              <button
                onClick={onClose}
                className="p-1.5 text-stone-600 hover:text-stone-900 hover:bg-stone-200 rounded-lg transition-colors border border-stone-200"
                title="إغلاق"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-stone-800">
          {/* Section 1 & 2 */}
          <div className="bg-stone-50 p-3.5 rounded-lg border border-stone-200 space-y-2">
            <h4 className="font-bold text-emerald-950 text-xs border-b border-stone-200 pb-1">
              البيانات الأساسية والموقع الجغرافي
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-2xs">
              <div><span className="text-stone-500">القطاع البريدي:</span> {a.postal_sector}</div>
              <div><span className="text-stone-500">المنطقة البريدية:</span> {a.postal_area}</div>
              <div><span className="text-stone-500">درجة المكتب:</span> {a.office_class}</div>
              <div><span className="text-stone-500">مبنى المكتب:</span> {a.office_building_type}</div>
              <div><span className="text-stone-500">هاتف المدير:</span> <span className="font-mono">{a.manager_mobile}</span></div>
              <div><span className="text-stone-500">المسافة لأقرب مكتب:</span> {a.nearest_post_office_distance_km ? `${a.nearest_post_office_distance_km} كم` : 'لا يمكن التحديد'}</div>
            </div>
            <div className="pt-1 text-2xs">
              <span className="text-stone-500">العنوان التفصيلي:</span> {a.office_detailed_address}
            </div>
            {a.google_maps_url && (
              <div className="pt-1">
                <a href={a.google_maps_url} target="_blank" rel="noreferrer" className="text-emerald-700 underline flex items-center gap-1">
                  <MapPin className="w-3 h-3" /> رابط الخريطة
                </a>
              </div>
            )}
          </div>

          {/* Section 3: Demographics & Top Services */}
          <div className="bg-stone-50 p-3.5 rounded-lg border border-stone-200 space-y-2">
            <h4 className="font-bold text-emerald-950 text-xs border-b border-stone-200 pb-1">
              التحليل الديموغرافي والخدمات الأكثر طلباً
            </h4>
            <div className="grid grid-cols-2 gap-2 text-2xs">
              <div><span className="text-stone-500">متوسط العملاء اليومي:</span> {a.daily_customer_volume}</div>
              <div><span className="text-stone-500">المستوى الاقتصادي:</span> {a.customer_economic_level}</div>
            </div>
            <div className="pt-1 text-2xs">
              <span className="text-stone-500 block mb-1">أهم 3 خدمات طلباً:</span>
              <div className="flex gap-2">
                {a.top_services_ranked?.map((s, idx) => (
                  <span key={s} className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-semibold">
                    {idx + 1}. {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Section 4 & 5: Infrastructure & IT */}
          <div className="bg-stone-50 p-3.5 rounded-lg border border-stone-200 space-y-2">
            <h4 className="font-bold text-emerald-950 text-xs border-b border-stone-200 pb-1">
              البنية التحتية والتشغيلية والتكنولوجية
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-2xs">
              <div><span className="text-stone-500">الشبابيك العاملة:</span> {a.active_service_windows} من {a.total_service_windows}</div>
              <div><span className="text-stone-500">موظفو الشبابيك:</span> {a.counter_employees}</div>
              <div><span className="text-stone-500">نظام النداء الآلي:</span> {a.queue_system_status}</div>
              <div><span className="text-stone-500">ماكينة ATM:</span> {a.atm_status}</div>
              <div><span className="text-stone-500">خط الربط:</span> {a.network_connection_type}</div>
              <div><span className="text-stone-500">ساعات الانقطاع:</span> {a.monthly_system_downtime_hours} ساعة</div>
              <div><span className="text-stone-500">حواسب شغالة/عاطلة:</span> {a.working_computers} / {a.nonworking_computers}</div>
              <div><span className="text-stone-500">طابعات / POS:</span> {a.printer_count} / {a.pos_machine_count}</div>
            </div>
          </div>

          {/* Urgent requirement & final submit */}
          <div className="bg-amber-50/70 border border-amber-200 p-3.5 rounded-lg space-y-1 text-2xs">
            <div className="font-bold text-amber-950">المتطلب العاجل لمدير المكتب:</div>
            <p className="text-stone-800">{a.urgent_requirement_1 || '—'}</p>
            {a.urgent_requirement_2 && <p className="text-stone-600">2. {a.urgent_requirement_2}</p>}
            {a.urgent_requirement_3 && <p className="text-stone-600">3. {a.urgent_requirement_3}</p>}
          </div>

          <div className="flex items-center justify-between text-2xs text-stone-500 border-t border-stone-200 pt-3">
            <span>تم الاعتماد بواسطة: <strong className="text-stone-800">{a.final_manager_name || a.office_manager_name}</strong></span>
            <span>تاريخ ووقت الاعتماد: <span className="font-mono">{new Date(response.submitted_at || response.created_at).toLocaleString('ar-EG')}</span></span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-stone-200 bg-stone-50 flex justify-between items-center">
          <button
            onClick={() => setShowAiAudit(true)}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-emerald-950 bg-amber-300 hover:bg-amber-400 rounded-lg transition-colors shadow-2xs"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-900" />
            <span>تشغيل التدقيق والتحليل الذكي (Gemini)</span>
          </button>

          <button
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-semibold text-stone-700 bg-white border border-stone-300 rounded-lg hover:bg-stone-100"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>

    {showAiAudit && (
      <AIOperationalAuditModal
        response={response}
        onClose={() => setShowAiAudit(false)}
      />
    )}
  </>
);
};
