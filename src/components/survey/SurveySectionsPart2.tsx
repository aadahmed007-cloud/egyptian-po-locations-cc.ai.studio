import React from 'react';
import { SurveyData, PeakDayRecord } from '../../types/survey';
import { COMPETITOR_TYPES } from '../../data/governorates';

interface SectionProps {
  data: SurveyData;
  updateData: (fields: Partial<SurveyData>) => void;
  errors: Record<string, string>;
}

// 4. Infrastructure & Operations
export const SectionInfrastructure: React.FC<SectionProps> = ({ data, updateData, errors }) => {
  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        القسم الرابع: البنية التحتية والتشغيلية للمكتب
      </h3>

      {/* Windows & Staff */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-3">
        <h4 className="text-xs font-bold text-stone-700">6.1 - 6.3 الشبابيك والعاملين</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              6.1 إجمالي الشبابيك المجهزة <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="1"
              value={data.total_service_windows}
              onChange={e => updateData({ total_service_windows: parseInt(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm border rounded-md font-mono"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              6.2 الشبابيك العاملة فعلياً <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              max={data.total_service_windows}
              value={data.active_service_windows}
              onChange={e => updateData({ active_service_windows: parseInt(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm border rounded-md font-mono"
              dir="ltr"
            />
            {data.active_service_windows > data.total_service_windows && (
              <p className="text-xs text-red-600 mt-1">يجب ألا تتجاوز الشبابيك العاملة إجمالي المجهزة</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              موظفو شبابيك <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={data.counter_employees}
              onChange={e => updateData({ counter_employees: parseInt(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm border rounded-md font-mono"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              مراجعين <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={data.reviewers}
              onChange={e => updateData({ reviewers: parseInt(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm border rounded-md font-mono"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              عمال بريد <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={data.postal_workers}
              onChange={e => updateData({ postal_workers: parseInt(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm border rounded-md font-mono"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              عمال تعاقد شركة <span className="text-red-500">*</span>
            </label>
            <input
              type="number"
              min="0"
              value={data.contract_workers}
              onChange={e => updateData({ contract_workers: parseInt(e.target.value) || 0 })}
              className="w-full px-3 py-2 text-sm border rounded-md font-mono"
              dir="ltr"
            />
          </div>

          <div className="col-span-2">
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              موظف خدمة عملاء <span className="text-red-500">*</span>
            </label>
            <div className="flex gap-4 pt-1">
              {(['يوجد', 'لا يوجد'] as const).map(opt => (
                <label key={opt} className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="customer_service_employee"
                    value={opt}
                    checked={data.customer_service_employee === opt}
                    onChange={() => updateData({ customer_service_employee: opt })}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 6.4 Auxiliary Services */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-3">
        <h4 className="text-xs font-bold text-stone-700">6.4 الحالة الفنية للخدمات المساعدة</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              نظام النداء الآلي Q-System <span className="text-red-500">*</span>
            </label>
            <select
              value={data.queue_system_status}
              onChange={e => updateData({ queue_system_status: e.target.value as any })}
              className="w-full px-3 py-2 text-xs border rounded-md bg-white"
            >
              <option value="يعمل بنجاح">يعمل بنجاح</option>
              <option value="معطل">معطل</option>
              <option value="غير متاح">غير متاح</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              التكييفات والتهوية <span className="text-red-500">*</span>
            </label>
            <select
              value={data.air_conditioning_status}
              onChange={e => updateData({ air_conditioning_status: e.target.value as any })}
              className="w-full px-3 py-2 text-xs border rounded-md bg-white"
            >
              <option value="ممتازة">ممتازة</option>
              <option value="متوسطة">متوسطة</option>
              <option value="لا يوجد">لا يوجد</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              ATM ماكينة صراف آلي <span className="text-red-500">*</span>
            </label>
            <select
              value={data.atm_status}
              onChange={e => updateData({ atm_status: e.target.value as any })}
              className="w-full px-3 py-2 text-xs border rounded-md bg-white"
            >
              <option value="يوجد داخل المكتب">يوجد داخل المكتب</option>
              <option value="يوجد خارج المكتب">يوجد خارج المكتب</option>
              <option value="لا يوجد">لا يوجد</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              لوحات إعلانية داخل المكتب <span className="text-red-500">*</span>
            </label>
            <select
              value={data.internal_advertising_signage}
              onChange={e => updateData({ internal_advertising_signage: e.target.value as any })}
              className="w-full px-3 py-2 text-xs border rounded-md bg-white"
            >
              <option value="يوجد">يوجد</option>
              <option value="لا يوجد">لا يوجد</option>
            </select>
          </div>
        </div>
      </div>

      {/* 6.5 Safety & Infrastructure */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-3">
        <h4 className="text-xs font-bold text-stone-700">6.5 السلامة والإنشاءات والمساحات</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">ملكية المكتب</label>
            <select
              value={data.office_ownership}
              onChange={e => updateData({ office_ownership: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="ملك للهيئة">ملك للهيئة</option>
              <option value="إيجار">إيجار</option>
              <option value="حق انتفاع">حق انتفاع</option>
              <option value="تبرع">تبرع</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">مساحة المكتب (م²)</label>
            <input
              type="number"
              value={data.office_area_sqm}
              onChange={e => updateData({ office_area_sqm: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">مساحة صالة العملاء (م²)</label>
            <input
              type="number"
              value={data.customer_hall_area_sqm}
              onChange={e => updateData({ customer_hall_area_sqm: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">مساحة العاملين (م²)</label>
            <input
              type="number"
              value={data.staff_area_sqm}
              onChange={e => updateData({ staff_area_sqm: parseFloat(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">رامب لذوي الهمم</label>
            <select
              value={data.accessibility_ramp}
              onChange={e => updateData({ accessibility_ramp: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="يوجد">يوجد</option>
              <option value="لا يوجد">لا يوجد</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">الحالة الإنشائية</label>
            <select
              value={data.building_condition}
              onChange={e => updateData({ building_condition: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="ممتاز">ممتاز</option>
              <option value="يحتاج دهانات">يحتاج دهانات</option>
              <option value="يحتاج ترميم شامل">يحتاج ترميم شامل</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">كاميرات مراقبة</label>
            <select
              value={data.security_cameras}
              onChange={e => updateData({ security_cameras: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="متوفر وتعمل">متوفر وتعمل</option>
              <option value="متوفر ومعطلة">متوفر ومعطلة</option>
              <option value="غير متوفر">غير متوفر</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">شبكة إطفاء الحريق</label>
            <select
              value={data.fire_fighting_system}
              onChange={e => updateData({ fire_fighting_system: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="متوفر وتعمل">متوفر وتعمل</option>
              <option value="متوفر وتتطلب صيانة">متوفر وتتطلب صيانة</option>
              <option value="غير متوفر">غير متوفر</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">خزينة حديدية مجهزة</label>
            <select
              value={data.equipped_safe}
              onChange={e => updateData({ equipped_safe: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="متوفر ومجهزة">متوفر ومجهزة</option>
              <option value="متوفر وغير مجهزة">متوفر وغير مجهزة</option>
              <option value="غير متوفر">غير متوفر</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">استقرار الكهرباء والمياه</label>
            <select
              value={data.power_water_stability}
              onChange={e => updateData({ power_water_stability: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="مستقرة تماماً">مستقرة تماماً</option>
              <option value="انقطاعات متكررة">انقطاعات متكررة</option>
              <option value="غير مستقرة">غير مستقرة</option>
            </select>
          </div>

          <div className="col-span-2">
            <label className="block text-xs font-semibold text-stone-700 mb-1">مولد كهربائي للطوارئ (Generator)</label>
            <select
              value={data.emergency_generator}
              onChange={e => updateData({ emergency_generator: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="متوفر ويعمل">متوفر ويعمل</option>
              <option value="متوفر ومعطل">متوفر ومعطل</option>
              <option value="غير متوفر">غير متوفر</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
};

// 5. Tech Infrastructure
export const SectionTechnology: React.FC<SectionProps> = ({ data, updateData }) => {
  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        القسم الخامس: البنية التحتية التكنولوجية والشبكات
      </h3>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            7.1 نوع خط الربط بالشبكة <span className="text-red-500">*</span>
          </label>
          <div className="space-y-1.5">
            {['ألياف ضوئية Fiber', 'خطوط نحاسية', 'شريحة 4G', '5G'].map(type => (
              <label key={type} className="flex items-center gap-2 p-2 border rounded text-xs cursor-pointer bg-white">
                <input
                  type="radio"
                  name="network_connection_type"
                  value={type}
                  checked={data.network_connection_type === type}
                  onChange={() => updateData({ network_connection_type: type })}
                />
                <span>{type}</span>
              </label>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            7.2 متوسط ساعات انقطاع السيستم شهريًا <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            step="0.5"
            min="0"
            value={data.monthly_system_downtime_hours}
            onChange={e => updateData({ monthly_system_downtime_hours: parseFloat(e.target.value) || 0 })}
            className="w-full px-3 py-2 text-sm border rounded-md font-mono"
            dir="ltr"
          />
          <p className="text-xs text-stone-500 mt-1">بالساعات التقديرية شهرياً</p>
        </div>

        <div className="space-y-2">
          <label className="block text-xs font-semibold text-stone-700">7.3 أجهزة الحاسب الآلي</label>
          <div className="flex gap-2">
            <div className="flex-1">
              <span className="text-2xs text-stone-500">أجهزة شغالة</span>
              <input
                type="number"
                min="0"
                value={data.working_computers}
                onChange={e => updateData({ working_computers: parseInt(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 text-xs border rounded font-mono"
                dir="ltr"
              />
            </div>
            <div className="flex-1">
              <span className="text-2xs text-stone-500">أجهزة عاطلة</span>
              <input
                type="number"
                min="0"
                value={data.nonworking_computers}
                onChange={e => updateData({ nonworking_computers: parseInt(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 text-xs border rounded font-mono"
                dir="ltr"
              />
            </div>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">7.4 عدد الطابعات</label>
          <input
            type="number"
            min="0"
            value={data.printer_count}
            onChange={e => updateData({ printer_count: parseInt(e.target.value) || 0 })}
            className="w-full px-3 py-2 text-sm border rounded font-mono"
            dir="ltr"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">7.5 قارئات الباركود</label>
          <input
            type="number"
            min="0"
            value={data.barcode_scanner_count}
            onChange={e => updateData({ barcode_scanner_count: parseInt(e.target.value) || 0 })}
            className="w-full px-3 py-2 text-sm border rounded font-mono"
            dir="ltr"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">7.6 ماكينات POS للمدفوعات</label>
          <input
            type="number"
            min="0"
            value={data.pos_machine_count}
            onChange={e => updateData({ pos_machine_count: parseInt(e.target.value) || 0 })}
            className="w-full px-3 py-2 text-sm border rounded font-mono"
            dir="ltr"
          />
        </div>
      </div>
    </div>
  );
};

// 6. Financial & Competitiveness
export const SectionFinanceOps: React.FC<SectionProps> = ({ data, updateData }) => {
  const updatePeakDay = (idx: number, field: 'day' | 'reason', val: string) => {
    const list = [...data.peak_days] as [PeakDayRecord, PeakDayRecord, PeakDayRecord];
    list[idx] = { ...list[idx], [field]: val };
    updateData({ peak_days: list });
  };

  const toggleCompetitor = (item: string) => {
    const list = data.nearby_competitors_details.includes(item)
      ? data.nearby_competitors_details.filter(x => x !== item)
      : [...data.nearby_competitors_details, item];
    updateData({ nearby_competitors_details: list });
  };

  const updateWeakService = (idx: number, val: string) => {
    const list = [...(data.weak_services || ['', '', '', '', ''])];
    list[idx] = val;
    updateData({ weak_services: list });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        القسم السادس: التحليل المالي والعمليات والتنافسية
      </h3>

      {/* 8.1 Peak hours */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200">
        <label className="block text-xs font-semibold text-stone-700 mb-2">8.1 ساعات الذروة اليومية</label>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-600">من الساعة:</span>
            <input
              type="time"
              value={data.peak_hours_from}
              onChange={e => updateData({ peak_hours_from: e.target.value })}
              className="px-2 py-1 text-sm border rounded bg-white font-mono"
            />
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-stone-600">إلى الساعة:</span>
            <input
              type="time"
              value={data.peak_hours_to}
              onChange={e => updateData({ peak_hours_to: e.target.value })}
              className="px-2 py-1 text-sm border rounded bg-white font-mono"
            />
          </div>
        </div>
      </div>

      {/* 8.2 Peak days */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-2">
        <label className="block text-xs font-semibold text-stone-700">8.2 أيام الذروة خلال الشهر (3 سجلات: اليوم والسبب)</label>
        {[0, 1, 2].map(idx => (
          <div key={idx} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              type="text"
              placeholder={`يوم الذروة ${idx + 1} (مثال: أول الشهر 1 إلى 5)`}
              value={data.peak_days[idx]?.day || ''}
              onChange={e => updatePeakDay(idx, 'day', e.target.value)}
              className="px-3 py-1.5 text-xs border rounded bg-white"
            />
            <input
              type="text"
              placeholder={`السبب (مثال: صرف معاشات تكافل وكرامة)`}
              value={data.peak_days[idx]?.reason || ''}
              onChange={e => updatePeakDay(idx, 'reason', e.target.value)}
              className="px-3 py-1.5 text-xs border rounded bg-white"
            />
          </div>
        ))}
      </div>

      {/* 8.3 Competitors */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-2">
        <label className="block text-xs font-semibold text-stone-700">
          8.3 هل توجد منافذ منافسة بالقرب من المكتب؟
        </label>
        <div className="flex gap-4">
          {(['نعم', 'لا'] as const).map(opt => (
            <label key={opt} className="flex items-center gap-1.5 text-xs cursor-pointer">
              <input
                type="radio"
                name="nearby_competitors_exist"
                value={opt}
                checked={data.nearby_competitors_exist === opt}
                onChange={() => updateData({ nearby_competitors_exist: opt })}
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>

        {data.nearby_competitors_exist === 'نعم' && (
          <div className="pt-2 border-t border-stone-200">
            <label className="block text-2xs font-semibold text-stone-600 mb-1">
              ما هي المنافذ المنافسة القريبة؟ (يمكن اختيار أكثر من خيار)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {COMPETITOR_TYPES.map(comp => (
                <label key={comp} className="flex items-center gap-1.5 text-xs bg-white p-2 border rounded cursor-pointer">
                  <input
                    type="checkbox"
                    checked={data.nearby_competitors_details.includes(comp)}
                    onChange={() => toggleCompetitor(comp)}
                  />
                  <span>{comp}</span>
                </label>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 8.4 Revenue weakness */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-2">
        <label className="block text-xs font-semibold text-stone-700">8.4 أسباب تعثر الإيراد إن وجد</label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="bg-white p-2 border rounded">
            <span className="text-2xs text-stone-600 block mb-1">ضعف التغطية والشبكة؟</span>
            <div className="flex gap-3">
              {(['نعم', 'لا'] as const).map(opt => (
                <label key={opt} className="flex items-center gap-1 text-xs">
                  <input
                    type="radio"
                    name="weakness_network_coverage"
                    value={opt}
                    checked={data.weakness_network_coverage === opt}
                    onChange={() => updateData({ weakness_network_coverage: opt })}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white p-2 border rounded">
            <span className="text-2xs text-stone-600 block mb-1">عدم توفر سيولة كافية بالخزينة؟</span>
            <div className="flex gap-3">
              {(['نعم', 'لا'] as const).map(opt => (
                <label key={opt} className="flex items-center gap-1 text-xs">
                  <input
                    type="radio"
                    name="weakness_insufficient_cash"
                    value={opt}
                    checked={data.weakness_insufficient_cash === opt}
                    onChange={() => updateData({ weakness_insufficient_cash: opt })}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="bg-white p-2 border rounded">
            <span className="text-2xs text-stone-600 block mb-1">ضعف الإقبال على خدمات معينة؟</span>
            <div className="flex gap-3">
              {(['نعم', 'لا'] as const).map(opt => (
                <label key={opt} className="flex items-center gap-1 text-xs">
                  <input
                    type="radio"
                    name="weakness_low_service_demand"
                    value={opt}
                    checked={data.weakness_low_service_demand === opt}
                    onChange={() => updateData({ weakness_low_service_demand: opt })}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {data.weakness_low_service_demand === 'نعم' && (
          <div className="pt-2 border-t border-stone-200">
            <label className="block text-2xs font-semibold text-stone-600 mb-1">
              اذكر الخدمات الضعيفة (حتى 5 خدمات):
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {[0, 1, 2, 3, 4].map(idx => (
                <input
                  key={idx}
                  type="text"
                  placeholder={`خدمة ${idx + 1}`}
                  value={data.weak_services?.[idx] || ''}
                  onChange={e => updateWeakService(idx, e.target.value)}
                  className="px-2 py-1.5 text-xs border rounded bg-white"
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// 7. Financial Inclusion
export const SectionFinancialInclusion: React.FC<SectionProps> = ({ data, updateData }) => {
  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        القسم السابع: خدمات الشمول المالي
      </h3>

      {/* New Accounts */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-2">
        <h4 className="text-xs font-bold text-stone-700">9.1 - 9.5 حجم الإقبال على فتح حسابات وبطاقات جديدة شهرياً</h4>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <label className="block text-2xs text-stone-600 mb-1">جاري ذهبي جديد</label>
            <input
              type="number"
              min="0"
              value={data.new_current_gold}
              onChange={e => updateData({ new_current_gold: parseInt(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-2xs text-stone-600 mb-1">جاري فضي جديد</label>
            <input
              type="number"
              min="0"
              value={data.new_current_silver}
              onChange={e => updateData({ new_current_silver: parseInt(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-2xs text-stone-600 mb-1">جاري يوم على يوم جديد</label>
            <input
              type="number"
              min="0"
              value={data.new_current_day_by_day}
              onChange={e => updateData({ new_current_day_by_day: parseInt(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-2xs text-stone-600 mb-1">جاري بدون عائد جديد</label>
            <input
              type="number"
              min="0"
              value={data.new_current_no_interest}
              onChange={e => updateData({ new_current_no_interest: parseInt(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-2xs text-stone-600 mb-1">توفير عادي شهرياً</label>
            <input
              type="number"
              min="0"
              value={data.new_regular_savings_accounts_monthly}
              onChange={e => updateData({ new_regular_savings_accounts_monthly: parseInt(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-2xs text-stone-600 mb-1">سوبر توفير شهرياً</label>
            <input
              type="number"
              min="0"
              value={data.new_super_savings_accounts_monthly}
              onChange={e => updateData({ new_super_savings_accounts_monthly: parseInt(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-2xs text-stone-600 mb-1">بطاقات ميزة معاشات</label>
            <input
              type="number"
              min="0"
              value={data.new_meza_pension_cards_monthly}
              onChange={e => updateData({ new_meza_pension_cards_monthly: parseInt(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>
          <div>
            <label className="block text-2xs text-stone-600 mb-1">بطاقات إيزي باي</label>
            <input
              type="number"
              min="0"
              value={data.new_easypay_cards_monthly}
              onChange={e => updateData({ new_easypay_cards_monthly: parseInt(e.target.value) || 0 })}
              className="w-full px-2 py-1.5 text-xs border rounded font-mono"
              dir="ltr"
            />
          </div>
        </div>
      </div>

      {/* 9.6 Monthly Transaction Volumes */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-2">
        <h4 className="text-xs font-bold text-stone-700">9.6 متوسط عدد العمليات الشهرية</h4>
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {[
            { label: 'التوفير العادي', field: 'monthly_tx_regular_savings' },
            { label: 'سوبر توفير', field: 'monthly_tx_super_savings' },
            { label: 'حساب جاري فضي', field: 'monthly_tx_current_silver' },
            { label: 'حساب جاري ذهبي', field: 'monthly_tx_current_gold' },
            { label: 'جاري يوم على يوم', field: 'monthly_tx_current_day_by_day' },
            { label: 'جاري بدون عائد', field: 'monthly_tx_current_no_interest' },
            { label: 'معاشات', field: 'monthly_tx_pensions' },
            { label: 'حوالات فورية', field: 'monthly_tx_instant_remittances' },
            { label: 'خدمات حكومية', field: 'monthly_tx_gov_services' },
            { label: 'البريد السريع', field: 'monthly_tx_express_mail' },
            { label: 'الطرود', field: 'monthly_tx_parcels' },
            { label: 'إيزي بوكس', field: 'monthly_tx_easybox' },
          ].map(item => (
            <div key={item.field}>
              <label className="block text-2xs text-stone-600 mb-1">{item.label}</label>
              <input
                type="number"
                min="0"
                value={(data as any)[item.field]}
                onChange={e => updateData({ [item.field]: parseInt(e.target.value) || 0 })}
                className="w-full px-2 py-1.5 text-xs border rounded font-mono bg-white"
                dir="ltr"
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
