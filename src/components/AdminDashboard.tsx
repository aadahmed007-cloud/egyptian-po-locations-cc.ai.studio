import React, { useState, useEffect } from 'react';
import { DashboardStats, SurveyResponseRecord } from '../types/survey';
import {
  TrendingUp,
  Building2,
  CheckCircle2,
  Clock,
  Wifi,
  CreditCard,
  GraduationCap,
  Download,
  AlertCircle,
  RefreshCw,
  PieChart as PieChartIcon,
  BarChart3,
  Layers,
  Users,
  MapPin,
  Activity,
  ShieldCheck,
  Server,
  Sparkles,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  Legend,
} from 'recharts';
import { OfficesMap } from './OfficesMap';
import { ResponseDetailsModal } from './ResponseDetailsModal';

const CLASS_COLORS: Record<string, string> = {
  'رئيسي': '#064e3b',
  'فئة أولى': '#059669',
  'فئة ثانية': '#0284c7',
  'فئة ثالثة': '#d97706',
  'كشك بريدي': '#8b5cf6',
  'سيارة بريد متنقلة': '#ec4899',
};
const DEFAULT_CLASS_COLOR = '#10b981';

const VOLUME_COLORS: Record<string, string> = {
  'أكثر من 600 عميل (كثافة عالية جدًا)': '#047857',
  'من 300 إلى 600 عميل': '#0284c7',
  'من 100 إلى 300 عميل': '#f59e0b',
  'أقل من 100 عميل': '#8b5cf6',
};
const DEFAULT_VOLUME_COLOR = '#0d9488';

// Custom Tooltip for Office Class Donut
const OfficeClassTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-white/95 backdrop-blur-xs border border-stone-200 rounded-lg p-2.5 shadow-md text-xs font-sans text-right" dir="rtl">
        <div className="font-bold text-stone-900 mb-1 flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
          <span>{item.name}</span>
        </div>
        <div className="text-stone-600 flex justify-between gap-4">
          <span>عدد المكاتب:</span>
          <span className="font-mono font-bold text-stone-900">{item.count} مكتب</span>
        </div>
        <div className="text-stone-500 text-2xs flex justify-between gap-4 mt-0.5">
          <span>النسبة المئوية:</span>
          <span className="font-mono font-semibold text-emerald-800">{item.percentage}%</span>
        </div>
      </div>
    );
  }
  return null;
};

// Custom Tooltip for Customer Volume Bar Chart
const CustomerVolumeTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-white/95 backdrop-blur-xs border border-stone-200 rounded-lg p-2.5 shadow-md text-xs font-sans text-right" dir="rtl">
        <div className="font-bold text-stone-900 mb-1">{item.fullName}</div>
        <div className="text-stone-600 flex justify-between gap-4">
          <span>عدد المكاتب:</span>
          <span className="font-mono font-bold text-stone-900">{item.count} مكتب</span>
        </div>
        <div className="text-stone-500 text-2xs flex justify-between gap-4 mt-0.5">
          <span>النسبة المئوية:</span>
          <span className="font-mono font-semibold text-sky-800">{item.percentage}%</span>
        </div>
      </div>
    );
  }
  return null;
};

// Custom Tooltip for Sector Bar Chart
const SectorTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const item = payload[0].payload;
    return (
      <div className="bg-white/95 backdrop-blur-xs border border-stone-200 rounded-lg p-2.5 shadow-md text-xs font-sans text-right" dir="rtl">
        <div className="font-bold text-stone-900 mb-1">{item.sector}</div>
        <div className="text-stone-600 flex justify-between gap-4">
          <span>عدد المكاتب المسجلة:</span>
          <span className="font-mono font-bold text-stone-900">{item.count} مكتب</span>
        </div>
        <div className="text-stone-500 text-2xs flex justify-between gap-4 mt-0.5">
          <span>حصة القطاع:</span>
          <span className="font-mono font-semibold text-emerald-800">{item.percentage}%</span>
        </div>
      </div>
    );
  }
  return null;
};

