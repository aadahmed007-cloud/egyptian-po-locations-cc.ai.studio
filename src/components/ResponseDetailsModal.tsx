import React from 'react';
import { SurveyResponseRecord } from '../types/survey';
import { X, Printer, MapPin, CheckCircle, Clock } from 'lucide-react';

interface ResponseDetailsModalProps {
  response: SurveyResponseRecord | null;
  onClose: () => void;
}

export const ResponseDetailsModal: React.FC<ResponseDetailsModalProps> = ({ response, onClose }) => {
  if (!response) return null;
  const a = response.answers;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-stone-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-gradient-to-l from-emerald-950 to-emerald-900 text-white">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-emerald-950 flex items-center justify-center font-black text-sm shadow-md shrink-0">
              EG
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white">{response.office_name}</h2>
                <span className="px-2 py-0.5 rounded-full text-2xs font-mono font-extrabold bg-amber-400 text-emerald-950">
                  {response.response_id}
                </span>
              </div>
              <p className="text-xs text-emerald-200 mt-0.5">
                كود المكتب: <span className="font-mono text-white font-bold">{response.office_code}</span> | المحافظة: {response.governorate} | المدير: {response.manager_name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-emerald-800/80 hover:bg-emerald-850 rounded-lg transition-colors border border-emerald-700 shadow-2xs"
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

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs text-stone-800">
          {/* Section 1 & 2 */}
          <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
            <h4 className="font-bold text-emerald-950 text-xs border-b border-stone-200 pb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              البيانات الأساسية والموقع الجغرافي
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-2xs pt-1">
              <div><span className="text-stone-500 font-medium">القطاع البريدي:</span> <strong className="text-stone-800">{a.postal_sector}</strong></div>
              <div><span className="text-stone-500 font-medium">المنطقة البريدية:</span> <strong className="text-stone-800">{a.postal_area}</strong></div>
              <div><span className="text-stone-500 font-medium">درجة المكتب:</span> <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold">{a.office_class}</span></div>
              <div><span className="text-stone-500 font-medium">مبنى المكتب:</span> <strong className="text-stone-800">{a.office_building_type}</strong></div>
              <div><span className="text-stone-500 font-medium">هاتف المدير:</span> <span className="font-mono font-bold text-stone-900">{a.manager_mobile}</span></div>
              <div><span className="text-stone-500 font-medium">المسافة لأقرب مكتب:</span> <strong className="text-stone-800">{a.nearest_post_office_distance_km ? `${a.nearest_post_office_distance_km} كم` : 'لا يمكن التحديد'}</strong></div>
            </div>
            <div className="pt-2 text-2xs border-t border-stone-200">
              <span className="text-stone-500 font-medium">العنوان التفصيلي:</span> <span className="text-stone-800 font-medium">{a.office_detailed_address}</span>
            </div>
            {a.google_maps_url && (
              <div className="pt-1">
                <a href={a.google_maps_url} target="_blank" rel="noreferrer" className="text-emerald-700 hover:text-emerald-900 font-bold underline inline-flex items-center gap-1 text-2xs">
                  <MapPin className="w-3 h-3" /> رابط موقع الخريطة الجغرافي
                </a>
              </div>
            )}
          </div>

          {/* Section 3: Demographics & Top Services */}
          <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
            <h4 className="font-bold text-emerald-950 text-xs border-b border-stone-200 pb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              التحليل الديموغرافي والخدمات الأكثر طلباً
            </h4>
            <div className="grid grid-cols-2 gap-3 text-2xs pt-1">
              <div><span className="text-stone-500 font-medium">متوسط العملاء اليومي:</span> <strong className="text-stone-800">{a.daily_customer_volume}</strong></div>
              <div><span className="text-stone-500 font-medium">المستوى الاقتصادي:</span> <strong className="text-stone-800">{a.customer_economic_level}</strong></div>
            </div>
            <div className="pt-2 text-2xs border-t border-stone-200">
              <span className="text-stone-500 font-medium block mb-1.5">أهم 3 خدمات طلباً:</span>
              <div className="flex flex-wrap gap-2">
                {a.top_services_ranked?.map((s, idx) => (
                  <span key={s} className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold border border-emerald-200">
                    {idx + 1}. {s}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Section 4 & 5: Infrastructure & IT */}
          <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-2">
            <h4 className="font-bold text-emerald-950 text-xs border-b border-stone-200 pb-1.5 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              البنية التحتية والتشغيلية والتكنولوجية
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-2xs pt-1">
              <div><span className="text-stone-500 font-medium">الشبابيك العاملة:</span> <strong className="text-stone-800">{a.active_service_windows} من {a.total_service_windows}</strong></div>
              <div><span className="text-stone-500 font-medium">موظفو الشبابيك:</span> <strong className="text-stone-800">{a.counter_employees}</strong></div>
              <div><span className="text-stone-500 font-medium">نظام النداء الآلي:</span> <strong className="text-stone-800">{a.queue_system_status}</strong></div>
              <div><span className="text-stone-500 font-medium">ماكينة ATM:</span> <strong className="text-stone-800">{a.atm_status}</strong></div>
              <div><span className="text-stone-500 font-medium">خط الربط:</span> <strong className="text-stone-800">{a.network_connection_type}</strong></div>
              <div><span className="text-stone-500 font-medium">ساعات الانقطاع:</span> <strong className="text-stone-800">{a.monthly_system_downtime_hours} ساعة</strong></div>
              <div><span className="text-stone-500 font-medium">حواسب شغالة/عاطلة:</span> <strong className="text-stone-800">{a.working_computers} / {a.nonworking_computers}</strong></div>
              <div><span className="text-stone-500 font-medium">طابعات / POS:</span> <strong className="text-stone-800">{a.printer_count} / {a.pos_machine_count}</strong></div>
            </div>
          </div>

          {/* Urgent requirement & final submit */}
          <div className="bg-amber-50/80 border border-amber-300 p-4 rounded-xl space-y-1.5 text-2xs">
            <div className="font-bold text-amber-950 flex items-center gap-1.5">
              <span>المتطلبات العاجلة لمدير المكتب:</span>
            </div>
            <p className="text-stone-800 font-medium">1. {a.urgent_requirement_1 || '—'}</p>
            {a.urgent_requirement_2 && <p className="text-stone-700">2. {a.urgent_requirement_2}</p>}
            {a.urgent_requirement_3 && <p className="text-stone-700">3. {a.urgent_requirement_3}</p>}
          </div>

          <div className="flex items-center justify-between text-2xs text-stone-500 border-t border-stone-200 pt-3">
            <span>تم الاعتماد بواسطة: <strong className="text-stone-900">{a.final_manager_name || a.office_manager_name}</strong></span>
            <span>تاريخ ووقت الاعتماد: <span className="font-mono font-bold text-stone-700">{new Date(response.submitted_at || response.created_at).toLocaleString('ar-EG')}</span></span>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 border-t border-stone-200 bg-stone-50 flex justify-end items-center">
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-bold text-stone-700 bg-white border border-stone-300 rounded-xl hover:bg-stone-100 shadow-2xs transition-colors"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
