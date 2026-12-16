import React, { useState, useEffect, useMemo } from 'react';
import { DashboardStats, SurveyResponseRecord, OperationalAlertRecord } from '../types/survey';
import { useAdminAuth } from '../context/AdminAuthContext';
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
  Coins,
  Bell,
  Send,
  AlertTriangle,
  Check,
  X,
  Eye,
  Phone,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Filter,
  Sparkles,
  Search,
  SlidersHorizontal,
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
import { QuarterlyPredictiveModel } from './QuarterlyPredictiveModel';
import { ResponseDetailsModal } from './ResponseDetailsModal';
import { EgyptPostLogo } from './EgyptPostLogo';
import { EGYPTIAN_GOVERNORATES } from '../data/governorates';

const CLASS_COLORS: Record<string, string> = {
  'رئيسي': '#064e3b',
  'فئة أولى': '#059669',
  'فئة ثانية': '#0284c7',
  'فئة ثالثة': '#d97706',
  'كشك بريدي': '#8b5cf6',
  'سيارة بريد متنقلة': '#ec4899',
  'مكاتب بالنوادي': '#0d9488',
  'مكاتب بالجامعات': '#6366f1',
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
  const { authFetch, token } = useAdminAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [responses, setResponses] = useState<SurveyResponseRecord[]>([]);
  const [selectedResponse, setSelectedResponse] = useState<SurveyResponseRecord | null>(null);
  const [loading, setLoading] = useState(true);

  // Operational Alerts Engine States
  const [alertsHistory, setAlertsHistory] = useState<OperationalAlertRecord[]>([]);
  const [isBulkAlertModalOpen, setIsBulkAlertModalOpen] = useState(false);
  const [isBelowAverageDrawerOpen, setIsBelowAverageDrawerOpen] = useState(false);
  const [isDispatchingBulk, setIsDispatchingBulk] = useState(false);
  const [bulkDispatchProgress, setBulkDispatchProgress] = useState(0);
  const [customBulkMessage, setCustomBulkMessage] = useState('');
  const [dispatchSuccessToast, setDispatchSuccessToast] = useState<string | null>(null);
  const [highlightBelowAverageInMap, setHighlightBelowAverageInMap] = useState(false);

  // Drawer filters
  const [drawerSearch, setDrawerSearch] = useState('');
  const [drawerGov, setDrawerGov] = useState('');

  const fetchStats = () => {
    setLoading(true);
    Promise.all([
      fetch('/api/dashboard/stats').then(res => res.json()),
      authFetch('/api/responses').then(res => res.json()).catch(() => ({ success: false, responses: [] })),
      authFetch('/api/alerts/history').then(res => res.json()).catch(() => ({ history: [] })),
    ])
      .then(([statsRes, responsesRes, alertsRes]) => {
        if (statsRes.success && statsRes.stats) {
          setStats(statsRes.stats);
        }
        if (responsesRes.success && responsesRes.responses) {
          setResponses(responsesRes.responses);
        }
        if (alertsRes && alertsRes.history) {
          setAlertsHistory(alertsRes.history);
        }
      })
      .catch(err => console.error('Failed to load dashboard data:', err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchStats();
  }, [token]);

  // Compute Pension Below Average threshold and list
  const avgPensionThreshold = stats?.pension_stats?.avg_monthly_pensions_per_office || 2618;

  const belowAverageOffices = useMemo(() => {
    return responses
      .filter(r => r.status === 'completed' && (Number(r.answers?.monthly_tx_pensions) || 0) < avgPensionThreshold)
      .map(r => {
        const p = Number(r.answers?.monthly_tx_pensions) || 0;
        const deficit = avgPensionThreshold - p;
        const deficitPct = Math.round((deficit / avgPensionThreshold) * 100);
        return {
          record: r,
          pensionTx: p,
          deficit,
          deficitPct,
        };
      })
      .sort((a, b) => b.deficit - a.deficit);
  }, [responses, avgPensionThreshold]);

  const totalPensionDeficit = useMemo(() => {
    return belowAverageOffices.reduce((sum, o) => sum + o.deficit, 0);
  }, [belowAverageOffices]);

  const belowAveragePct = responses.length > 0
    ? Math.round((belowAverageOffices.length / responses.length) * 100)
    : 0;

  // Drawer filtered offices
  const filteredDrawerOffices = useMemo(() => {
    return belowAverageOffices.filter(item => {
      const r = item.record;
      if (drawerGov && r.governorate !== drawerGov) return false;
      if (drawerSearch) {
        const q = drawerSearch.trim().toLowerCase();
        const matchesName = r.office_name.toLowerCase().includes(q);
        const matchesCode = r.office_code.toLowerCase().includes(q);
        const matchesManager = r.manager_name.toLowerCase().includes(q);
        if (!matchesName && !matchesCode && !matchesManager) return false;
      }
      return true;
    });
  }, [belowAverageOffices, drawerSearch, drawerGov]);

  // Handle Bulk Alert Dispatch
  const handleBulkAlertDispatch = async () => {
    setIsDispatchingBulk(true);
    setBulkDispatchProgress(15);

    const interval = setInterval(() => {
      setBulkDispatchProgress(prev => Math.min(prev + 20, 90));
    }, 250);

    try {
      const res = await authFetch('/api/alerts/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          custom_message: customBulkMessage.trim() || undefined,
          dispatched_by: 'الإدارة المركزية للعمليات والشمول المالي',
          channels: ['sms', 'internal_system'],
          threshold: avgPensionThreshold,
        }),
      });

      clearInterval(interval);
      setBulkDispatchProgress(100);

      const data = await res.json();
      if (data.success && data.alert) {
        setAlertsHistory(prev => [data.alert, ...prev]);
        setDispatchSuccessToast(
          `تم بنجاح إرسال التنبيهات التشغيلية التلقائية إلى ${data.alert.total_offices_affected} مكتب بريدي عبر الرسائل النصية وبوابة النظام.`
        );
        setTimeout(() => setDispatchSuccessToast(null), 6000);
      }
    } catch (err) {
      console.error('Failed to dispatch bulk alerts:', err);
    } finally {
      clearInterval(interval);
      setTimeout(() => {
        setIsDispatchingBulk(false);
        setIsBulkAlertModalOpen(false);
        setBulkDispatchProgress(0);
      }, 500);
    }
  };

  // Handle Single Alert Dispatch from Drawer
  const handleSingleAlertDispatch = async (record: SurveyResponseRecord) => {
    try {
      const p = Number(record.answers?.monthly_tx_pensions) || 0;
      const res = await authFetch('/api/alerts/dispatch', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          target_office_codes: [record.office_code],
          custom_message: `تنبيه تشغيلي عاجل لمدير مكتب ${record.office_name}: متوسط عمليات المعاشات الشهرية بمكتبكم (${p.toLocaleString('ar-EG')} عملية) يقل عن معدل الهيئة المستهدف (~${avgPensionThreshold.toLocaleString('ar-EG')} عملية). يُرجى تفعيل خطة تيسير المعاملات واستقطاب بطاقات ميزة وتكثيف جهود الصرف.`,
          dispatched_by: 'لوحة التحكم الإدارية',
          channels: ['sms', 'internal_system'],
          threshold: avgPensionThreshold,
        }),
      });
      const data = await res.json();
      if (data.success && data.alert) {
        setAlertsHistory(prev => [data.alert, ...prev]);
        setDispatchSuccessToast(
          `تم إرسال التنبيه التشغيلي بنجاح إلى مدير مكتب ${record.office_name} (${record.manager_name} - ${record.manager_mobile})`
        );
        setTimeout(() => setDispatchSuccessToast(null), 5000);
      }
    } catch (err) {
      console.error('Failed to dispatch single alert:', err);
    }
  };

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
          className="mt-3 px-4 py-1.5 bg-emerald-800 text-white rounded-lg text-xs font-semibold cursor-pointer"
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
        name: shortLabel,
        count: item.count,
        percentage: Math.round((item.count / totalCompleted) * 100),
        color: VOLUME_COLORS[item.volume] || DEFAULT_VOLUME_COLOR,
      };
    })
    .sort((a, b) => b.count - a.count);

  // Sector distribution chart data
  const sectorChartData = stats.responses_by_sector
    .map(item => ({
      sector: item.sector.replace('قطاع ', ''),
      count: item.count,
      percentage: Math.round((item.count / totalCompleted) * 100),
    }))
    .sort((a, b) => b.count - a.count);

  return (
    <div className="max-w-7xl mx-auto space-y-6 animate-fadeIn pb-12">
      {/* Toast Notification */}
      {dispatchSuccessToast && (
        <div className="bg-emerald-900 text-white p-3.5 px-5 rounded-xl shadow-lg flex items-center justify-between text-xs font-medium border border-emerald-700 animate-fadeIn">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="w-5 h-5 text-emerald-300 shrink-0" />
            <span>{dispatchSuccessToast}</span>
          </div>
          <button
            onClick={() => setDispatchSuccessToast(null)}
            className="text-stone-300 hover:text-white p-1 rounded hover:bg-emerald-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Header and Quick Stats */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-stone-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-900 text-amber-400 flex items-center justify-center shrink-0 shadow-xs border border-emerald-700">
            <TrendingUp className="w-5 h-5 text-amber-400" />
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

        <div className="flex items-center gap-2 flex-wrap">
          <a
            href="#predictive-model-section"
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-emerald-950 bg-amber-100 hover:bg-amber-200 border border-amber-300/80 rounded-lg transition-colors cursor-pointer shadow-3xs"
            title="الانتقال إلى النموذج التنبؤي لنمو المكاتب البريدية للربع القادم"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-700 animate-pulse" />
            <span>توقعات نمو الربع القادم</span>
          </a>

          <button
            onClick={fetchStats}
            className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:text-emerald-950 bg-stone-50 hover:bg-stone-100 rounded-lg transition-colors border border-stone-200 cursor-pointer shadow-3xs"
            title="تحديث البيانات فورياً"
          >
            <RefreshCw className="w-3.5 h-3.5 text-stone-500" />
            <span className="hidden sm:inline">تحديث</span>
          </button>

          <button
            onClick={onExportExcel}
            className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-emerald-800 hover:bg-emerald-900 rounded-lg transition-colors shadow-xs cursor-pointer"
            title="تصدير تقرير المؤشرات بصيغة Excel"
          >
            <Download className="w-3.5 h-3.5" />
            <span>تصدير تقرير Excel</span>
          </button>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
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
            <span className="text-2xs text-stone-500">مكتب</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            المكاتب الرسمية بجميع الدرجات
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
            استبيانات معتمدة وموثقة برقم قيد
          </div>
        </div>

        {/* Pension Operations KPI */}
        <div className="bg-gradient-to-br from-emerald-50/70 via-white to-amber-50/50 border-2 border-emerald-600/40 rounded-xl p-4 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-emerald-950">عمليات المعاشات شهرياً</span>
              <div className="w-6 h-6 rounded-md bg-emerald-800 text-amber-300 flex items-center justify-center shadow-3xs" title="إجمالي عمليات صرف المعاشات الشهرية">
                <Coins className="w-3.5 h-3.5" />
              </div>
            </div>
            <div className="mt-2 flex items-baseline gap-1.5 flex-wrap">
              <span className="text-2xl font-bold font-mono text-emerald-950 tabular-nums">
                {(stats.pension_stats?.total_monthly_pensions || 0).toLocaleString('ar-EG')}
              </span>
              <span className="text-2xs font-semibold text-emerald-800">عملية صرف</span>
            </div>
          </div>

          <div className="mt-2.5 pt-2 border-t border-emerald-200/60 space-y-1 text-2xs">
            <div className="flex items-center justify-between">
              <span className="text-stone-600 text-3xs font-medium">معدل المكتب الواحد:</span>
              <span className="font-mono font-bold text-emerald-950 text-3xs bg-emerald-100/90 px-1.5 py-0.5 rounded border border-emerald-300/60">
                ~{(stats.pension_stats?.avg_monthly_pensions_per_office || 0).toLocaleString('ar-EG')} عملية / شهر
              </span>
            </div>
            <div className="flex items-center justify-between text-3xs text-stone-500">
              <span>إجمالي المكاتب المستطلعة:</span>
              <span className="font-mono font-bold text-stone-700 bg-stone-100 px-1.5 py-0.5 rounded">
                {stats.completed_responses.toLocaleString('ar-EG')} مكتب
              </span>
            </div>
          </div>
        </div>

        {/* Average Distance */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">متوسط المسافة للبديل</span>
            <MapPin className="w-4 h-4 text-sky-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-sky-900 tabular-nums">
              {stats.avg_distance_km !== null ? stats.avg_distance_km : '—'}
            </span>
            <span className="text-xs text-stone-500">كيلومتر</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            التقارب الجغرافي للمكاتب
          </div>
        </div>

        {/* System Stability */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-stone-500">انقطاع السيستم شهرياً</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-mono text-amber-900 tabular-nums">
              {stats.operational_indicators.avg_downtime_hours}
            </span>
            <span className="text-xs text-stone-500">ساعة / شهر</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            مؤشر استقرار الشبكة والربط
          </div>
        </div>
      </div>

      {/* Operational Indicators Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-stone-50 p-3 rounded-xl border border-stone-200">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <Wifi className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold font-mono text-emerald-950 tabular-nums">
              {stats.operational_indicators.pct_fiber_connected}%
            </div>
            <div className="text-2xs text-stone-600">ربط ألياف ضوئية (فايبر)</div>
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
            <div className="text-2xs text-stone-600">مزودة بماكينات صراف ATM</div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <div className="text-base font-bold font-mono text-teal-950 tabular-nums">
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

      {/* ======================================================== */}
      {/* NEW FEATURE: Automated Operational Alerts Hub for Pensions */}
      {/* ======================================================== */}
      <div className="bg-gradient-to-br from-amber-50/90 via-white to-stone-50 border-2 border-amber-500/40 rounded-2xl p-5 shadow-sm space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-amber-200/80 pb-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-xl bg-amber-700 text-white flex items-center justify-center shrink-0 shadow-xs border border-amber-600">
              <Bell className="w-6 h-6 text-amber-200 animate-bounce" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base font-bold text-stone-900">
                  منظومة التنبيهات التشغيلية الذكية لعمليات المعاشات
                </h2>
                <span className="px-2 py-0.5 rounded-full text-3xs font-extrabold bg-amber-200 text-amber-950 border border-amber-400">
                  إرسال تلقائي وتلوين مكاني
                </span>
              </div>
              <p className="text-xs text-stone-600 mt-1 leading-relaxed">
                رصد فوري وتلوين للمكاتب التي يقل أداؤها الشهري عن متوسط الهيئة العام (~{avgPensionThreshold.toLocaleString('ar-EG')} عملية)، مع إمكانية إرسال تنبيهات توجيهية وإدارية تلقائية لمديري المكاتب لتنشيط الصرف.
              </p>
            </div>
          </div>

          {/* Hub Summary Counters */}
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="bg-white border border-amber-200 px-3 py-2 rounded-xl text-center shadow-3xs">
              <span className="text-3xs text-stone-500 block">المكاتب الأقل من المتوسط:</span>
              <span className="font-mono text-base font-black text-rose-700 tabular-nums">
                {belowAverageOffices.length.toLocaleString('ar-EG')}
              </span>
              <span className="text-3xs font-semibold text-rose-600 mr-1">({belowAveragePct}%)</span>
            </div>

            <div className="bg-white border border-emerald-200 px-3 py-2 rounded-xl text-center shadow-3xs">
              <span className="text-3xs text-stone-500 block">المكاتب المستوفية والمتميزة:</span>
              <span className="font-mono text-base font-black text-emerald-800 tabular-nums">
                {(responses.length - belowAverageOffices.length).toLocaleString('ar-EG')}
              </span>
              <span className="text-3xs font-semibold text-emerald-700 mr-1">({100 - belowAveragePct}%)</span>
            </div>

            <div className="bg-white border border-stone-200 px-3 py-2 rounded-xl text-center shadow-3xs">
              <span className="text-3xs text-stone-500 block">التنبيهات الموثقة تاريخياً:</span>
              <span className="font-mono text-base font-black text-stone-800 tabular-nums">
                {alertsHistory.length.toLocaleString('ar-EG')}
              </span>
              <span className="text-3xs text-stone-500 mr-1">إرسال</span>
            </div>
          </div>
        </div>

        {/* Action Controls & Dispatch Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {/* 1. Bulk Automated Alert Dispatch Button */}
            <button
              onClick={() => {
                setCustomBulkMessage(
                  `تنبيه تشغيلي عاجل: متوسط عمليات صرف المعاشات بمكتبكم يقل عن المعدل العام المستهدف للهيئة (~${avgPensionThreshold.toLocaleString('ar-EG')} عملية). يُرجى من السيد مدير المكتب تفعيل خطة تيسير المعاملات واستقطاب بطاقات ميزة وتكثيف جهود الصرف.`
                );
                setIsBulkAlertModalOpen(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-amber-700 to-rose-700 hover:from-amber-800 hover:to-rose-800 text-white rounded-xl text-xs font-bold shadow-xs transition-all cursor-pointer"
            >
              <Send className="w-4 h-4 text-amber-200" />
              <span>⚡ إرسال تنبيه آلي مجمع لكافة المكاتب الأقل من المتوسط ({belowAverageOffices.length} مكتب)</span>
            </button>

            {/* 2. Review Table Drawer Button */}
            <button
              onClick={() => setIsBelowAverageDrawerOpen(true)}
              className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-stone-50 text-stone-800 border border-stone-300 rounded-xl text-xs font-bold shadow-3xs transition-all cursor-pointer"
            >
              <Eye className="w-4 h-4 text-emerald-800" />
              <span>📋 مراجعة المكاتب الأقل من المتوسط ({belowAverageOffices.length}) والتنبيه الفردي</span>
            </button>

            {/* 3. Highlight on Map Button */}
            <button
              onClick={() => {
                setHighlightBelowAverageInMap(true);
                const el = document.getElementById('offices-map-section');
                if (el) el.scrollIntoView({ behavior: 'smooth' });
              }}
              className="flex items-center gap-1.5 px-3 py-2 bg-amber-100 hover:bg-amber-200 text-amber-950 border border-amber-300 rounded-xl text-xs font-bold transition-all cursor-pointer"
            >
              <MapPin className="w-4 h-4 text-amber-700" />
              <span>🗺️ تلوين وتحديد المكاتب الأقل من المتوسط في الخريطة</span>
            </button>
          </div>

          <div className="text-2xs text-stone-500 font-mono">
            إجمالي العجز الشهري في المعاملات: <strong className="text-rose-800 font-bold">{totalPensionDeficit.toLocaleString('ar-EG')}</strong> عملية/شهر
          </div>
        </div>

        {/* Recent Dispatches Preview */}
        {alertsHistory.length > 0 && (
          <div className="pt-2 border-t border-amber-200/60">
            <div className="flex items-center justify-between text-2xs mb-1.5 text-stone-600 font-bold">
              <span>سجل آخر التنبيهات التشغيلية الصادرة من المنظومة:</span>
              <span className="font-mono text-3xs text-stone-400">توثيق رسمي</span>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-2xs">
              {alertsHistory.slice(0, 2).map(alert => (
                <div key={alert.id} className="bg-white/90 border border-stone-200 p-2.5 rounded-lg flex items-center justify-between gap-3 shadow-3xs">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <div>
                      <div className="font-bold text-stone-900 truncate max-w-[280px]">
                        {alert.title}
                      </div>
                      <div className="text-3xs text-stone-500">
                        {new Date(alert.created_at).toLocaleString('ar-EG')} • {alert.total_offices_affected} مكتب مستلم
                      </div>
                    </div>
                  </div>
                  <span className="text-3xs font-mono font-bold bg-emerald-50 text-emerald-800 border border-emerald-200 px-2 py-0.5 rounded">
                    مكتمل
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ======================================================== */}
      {/* Interactive Map Section                                  */}
      {/* ======================================================== */}
      <div id="offices-map-section">
        <OfficesMap
          responses={responses}
          stats={stats}
          highlightBelowAverageProp={highlightBelowAverageInMap}
          onSelectResponse={resp => setSelectedResponse(resp)}
          onLocationUpdated={updatedResp => {
            setResponses(prev =>
              prev.map(r => (r.office_code === updatedResp.office_code ? updatedResp : r))
            );
            setSelectedResponse(prev =>
              prev && prev.office_code === updatedResp.office_code ? updatedResp : prev
            );
          }}
        />
      </div>

      {/* ======================================================== */}
      {/* Quarterly Growth Predictive Model (نموذج توقعات النمو)   */}
      {/* ======================================================== */}
      <div id="predictive-model-section">
        <QuarterlyPredictiveModel
          responses={responses}
          stats={stats}
          onSelectResponse={resp => setSelectedResponse(resp)}
        />
      </div>

      {/* ======================================================== */}
      {/* Interactive Visual Analytics with Recharts               */}
      {/* ======================================================== */}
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

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={officeClassChartData}
                  cx="50%"
                  cy="50%"
                  innerRadius={65}
                  outerRadius={95}
                  paddingAngle={3}
                  dataKey="count"
                >
                  {officeClassChartData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <RechartsTooltip content={<OfficeClassTooltip />} />
                <Legend
                  verticalAlign="bottom"
                  align="center"
                  iconType="circle"
                  wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Customer Volume Distribution (Recharts Bar) */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-stone-100 pb-3">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-sky-100 text-sky-800 flex items-center justify-center">
                <BarChart3 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-stone-900">كثافة المترددين يومياً على المكاتب (Customer Volume)</h3>
                <p className="text-2xs text-stone-500">معدل الإقبال الجماهيري على منافذ البريد</p>
              </div>
            </div>
            <span className="text-xs font-mono font-bold text-sky-800 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
              4 فئات إقبال
            </span>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={customerVolumeChartData} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 10, fill: '#64748b' }} interval={0} angle={-15} textAnchor="end" />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <RechartsTooltip content={<CustomerVolumeTooltip />} />
                <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                  {customerVolumeChartData.map((entry, index) => (
                    <Cell key={`bar-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Sector Breakdown Chart */}
      <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-4">
        <div className="flex items-center justify-between border-b border-stone-100 pb-3">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-800 flex items-center justify-center">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-stone-900">توزيع الاستجابات حسب القطاعات البريدية الجغرافية</h3>
              <p className="text-2xs text-stone-500">معدل التغطية المسجلة عبر القطاعات الإقليمية الثمانية</p>
            </div>
          </div>
          <span className="text-xs font-mono font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
            {sectorChartData.length} قطاعات
          </span>
        </div>

        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sectorChartData} margin={{ top: 10, right: 10, left: -20, bottom: 30 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
              <XAxis dataKey="sector" tick={{ fontSize: 10, fill: '#475569' }} interval={0} angle={-25} textAnchor="end" />
              <YAxis tick={{ fontSize: 10, fill: '#475569' }} />
              <RechartsTooltip content={<SectorTooltip />} />
              <Bar dataKey="count" fill="#0d9488" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Bottom Insights: Top Demanded Services & Complaints */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Demanded Services */}
        <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-2xs space-y-3">
          <h3 className="text-sm font-bold text-stone-900">الخدمات الأكثر طلباً من المواطنين بالمكاتب</h3>
          <div className="space-y-2 pt-2">
            {stats.top_demanded_services.map((srv, idx) => (
              <div key={srv.service} className="flex items-center justify-between p-2 rounded bg-stone-50 border border-stone-200 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-800 text-amber-400 font-bold text-3xs flex items-center justify-center shrink-0">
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

      {/* ======================================================== */}
      {/* MODAL 1: Bulk Automated Alert Dispatch Confirmation      */}
      {/* ======================================================== */}
      {isBulkAlertModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-xl w-full border border-stone-200 shadow-2xl p-6 space-y-4 animate-scaleUp">
            <div className="flex items-center justify-between border-b border-stone-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-900 flex items-center justify-center">
                  <Send className="w-5 h-5 text-amber-700" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-stone-900">
                    تأكيد إرسال التنبيهات التشغيلية التلقائية
                  </h3>
                  <p className="text-2xs text-stone-500">
                    إرسال إشعار تنبيه رسمي لكافة المكاتب الأقل من المتوسط
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsBulkAlertModalOpen(false)}
                className="text-stone-400 hover:text-stone-700 p-1 rounded-md"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl flex items-center justify-between">
                <div>
                  <span className="text-stone-600 block text-2xs">عدد المكاتب المستهدفة بالتنبيه:</span>
                  <span className="text-base font-bold font-mono text-amber-950">
                    {belowAverageOffices.length.toLocaleString('ar-EG')} مكتب بريدي
                  </span>
                </div>
                <div className="text-left font-mono">
                  <span className="text-stone-600 block text-2xs">متوسط المعاشات المعتمد:</span>
                  <span className="text-sm font-bold text-stone-800">
                    ~{avgPensionThreshold.toLocaleString('ar-EG')} عملية/شهر
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-2xs font-bold text-stone-700 mb-1">
                  نص رسالة التنبيه الموجهة لمديري المكاتب (قابلة للتعديل):
                </label>
                <textarea
                  value={customBulkMessage}
                  onChange={e => setCustomBulkMessage(e.target.value)}
                  rows={4}
                  className="w-full p-2.5 text-xs border border-stone-300 rounded-xl bg-stone-50 focus:bg-white focus:outline-emerald-700 font-sans"
                />
              </div>

              <div className="p-3 bg-stone-50 rounded-xl border border-stone-200 space-y-2">
                <span className="text-2xs font-bold text-stone-700 block">قنوات الإرسال المعتمدة:</span>
                <div className="flex items-center gap-4 text-2xs text-stone-600">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" defaultChecked disabled className="accent-emerald-700" />
                    <span>رسائل SMS نصية لهواتف المديرين</span>
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input type="checkbox" defaultChecked disabled className="accent-emerald-700" />
                    <span>إشعار رسمي عبر البوابة الداخلية للبريد</span>
                  </label>
                </div>
              </div>

              {isDispatchingBulk && (
                <div className="space-y-1.5 pt-2">
                  <div className="flex justify-between text-2xs text-stone-600 font-mono">
                    <span>جارٍ الإرسال والتعميم على المكاتب...</span>
                    <span>%{bulkDispatchProgress}</span>
                  </div>
                  <div className="w-full bg-stone-200 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-emerald-600 h-full transition-all duration-300 rounded-full"
                      style={{ width: `${bulkDispatchProgress}%` }}
                    />
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-stone-200">
              <button
                onClick={() => setIsBulkAlertModalOpen(false)}
                disabled={isDispatchingBulk}
                className="px-4 py-2 text-xs font-semibold text-stone-600 bg-stone-100 hover:bg-stone-200 rounded-lg transition-colors cursor-pointer"
              >
                إلغاء
              </button>
              <button
                onClick={handleBulkAlertDispatch}
                disabled={isDispatchingBulk}
                className="px-5 py-2 text-xs font-bold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors flex items-center gap-2 shadow-sm cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isDispatchingBulk ? 'جارٍ الإرسال...' : 'تأكيد الإرسال والتعميم الآن'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* DRAWER / MODAL 2: Review Below-Average Offices Table      */}
      {/* ======================================================== */}
      {isBelowAverageDrawerOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-stone-900/60 backdrop-blur-xs p-3 sm:p-6">
          <div className="bg-white rounded-2xl max-w-5xl w-full h-[88vh] border border-stone-200 shadow-2xl flex flex-col overflow-hidden animate-scaleUp">
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-stone-200 bg-stone-50 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-bold">
                  <AlertTriangle className="w-5 h-5 text-amber-200" />
                </div>
                <div>
                  <h3 className="text-sm sm:text-base font-bold text-stone-900 flex items-center gap-2">
                    <span>مراجعة المكاتب التي يقل أداؤها عن متوسط عمليات المعاشات</span>
                    <span className="text-2xs font-mono font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-950 border border-amber-300">
                      {belowAverageOffices.length.toLocaleString('ar-EG')} مكتب
                    </span>
                  </h3>
                  <p className="text-2xs text-stone-500">
                    المتوسط المستهدف للهيئة: ~{avgPensionThreshold.toLocaleString('ar-EG')} عملية/شهر • مرتبة تصاعدياً من الأكثر عجزاً
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsBelowAverageDrawerOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 hover:bg-stone-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Filters Row */}
            <div className="p-3 border-b border-stone-200 bg-white grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute right-2.5 top-1/2 -translate-y-1/2 text-stone-400" />
                <input
                  type="text"
                  value={drawerSearch}
                  onChange={e => setDrawerSearch(e.target.value)}
                  placeholder="بحث بالكود أو الاسم أو المدير..."
                  className="w-full pl-3 pr-8 py-1.5 text-xs border border-stone-200 rounded-md bg-stone-50 focus:bg-white focus:outline-emerald-700"
                />
              </div>

              <div>
                <select
                  value={drawerGov}
                  onChange={e => setDrawerGov(e.target.value)}
                  className="w-full px-2 py-1.5 text-xs border border-stone-200 rounded-md bg-stone-50 focus:bg-white focus:outline-emerald-700"
                >
                  <option value="">كل المحافظات</option>
                  {EGYPTIAN_GOVERNORATES.map(gov => (
                    <option key={gov} value={gov}>
                      {gov}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between text-2xs text-stone-600 px-1 font-mono">
                <span>المعروض: {filteredDrawerOffices.length} مكتب</span>
                <button
                  onClick={() => {
                    setIsBelowAverageDrawerOpen(false);
                    setHighlightBelowAverageInMap(true);
                    const el = document.getElementById('offices-map-section');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="text-amber-800 hover:underline font-bold"
                >
                  تحديد على الخريطة
                </button>
              </div>
            </div>

            {/* Table Viewport */}
            <div className="flex-1 overflow-auto p-4">
              <table className="w-full text-right border-collapse text-xs">
                <thead>
                  <tr className="border-b border-stone-200 bg-stone-50 text-stone-600 font-bold text-2xs sticky top-0">
                    <th className="py-2.5 px-3">كود المكتب</th>
                    <th className="py-2.5 px-3">اسم المكتب</th>
                    <th className="py-2.5 px-3">المحافظة / المنطقة</th>
                    <th className="py-2.5 px-3">المدير والجوال</th>
                    <th className="py-2.5 px-3">العمليات الشهرية</th>
                    <th className="py-2.5 px-3">حجم ونسبة العجز</th>
                    <th className="py-2.5 px-3 text-center">إجراءات</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-stone-100 text-stone-800">
                  {filteredDrawerOffices.map(({ record, pensionTx, deficit, deficitPct }) => (
                    <tr key={record.id} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-2.5 px-3 font-mono font-bold text-stone-900">
                        {record.office_code}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-stone-900">
                        {record.office_name}
                      </td>
                      <td className="py-2.5 px-3 text-stone-600 text-2xs">
                        {record.governorate} — {record.postal_area}
                      </td>
                      <td className="py-2.5 px-3 text-2xs">
                        <div className="font-medium text-stone-800">{record.manager_name}</div>
                        <div className="font-mono text-stone-500 text-3xs" dir="ltr">
                          {record.manager_mobile}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 font-mono font-bold text-stone-900">
                        {pensionTx.toLocaleString('ar-EG')} عملية
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-rose-800 text-xs">
                            {deficit.toLocaleString('ar-EG')}-
                          </span>
                          <span className="text-3xs font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-950 font-mono">
                            %{deficitPct}-
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedResponse(record);
                              setIsBelowAverageDrawerOpen(false);
                            }}
                            className="p-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded-md border border-emerald-200 transition-colors cursor-pointer"
                            title="عرض تفاصيل الاستبيان الشاملة"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleSingleAlertDispatch(record)}
                            className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded-md text-3xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                            title="إرسال تنبيه تشغيلي مباشر لمدير هذا المكتب"
                          >
                            <Send className="w-3 h-3" />
                            <span>تنبيه</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Drawer Footer */}
            <div className="p-3 border-t border-stone-200 bg-stone-50 flex items-center justify-between text-xs">
              <span className="text-stone-500 text-2xs">
                يتم إرسال التنبيهات مع سجل التوثيق الإداري لضمان متابعة خطط التنشيط.
              </span>
              <button
                onClick={() => setIsBelowAverageDrawerOpen(false)}
                className="px-4 py-1.5 rounded-lg bg-stone-200 hover:bg-stone-300 text-stone-800 font-bold text-xs"
              >
                إغلاق
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* Response Details Modal from Map or Drawer                */}
      {/* ======================================================== */}
      {selectedResponse && (
        <ResponseDetailsModal
          response={selectedResponse}
          onClose={() => setSelectedResponse(null)}
          onResponseUpdated={updatedResp => {
            setResponses(prev =>
              prev.map(r => (r.office_code === updatedResp.office_code ? updatedResp : r))
            );
            setSelectedResponse(updatedResp);
          }}
        />
      )}
    </div>
  );
};