interface AdminDashboardProps {
  onExportExcel: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  onExportExcel,
}) => {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [responses, setResponses] = useState<SurveyResponseRecord[]>([]);
  const [selectedResponse, setSelectedResponse] = useState<SurveyResponseRecord | null>(null);
  const [loading, setLoading] = useState(true);

  // AI Executive Summary State
  const [aiSummary, setAiSummary] = useState<{
    executive_headline: string;
    key_insights: string[];
    network_readiness_overview: string;
    financial_growth_opportunities: string;
    strategic_recommendations: string[];
  } | null>(null);
  const [loadingAiSummary, setLoadingAiSummary] = useState(false);
  const [showAiSummaryCard, setShowAiSummaryCard] = useState(false);

  const fetchAiExecutiveSummary = async () => {
    setShowAiSummaryCard(true);
    if (aiSummary) return; // already loaded
    setLoadingAiSummary(true);
    try {
      const res = await fetch('/api/ai/executive-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });
      const data = await res.json();
      if (data.success && data.report) {
        setAiSummary(data.report);
      }
    } catch (err) {
      console.error('Failed to load AI executive summary:', err);
    } finally {
      setLoadingAiSummary(false);
    }
  };

  const fetchStats = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/dashboard/stats').then(res => res.json()),
      fetch('/api/responses').then(res => res.json()),
    ])
      .then(([statsRes, responsesRes]) => {
        if (statsRes.success && statsRes.stats) {
          setStats(statsRes.stats);
        }
        if (responsesRes.success && responsesRes.responses) {
          setResponses(responsesRes.responses);
        }
      })
      .catch(err => console.error('Failed to load dashboard data:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading && !stats) {
    return (
      <div className="max-w-7xl mx-auto py-12 px-4 text-center">
        <div className="w-8 h-8 border-3 border-emerald-800 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
        <p className="text-xs text-stone-500 font-medium">جارٍ تحميل مؤشرات لوحة القيادة...</p>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="max-w-7xl mx-auto py-12 px-4 text-center">
        <AlertCircle className="w-8 h-8 text-amber-600 mx-auto mb-2" />
        <p className="text-sm font-bold text-stone-800">تعذر تحميل بيانات لوحة المؤشرات</p>
        <button
          onClick={fetchStats}
          className="mt-3 px-4 py-1.5 bg-emerald-800 text-white rounded-lg text-xs font-semibold"
        >
          إعادة المحاولة
        </button>
      </div>
    );
  }

  const totalCompleted = stats.completed_responses || 1;

  // Office class chart data
  const officeClassChartData = stats.responses_by_class.map(item => ({
    name: item.office_class,
    count: item.count,
    percentage: Math.round((item.count / totalCompleted) * 100),
    color: CLASS_COLORS[item.office_class] || DEFAULT_CLASS_COLOR,
  }));

  // Customer volume chart data
  const customerVolumeChartData = stats.customer_volume_distribution
    .map(item => {
      let shortLabel = item.volume;
      if (item.volume.includes('أكثر من 600')) shortLabel = '> 600 عميل';
      else if (item.volume.includes('من 300 إلى 600')) shortLabel = '300-600 عميل';
      else if (item.volume.includes('من 100 إلى 300')) shortLabel = '100-300 عميل';
      else if (item.volume.includes('أقل من 100')) shortLabel = '< 100 عميل';

      return {
        fullName: item.volume,
        shortName: shortLabel,
        count: item.count,
        percentage: Math.round((item.count / totalCompleted) * 100),
        color: VOLUME_COLORS[item.volume] || DEFAULT_VOLUME_COLOR,
      };
    })
    .sort((a, b) => {
      const order = ['> 600 عميل', '300-600 عميل', '100-300 عميل', '< 100 عميل'];
      const idxA = order.indexOf(a.shortName);
      const idxB = order.indexOf(b.shortName);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      return b.count - a.count;
    });

  // Sector chart data
  const sectorChartData = stats.responses_by_sector.map(item => ({
    sector: item.sector.replace('قطاع بريد ', ''),
    count: item.count,
    percentage: Math.round((item.count / totalCompleted) * 100),
  }));

  // Distance range chart data
  const distanceChartData = stats.distance_distribution.map(item => ({
    range: item.range,
    count: item.count,
    percentage: Math.round((item.count / totalCompleted) * 100),
  }));

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-6">
      {/* Top Banner & Actions */}
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white border border-stone-200/90 rounded-xl p-4 sm:p-5 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-800 text-amber-400 flex items-center justify-center font-bold shadow-xs shrink-0">
            <Activity className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base sm:text-lg font-bold text-emerald-950">
                لوحة المؤشرات والتحليل الميداني للمكاتب البريدية
              </h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-3xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-600 animate-pulse" />
                تحديث فوري
              </span>
            </div>
            <p className="text-xs text-stone-500 mt-0.5">
              حصر شامل للمكاتب البريدية على مستوى الجمهورية (المستهدف المركزي: 4,700 مكتب)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={fetchAiExecutiveSummary}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-bold text-emerald-950 bg-amber-300 hover:bg-amber-400 rounded-lg transition-colors shadow-2xs"
            title="توليد تقرير تحليلي استراتيجي عبر الذكاء الاصطناعي (Gemini)"
          >
            <Sparkles className="w-3.5 h-3.5 text-emerald-900" />
            <span>التقرير التنفيذي الذكي (AI)</span>
          </button>

          <button
            onClick={fetchStats}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-emerald-950 bg-stone-50 hover:bg-stone-100 rounded-lg transition-colors border border-stone-200"
            title="تحديث البيانات فورياً"
          >
            <RefreshCw className="w-3.5 h-3.5 text-stone-500" />
            <span className="hidden sm:inline">تحديث</span>
          </button>

          <button
            onClick={onExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-xs"
            title="تصدير تقرير المؤشرات بصيغة Excel"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير تقرير Excel</span>
          </button>
        </div>
      </div>

      {/* AI Executive Summary Card (Expandable) */}
      {showAiSummaryCard && (
        <div className="bg-gradient-to-l from-emerald-900 via-emerald-950 to-stone-900 text-white border border-emerald-800/80 rounded-2xl p-5 shadow-lg space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between border-b border-white/10 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-amber-400 text-emerald-950 flex items-center justify-center font-bold">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-sm font-bold text-white">
                    {aiSummary?.executive_headline || 'التقرير التنفيذي والتحليل الاستراتيجي لمنظومة المكاتب'}
                  </h3>
                  <span className="px-2 py-0.5 rounded-full text-3xs font-mono font-bold bg-amber-400 text-emerald-950">
                    Gemini 3.8 Flash
                  </span>
                </div>
                <p className="text-3xs text-emerald-200 mt-0.5">
                  تحليل استراتيجي فوري طبقاً للمحاور التشغيلية الستة وقواعد تدقيق الهيئة القومية للبريد
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => {
                  setAiSummary(null);
                  fetchAiExecutiveSummary();
                }}
                disabled={loadingAiSummary}
                className="p-1.5 text-stone-300 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                title="إعادة التوليد"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingAiSummary ? 'animate-spin' : ''}`} />
              </button>
              <button
                onClick={() => setShowAiSummaryCard(false)}
                className="text-stone-300 hover:text-white p-1 text-xs"
                title="إخفاء التقرير"
              >
                ✕
              </button>
            </div>
          </div>

          {loadingAiSummary ? (
            <div className="py-8 flex items-center justify-center gap-3 text-xs text-stone-300">
              <RefreshCw className="w-5 h-5 text-amber-400 animate-spin" />
              <span>جارٍ معالجة وتوليد التقرير التنفيذي الشامل بالذكاء الاصطناعي...</span>
            </div>
          ) : aiSummary ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              {/* Key Insights */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-2">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>أهم المؤشرات والنتائج:</span>
                </span>
                <ul className="space-y-1.5 text-stone-200 text-3xs leading-relaxed">
                  {aiSummary.key_insights.map((insight, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-amber-400 font-bold">•</span>
                      <span>{insight}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Infrastructure & Growth */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-2">
                <span className="font-bold text-emerald-300 flex items-center gap-1.5">
                  <Server className="w-3.5 h-3.5" />
                  <span>البنية التحتية والشمول المالي:</span>
                </span>
                <p className="text-stone-200 text-3xs leading-relaxed">
                  {aiSummary.network_readiness_overview}
                </p>
                <p className="text-amber-200/90 text-3xs leading-relaxed pt-1 border-t border-white/10">
                  {aiSummary.financial_growth_opportunities}
                </p>
              </div>

              {/* Strategic Recommendations */}
              <div className="bg-white/5 border border-white/10 rounded-xl p-3.5 space-y-2">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>التوصيات الاستراتيجية للقطاعات:</span>
                </span>
                <ul className="space-y-1.5 text-stone-200 text-3xs leading-relaxed">
                  {aiSummary.strategic_recommendations.map((rec, idx) => (
                    <li key={idx} className="flex items-start gap-1.5">
                      <span className="text-emerald-400 font-bold">✓</span>
                      <span>{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ) : null}
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Targeted */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">إجمالي المكاتب المستهدفة</span>
            <Building2 className="w-4 h-4 text-stone-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-stone-900 tabular-nums">
              {stats.total_offices.toLocaleString('ar-EG')}
            </span>
            <span className="text-2xs text-stone-500">مكتب على مستوى الجمهورية</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            المكاتب الرسمية بجميع الدرجات والمحافظات
          </div>
        </div>

        {/* Completed Responses */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">الاستجابات المكتملة</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-emerald-900 tabular-nums">
              {stats.completed_responses.toLocaleString('ar-EG')}
            </span>
            <span className="text-xs font-mono font-semibold text-emerald-700">
              ({stats.completion_rate_percentage}%)
            </span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            استبيانات معتمدة وموثقة برقم قيد رسمي
          </div>
        </div>

        {/* Average Distance */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">متوسط المسافة لأقرب مكتب</span>
            <MapPin className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-sky-900 tabular-nums">
              {stats.avg_distance_km !== null ? stats.avg_distance_km : '—'}
            </span>
            <span className="text-xs text-stone-500">كيلومتر</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            متوسط التغطية والتقارب الجغرافي للمكاتب
          </div>
        </div>

        {/* System Stability */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">متوسط انقطاع السيستم شهرياً</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-amber-900 tabular-nums">
              {stats.operational_indicators.avg_downtime_hours}
            </span>
            <span className="text-xs text-stone-500">ساعة / شهر</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            مؤشر استقرار الشبكة والربط المركزي
          </div>
        </div>
      </div>

      {/* Operational State Live Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold font-mono text-emerald-950 tabular-nums">
              {stats.operational_indicators.pct_fiber_connected}%
            </div>
            <div className="text-2xs text-stone-600">خطوط فايبر (Fiber Optic)</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center shrink-0">
            <CreditCard className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold font-mono text-sky-950 tabular-nums">
              {stats.operational_indicators.pct_has_atm}%
            </div>
            <div className="text-2xs text-stone-600">ماكينات صراف آلي ATM</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold font-mono text-emerald-950 tabular-nums">
              {stats.operational_indicators.pct_working_queue}%
            </div>
            <div className="text-2xs text-stone-600">نظام نداء آلي شغال</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold font-mono text-amber-950 tabular-nums">
              {stats.operational_indicators.pct_sales_training_urgent}%
            </div>
            <div className="text-2xs text-stone-600">طلب تدريب بيعي عاجل</div>
          </div>
        </div>
      </div>

      {/* Interactive Map Section */}
      <OfficesMap
        responses={responses}
        onSelectResponse={resp => setSelectedResponse(resp)}
      />

      {/* Interactive Visual Analytics with Recharts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Distribution by Office Class (Recharts Pie / Donut) */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <PieChartIcon className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">توزيع المكاتب البريدية حسب الدرجة (Office Class)</h3>
                <p className="text-2xs text-stone-500">مخطط دائري تفاعلي يوضح تصنيف المكاتب المعتمدة بالهيئة</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              {stats.completed_responses} مكتب
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
            {/* Pie Chart */}
            <div className="sm:col-span-7 h-64 w-full flex items-center justify-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <RechartsTooltip content={<OfficeClassTooltip />} />
                  <Pie
                    data={officeClassChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="count"
                  >
                    {officeClassChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} stroke="#ffffff" strokeWidth={2} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>
              {/* Center Label */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-lg font-bold font-mono text-stone-900">{stats.completed_responses}</span>
                <span className="text-3xs text-stone-500">إجمالي المكاتب</span>
              </div>
            </div>

            {/* Legend & Breakdown Badges */}
            <div className="sm:col-span-5 space-y-1.5 text-xs">
              {officeClassChartData.map(c => (
                <div
                  key={c.name}
                  className="flex items-center justify-between p-2 rounded-lg bg-stone-50 hover:bg-stone-100/80 transition-colors border border-stone-100"
                >
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: c.color }} />
                    <span className="font-medium text-stone-800 truncate">{c.name}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono font-bold text-stone-900">{c.count}</span>
                    <span className="text-2xs font-mono px-1.5 py-0.5 rounded bg-white text-stone-600 border border-stone-200">
                      {c.percentage}%
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Chart 2: Customer Volume Distribution (Recharts Bar Chart) */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">توزيع حجم وكثافة العملاء (Customer Volume)</h3>
                <p className="text-2xs text-stone-500">مخطط أعمدة تفاعلي يوضح تصنيف المكاتب حسب متوسط توافد العملاء</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
              4 فئات
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerVolumeChartData} margin={{ top: 15, right: 10, left: -15, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="shortName"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  interval={0}
                  angle={-10}
                  textAnchor="end"
                />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <RechartsTooltip content={<CustomerVolumeTooltip />} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]} barSize={40}>
                  {customerVolumeChartData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Summary Badges */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-1 border-t border-stone-100">
            {customerVolumeChartData.map(v => (
              <div key={v.shortName} className="p-2 rounded bg-stone-50 border border-stone-100 text-center">
                <div className="text-3xs text-stone-500 truncate" title={v.fullName}>{v.shortName}</div>
                <div className="text-xs font-mono font-bold text-stone-900 mt-0.5">{v.count} مكتب</div>
                <div className="text-2xs font-mono font-medium text-emerald-800">{v.percentage}%</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Recharts Sector & Distance Breakdown Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 3: Responses by Sector (Recharts Bar Chart) */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">الاستجابات حسب القطاعات البريدية السبعة</h3>
                <p className="text-2xs text-stone-500">حصر المكاتب المعتمدة في كل قطاع إداري</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              7 قطاعات
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={sectorChartData}
                layout="vertical"
                margin={{ top: 10, right: 20, left: 40, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" horizontal={false} />
                <XAxis type="number" tick={{ fill: '#64748b', fontSize: 10 }} />
                <YAxis
                  type="category"
                  dataKey="sector"
                  tick={{ fill: '#334155', fontSize: 10 }}
                  width={90}
                />
                <RechartsTooltip content={<SectorTooltip />} />
                <Bar dataKey="count" fill="#047857" radius={[0, 4, 4, 0]} barSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 4: Distance Range Distribution */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center">
                <MapPin className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">توزيع المسافات لأقرب مكتب بريدي</h3>
                <p className="text-2xs text-stone-500">نطاق التقارب الجغرافي للمكاتب المجاورة</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
              4 نطاقات
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={distanceChartData} margin={{ top: 15, right: 10, left: -15, bottom: 25 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                <XAxis
                  dataKey="range"
                  tick={{ fill: '#475569', fontSize: 11 }}
                  interval={0}
                />
                <YAxis tick={{ fill: '#64748b', fontSize: 10 }} />
                <RechartsTooltip />
                <Bar dataKey="count" fill="#0284c7" radius={[6, 6, 0, 0]} barSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Top Demanded Services & Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Demanded Services */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-stone-900">أكثر الخدمات طلباً في المكاتب</h3>
          <div className="space-y-2 pt-2">
            {stats.top_demanded_services.slice(0, 6).map((srv, idx) => (
              <div key={srv.service} className="flex items-center justify-between p-2 rounded bg-stone-50 border border-stone-100 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-800 text-white flex items-center justify-center font-bold text-2xs">
                    {idx + 1}
                  </span>
                  <span className="font-medium text-stone-800">{srv.service}</span>
                </div>
                <span className="font-mono tabular-nums font-bold text-emerald-900">
                  {srv.count} مكتب
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Top Complaints */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-stone-900">أبرز أسباب شكاوى المواطنين المسجلة</h3>
          <div className="space-y-2 pt-2">
            {stats.top_complaints.map(comp => (
              <div key={comp.cause} className="flex items-center justify-between p-2 rounded bg-amber-50/50 border border-amber-200/60 text-xs">
                <span className="font-medium text-stone-800">{comp.cause}</span>
                <span className="font-mono tabular-nums font-bold text-amber-900">
                  {comp.count} شكوى
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Response Details Modal from Map */}
      {selectedResponse && (
        <ResponseDetailsModal
          response={selectedResponse}
          onClose={() => setSelectedResponse(null)}
        />
      )}
    </div>
  );
};
