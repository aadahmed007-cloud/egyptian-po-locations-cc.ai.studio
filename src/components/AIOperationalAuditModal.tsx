import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  X,
  Building2,
  CheckCircle2,
  AlertTriangle,
  MapPin,
  Wifi,
  Users,
  TrendingUp,
  Wrench,
  ShieldCheck,
  RefreshCw,
  Printer,
  ChevronRight,
} from 'lucide-react';
import { SurveyResponseRecord } from '../types/survey';

interface AuditResult {
  overall_readiness_score: number;
  status_summary: string;
  dimensions_analysis: {
    location_geography: string;
    infrastructure_telecom: string;
    manpower_windows: string;
    financial_indicators: string;
    urgent_needs: string;
    citizen_satisfaction: string;
  };
  actionable_recommendations: string[];
  audit_verdict: string;
}

interface AIOperationalAuditModalProps {
  response: SurveyResponseRecord | null;
  onClose: () => void;
}

export const AIOperationalAuditModal: React.FC<AIOperationalAuditModalProps> = ({
  response,
  onClose,
}) => {
  const [audit, setAudit] = useState<AuditResult | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (response) {
      runAudit();
    }
  }, [response]);

  const runAudit = async () => {
    if (!response) return;
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/audit-office', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          response_id: response.response_id,
          office_code: response.office_code,
          data: response.answers,
        }),
      });
      const data = await res.json();
      if (data.success && data.audit) {
        setAudit(data.audit);
      } else {
        setError(data.error || 'تعذر استكمال التدقيق التشغيلي.');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'خطأ غير متوقع في الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  if (!response) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[92vh] flex flex-col overflow-hidden border border-stone-200 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-200 flex items-center justify-between bg-stone-50">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-800 text-amber-400 flex items-center justify-center font-bold shadow-xs shrink-0">
              <Sparkles className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-emerald-950">
                  تقرير التدقيق التشغيلي الميداني الذكي
                </h2>
                <span className="px-2.5 py-0.5 rounded-full text-2xs font-mono font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  Gemini Flash 3.8
                </span>
              </div>
              <p className="text-xs text-stone-500 mt-0.5">
                مكتب: <span className="font-bold text-stone-800">{response.office_name}</span> | كود المكتب: <span className="font-mono font-bold">{response.office_code}</span> | {response.governorate}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {!loading && (
              <button
                onClick={runAudit}
                className="p-1.5 text-stone-600 hover:text-emerald-950 hover:bg-stone-200 rounded-lg transition-colors border border-stone-200"
                title="إعادة التدقيق"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => window.print()}
              className="p-1.5 text-stone-600 hover:text-emerald-950 hover:bg-stone-200 rounded-lg transition-colors border border-stone-200"
              title="طباعة التقرير"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 text-stone-600 hover:text-emerald-950 hover:bg-stone-200 rounded-lg transition-colors border border-stone-200"
              title="إغلاق"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-xs text-stone-800">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="w-8 h-8 text-emerald-700 animate-spin" />
              <p className="text-sm font-bold text-emerald-950">جارٍ معالجة وتدقيق أبعاد المكتب التشغيلية...</p>
              <p className="text-xs text-stone-500 max-w-sm text-center">
                يتم فحص الربط الشبكي، نسب الإشغال للشبابيك، حركة الشمول المالي، ومستوى رضا المواطنين طبقاً للمعايير الرسمية.
              </p>
            </div>
          ) : error ? (
            <div className="p-5 bg-red-50 border border-red-200 rounded-xl text-red-900 space-y-2">
              <div className="flex items-center gap-2 font-bold text-sm">
                <AlertTriangle className="w-5 h-5 text-red-600" />
                <span>تعذر إتمام التدقيق</span>
              </div>
              <p className="text-xs">{error}</p>
              <button
                onClick={runAudit}
                className="mt-2 px-3 py-1.5 bg-red-600 text-white rounded-lg text-xs font-semibold hover:bg-red-700"
              >
                إعادة المحاولة
              </button>
            </div>
          ) : audit ? (
            <>
              {/* Score & Verdict Banner */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-gradient-to-l from-emerald-900 to-emerald-950 text-white p-5 rounded-2xl shadow-sm">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-2xl bg-white/10 backdrop-blur-xs border border-white/20 flex flex-col items-center justify-center shrink-0">
                    <span className="text-2xl font-black font-mono text-amber-400">
                      {audit.overall_readiness_score}
                    </span>
                    <span className="text-3xs text-stone-300">من 100</span>
                  </div>
                  <div>
                    <span className="text-3xs text-emerald-200 uppercase tracking-wider font-semibold block">
                      مؤشر الجاهزية التشغيلية
                    </span>
                    <span className="text-sm font-bold text-white">
                      {audit.overall_readiness_score >= 80
                        ? 'كفاءة تشغيلية مرتفعة'
                        : audit.overall_readiness_score >= 60
                        ? 'جاهزية متوسطة مع متطلبات'
                        : 'يحتاج تدخل عاجل وترقية'}
                    </span>
                  </div>
                </div>

                <div className="md:col-span-2 flex flex-col justify-center border-t md:border-t-0 md:border-r border-white/10 md:pr-4 pt-3 md:pt-0">
                  <div className="flex items-center gap-2 mb-1">
                    <ShieldCheck className="w-4 h-4 text-amber-400" />
                    <span className="font-bold text-amber-300">القرار الرقابي والاعتماد:</span>
                    <span className="px-2 py-0.5 rounded bg-white/20 text-white text-2xs font-bold">
                      {audit.audit_verdict}
                    </span>
                  </div>
                  <p className="text-xs text-stone-200 leading-relaxed">
                    {audit.status_summary}
                  </p>
                </div>
              </div>

              {/* 6 Dimensions Grid */}
              <div>
                <h3 className="text-sm font-bold text-emerald-950 mb-3 flex items-center gap-2">
                  <Building2 className="w-4 h-4 text-emerald-700" />
                  <span>نتائج الفحص والتدقيق عبر الأبعاد التشغيلية الستة</span>
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {/* 1. Location */}
                  <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <MapPin className="w-3.5 h-3.5 text-emerald-700" />
                      <span>1. الموقع والجغرافيا والبدائل</span>
                    </div>
                    <p className="text-stone-600 leading-relaxed text-xs">
                      {audit.dimensions_analysis.location_geography}
                    </p>
                  </div>

                  {/* 2. Infrastructure & Telecom */}
                  <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <Wifi className="w-3.5 h-3.5 text-emerald-700" />
                      <span>2. البنية التحتية والاتصالات والـ ATM</span>
                    </div>
                    <p className="text-stone-600 leading-relaxed text-xs">
                      {audit.dimensions_analysis.infrastructure_telecom}
                    </p>
                  </div>

                  {/* 3. Manpower */}
                  <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <Users className="w-3.5 h-3.5 text-emerald-700" />
                      <span>3. القوى البشرية ونسبة الشبابيك العاملة</span>
                    </div>
                    <p className="text-stone-600 leading-relaxed text-xs">
                      {audit.dimensions_analysis.manpower_windows}
                    </p>
                  </div>

                  {/* 4. Financial Indicators */}
                  <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <TrendingUp className="w-3.5 h-3.5 text-emerald-700" />
                      <span>4. الشمول المالي وحجم المعاملات</span>
                    </div>
                    <p className="text-stone-600 leading-relaxed text-xs">
                      {audit.dimensions_analysis.financial_indicators}
                    </p>
                  </div>

                  {/* 5. Urgent Needs */}
                  <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <Wrench className="w-3.5 h-3.5 text-emerald-700" />
                      <span>5. الاحتياجات العاجلة والصيانة والتدريب</span>
                    </div>
                    <p className="text-stone-600 leading-relaxed text-xs">
                      {audit.dimensions_analysis.urgent_needs}
                    </p>
                  </div>

                  {/* 6. Citizen Satisfaction */}
                  <div className="p-3.5 bg-stone-50 border border-stone-200 rounded-xl space-y-1">
                    <div className="flex items-center gap-2 text-emerald-900 font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      <span>6. الشكاوى وجودة خدمة المواطنين</span>
                    </div>
                    <p className="text-stone-600 leading-relaxed text-xs">
                      {audit.dimensions_analysis.citizen_satisfaction}
                    </p>
                  </div>
                </div>
              </div>

              {/* Actionable Recommendations */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-2.5">
                <h4 className="text-xs font-bold text-emerald-950 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-emerald-700" />
                  <span>التوصيات التنفيذية المقترحة للمكتب:</span>
                </h4>
                <div className="space-y-2">
                  {audit.actionable_recommendations.map((rec, idx) => (
                    <div key={idx} className="flex items-start gap-2 text-emerald-900 font-medium text-xs">
                      <ChevronRight className="w-3.5 h-3.5 text-emerald-700 shrink-0 mt-0.5" />
                      <span>{rec}</span>
                    </div>
                  ))}
                </div>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
