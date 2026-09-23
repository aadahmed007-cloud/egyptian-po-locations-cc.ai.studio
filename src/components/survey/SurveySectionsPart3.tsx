import React from 'react';
import { SurveyData } from '../../types/survey';
import {
  COMPLAINT_CAUSES,
  COMPETITIVE_ADVANTAGES,
  MARKET_SHARE_CHOICES,
  UPSELL_OPPORTUNITIES,
} from '../../data/governorates';

interface SectionProps {
  data: SurveyData;
  updateData: (fields: Partial<SurveyData>) => void;
  errors: Record<string, string>;
}

// 8. Complaints & Satisfaction
export const SectionComplaints: React.FC<SectionProps> = ({ data, updateData }) => {
  const toggleCause = (cause: string) => {
    const list = data.complaint_causes.includes(cause)
      ? data.complaint_causes.filter(c => c !== cause)
      : [...data.complaint_causes, cause];
    updateData({ complaint_causes: list });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        القسم الثامن: رضا العملاء ورصد الشكاوى
      </h3>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            10.1 معدل الشكاوى الشهري <span className="text-red-500">*</span>
          </label>
          <input
            type="number"
            min="0"
            value={data.monthly_complaints_count}
            onChange={e => updateData({ monthly_complaints_count: parseInt(e.target.value) || 0 })}
            className="w-full px-3 py-2 text-sm border rounded-md font-mono"
            dir="ltr"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-stone-700 mb-1">
            10.3 تفعيل قياس رضا العميل الميداني داخل المكتب (صندوق المقترحات) <span className="text-red-500">*</span>
          </label>
          <div className="flex gap-4 pt-2">
            {(['يوجد', 'لا يوجد'] as const).map(opt => (
              <label key={opt} className="flex items-center gap-1.5 text-xs cursor-pointer">
                <input
                  type="radio"
                  name="customer_feedback_measurement"
                  value={opt}
                  checked={data.customer_feedback_measurement === opt}
                  onChange={() => updateData({ customer_feedback_measurement: opt })}
                />
                <span>{opt}</span>
              </label>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-2">
        <label className="block text-xs font-semibold text-stone-700 mb-1">
          10.2 أبرز أسباب شكاوى المواطنين (يمكن اختيار أكثر من خيار) <span className="text-red-500">*</span>
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
          {COMPLAINT_CAUSES.map(cause => (
            <label key={cause} className="flex items-center gap-2 p-2 border rounded bg-white text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={data.complaint_causes.includes(cause)}
                onChange={() => toggleCause(cause)}
              />
              <span>{cause}</span>
            </label>
          ))}
        </div>

        {data.complaint_causes.includes('أخرى') && (
          <div className="pt-2">
            <input
              type="text"
              placeholder="اذكر سبب الشكوى الأخرى..."
              value={data.complaint_cause_other}
              onChange={e => updateData({ complaint_cause_other: e.target.value })}
              className="w-full px-3 py-1.5 text-xs border rounded bg-white"
            />
          </div>
        )}
      </div>
    </div>
  );
};

// 9 to 11. Marketing & Training
export const SectionMarketingTraining: React.FC<SectionProps> = ({ data, updateData }) => {
  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        الأقسام 9–11: الفرص التنافسية ووسائل الترويج والتدريب
      </h3>

      {/* 11. Competitive opportunities */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-3">
        <h4 className="text-xs font-bold text-stone-700">القسم التاسع: قياس الفرص التنافسية المباشرة</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">11.1 الميزة التنافسية المحلية</label>
            <select
              value={data.local_competitive_advantage}
              onChange={e => updateData({ local_competitive_advantage: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              {COMPETITIVE_ADVANTAGES.map(a => (
                <option key={a} value={a}>{a}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">11.2 الحصة السوقية لشحن الطرود</label>
            <select
              value={data.estimated_market_share}
              onChange={e => updateData({ estimated_market_share: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              {MARKET_SHARE_CHOICES.map(m => (
                <option key={m} value={m}>{m}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">11.3 أفضل فرصة بيع إضافي (Upselling)</label>
            <select
              value={data.upsell_opportunity}
              onChange={e => updateData({ upsell_opportunity: e.target.value })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              {UPSELL_OPPORTUNITIES.map(u => (
                <option key={u} value={u}>{u}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* 12. Promotion Tools */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-3">
        <h4 className="text-xs font-bold text-stone-700">القسم العاشر: وسائل الترويج والتسويق</h4>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">12.1 بروشورات تعريفية بالخدمات</label>
            <select
              value={data.service_brochures_available}
              onChange={e => updateData({ service_brochures_available: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="يوجد">يوجد</option>
              <option value="لا يوجد">لا يوجد</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">12.2 شاشات عرض تفاعلية ترويجية</label>
            <select
              value={data.interactive_promotional_screens}
              onChange={e => updateData({ interactive_promotional_screens: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="يوجد">يوجد</option>
              <option value="لا يوجد">لا يوجد</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">12.3 وضوح اليافطة واللوحات الخارجية</label>
            <select
              value={data.signage_clarity}
              onChange={e => updateData({ signage_clarity: e.target.value as any })}
              className="w-full px-2 py-1.5 text-xs border rounded bg-white"
            >
              <option value="واضحة وممتازة">واضحة وممتازة</option>
              <option value="متوسطة الوضوح">متوسطة الوضوح</option>
              <option value="غير واضحة / متهالكة وتحتاج تجديد">غير واضحة / متهالكة وتحتاج تجديد</option>
            </select>
          </div>
        </div>
      </div>

      {/* 13. Training */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200">
        <label className="block text-xs font-semibold text-stone-700 mb-1.5">
          القسم الحادي عشر: التدريب التسويقي — هل يحتاج موظفو الخدمة لتدريب على مهارات البيع والتواصل؟
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
          {['نعم، بشكل عاجل', 'متوسط', 'لا، الفريق مؤهل تماماً'].map(opt => (
            <label key={opt} className="flex items-center gap-2 p-2 border rounded bg-white text-xs cursor-pointer">
              <input
                type="radio"
                name="sales_training_need"
                value={opt}
                checked={data.sales_training_need === opt}
                onChange={() => updateData({ sales_training_need: opt as any })}
              />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      </div>
    </div>
  );
};

// 12 to 14. B2B, Proposals & Acknowledgment
export const SectionB2BAndSubmit: React.FC<SectionProps> = ({ data, updateData, errors }) => {
  const updateAgreementExample = (idx: number, val: string) => {
    const list = [...(data.agreement_examples || ['', '', ''])];
    list[idx] = val;
    updateData({ agreement_examples: list as [string, string, string] });
  };

  return (
    <div className="space-y-4">
      <h3 className="text-base font-bold text-emerald-900 border-b border-stone-200 pb-2">
        الأقسام 12–14: الشراكات B2B، المقترحات العاجلة والاعتماد الرسمي
      </h3>

      {/* 14. B2B */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-3">
        <h4 className="text-xs font-bold text-stone-700">القسم الثاني عشر: فرص الشراكات المحلية B2B</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              14.1 زيارات ميدانية للتجار / المصانع خلال 6 أشهر؟
            </label>
            <div className="flex gap-4 pt-1">
              {(['نعم', 'لا'] as const).map(opt => (
                <label key={opt} className="flex items-center gap-1.5 text-xs cursor-pointer">
                  <input
                    type="radio"
                    name="field_visits_last_6_months"
                    value={opt}
                    checked={data.field_visits_last_6_months === opt}
                    onChange={() => updateData({ field_visits_last_6_months: opt })}
                  />
                  <span>{opt}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            {data.field_visits_last_6_months === 'نعم' ? (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">عدد الزيارات المنفذة</label>
                <input
                  type="number"
                  min="1"
                  value={data.field_visits_count || 1}
                  onChange={e => updateData({ field_visits_count: parseInt(e.target.value) || 0 })}
                  className="w-full px-2 py-1.5 text-xs border rounded font-mono"
                  dir="ltr"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">أسباب عدم تنفيذ زيارات</label>
                <input
                  type="text"
                  placeholder="مثال: ضغط العمل التشغيلي الداخلي ونقص مسؤولي التسويق"
                  value={data.no_field_visits_reason}
                  onChange={e => updateData({ no_field_visits_reason: e.target.value })}
                  className="w-full px-2 py-1.5 text-xs border rounded bg-white"
                />
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <label className="block text-xs font-semibold text-stone-700 mb-1">
              14.2 عدد العقود أو الاتفاقيات المبرمة مع تجار وشركات
            </label>
            <input
              type="number"
              min="0"
              value={data.b2b_agreements_count}
              onChange={e => updateData({ b2b_agreements_count: parseInt(e.target.value) || 0 })}
              className="w-48 px-2 py-1.5 text-xs border rounded font-mono mb-2"
              dir="ltr"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {[0, 1, 2].map(idx => (
                <input
                  key={idx}
                  type="text"
                  placeholder={`مثال اتفاقية ${idx + 1}`}
                  value={data.agreement_examples?.[idx] || ''}
                  onChange={e => updateAgreementExample(idx, e.target.value)}
                  className="px-2 py-1.5 text-xs border rounded bg-white"
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 15. Urgent proposals */}
      <div className="bg-stone-50 p-3 rounded-lg border border-stone-200 space-y-2">
        <h4 className="text-xs font-bold text-stone-700">القسم الثالث عشر: أهم 3 متطلبات تسويقية أو تشغيلية عاجلة</h4>
        <div className="space-y-2">
          <div>
            <textarea
              rows={2}
              value={data.urgent_requirement_1}
              onChange={e => updateData({ urgent_requirement_1: e.target.value })}
              placeholder="المتطلب الأول العاجل (مطلوب)"
              className="w-full px-3 py-2 text-xs border rounded bg-white"
            />
            {errors.urgent_requirement_1 && <p className="text-xs text-red-500 mt-0.5">{errors.urgent_requirement_1}</p>}
          </div>
          <textarea
            rows={1}
            value={data.urgent_requirement_2}
            onChange={e => updateData({ urgent_requirement_2: e.target.value })}
            placeholder="المتطلب الثاني (اختياري)"
            className="w-full px-3 py-1.5 text-xs border rounded bg-white"
          />
          <textarea
            rows={1}
            value={data.urgent_requirement_3}
            onChange={e => updateData({ urgent_requirement_3: e.target.value })}
            placeholder="المتطلب الثالث (اختياري)"
            className="w-full px-3 py-1.5 text-xs border rounded bg-white"
          />
        </div>
      </div>

      {/* 16. Final Acknowledgment */}
      <div className="bg-emerald-50 border border-emerald-300 p-4 rounded-lg space-y-3">
        <h4 className="text-sm font-bold text-emerald-950">القسم الرابع عشر: الاعتماد والإقرار الرسمي</h4>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-stone-800 mb-1">
              اسم مدير المكتب المعتمد للاستطلاع <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={data.final_manager_name || data.office_manager_name}
              onChange={e => updateData({ final_manager_name: e.target.value })}
              className="w-full px-3 py-2 text-sm border rounded bg-white"
            />
            {errors.final_manager_name && <p className="text-xs text-red-500 mt-1">{errors.final_manager_name}</p>}
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-800 mb-1">
              تاريخ ووقت اعتماد وإرسال الاستبيان
            </label>
            <input
              type="text"
              readOnly
              value={new Date().toLocaleString('ar-EG')}
              className="w-full px-3 py-2 text-sm border rounded bg-stone-100 text-stone-600 font-mono"
            />
          </div>
        </div>

        <label className="flex items-start gap-2.5 pt-2 cursor-pointer">
          <input
            type="checkbox"
            checked={data.official_acknowledgment}
            onChange={e => updateData({ official_acknowledgment: e.target.checked })}
            className="mt-1 text-emerald-800 rounded w-4 h-4"
          />
          <span className="text-xs text-emerald-950 leading-relaxed font-medium">
            أقر أنا مدير المكتب بصفتي المذكورة أعلاه بأن جميع البيانات والأرقام والتقديرات الواردة في هذا الاستبيان
            صحيحة ومطابقة للواقع الميداني، وتتحمل إدارة المكتب مسؤولية دقتها أمام الهيئة القومية للبريد.
          </span>
        </label>
        {errors.official_acknowledgment && (
          <p className="text-xs text-red-600 font-semibold">{errors.official_acknowledgment}</p>
        )}
      </div>
    </div>
  );
};
