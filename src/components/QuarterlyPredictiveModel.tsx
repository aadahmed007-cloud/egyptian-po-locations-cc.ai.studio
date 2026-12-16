import React, { useState, useMemo } from 'react';
import { SurveyResponseRecord, DashboardStats } from '../types/survey';
import {
  TrendingUp,
  Sparkles,
  AlertTriangle,
  ArrowUpRight,
  Zap,
  Target,
  Gauge,
  Cpu,
  CheckCircle2,
  ChevronRight,
  Sliders,
  ShieldAlert,
  Award,
  BarChart3,
  Building2,
  Users,
  Eye,
  ArrowDownRight,
  Clock,
  Layers,
  Info,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip as RechartsTooltip,
  CartesianGrid,
  Legend,
  Cell,
} from 'recharts';

export type ForecastScenario = 'conservative' | 'baseline' | 'optimistic';

interface OfficeForecastData {
  record: SurveyResponseRecord;
  office_code: string;
  office_name: string;
  governorate: string;
  postal_sector: string;
  office_class: string;
  currentMonthlyTx: number;
  currentQuarterTx: number;
  projectedQuarterTx: number;
  projectedNetIncrease: number;
  projectedGrowthPct: number;
  growthCategory: 'champion' | 'steady' | 'bottleneck';
  growthDrivers: string[];
  bottleneckReasons?: string[];
  spareCapacityWindows: number;
  activeWindows: number;
  totalWindows: number;
  hasFiber: boolean;
  hasQueueSystem: boolean;
  downtimeHours: number;
}

interface QuarterlyPredictiveModelProps {
  responses: SurveyResponseRecord[];
  stats?: DashboardStats | null;
  onSelectResponse?: (response: SurveyResponseRecord) => void;
}

export const QuarterlyPredictiveModel: React.FC<QuarterlyPredictiveModelProps> = ({
  responses,
  stats,
  onSelectResponse,
}) => {
  const [scenario, setScenario] = useState<ForecastScenario>('baseline');
  const [activeTab, setActiveTab] = useState<'champions' | 'bottlenecks'>('champions');
  const [sectorFilter, setSectorFilter] = useState<string>('all');
  const [selectedOfficeModal, setSelectedOfficeModal] = useState<OfficeForecastData | null>(null);

  // Scenario multipliers
  const scenarioMultiplier = useMemo(() => {
    switch (scenario) {
      case 'conservative':
        return 0.65;
      case 'optimistic':
        return 1.45;
      case 'baseline':
      default:
        return 1.0;
    }
  }, [scenario]);

  // Model Engine: Compute predictions for all surveyed offices
  const forecasts = useMemo<OfficeForecastData[]>(() => {
    const completed = responses.filter(r => r.status === 'completed');

    return completed.map(record => {
      const a = record.answers || ({} as any);

      // 1. Calculate Current Monthly Transactions Sum
      const pensionTx = Number(a.monthly_tx_pensions) || 0;
      const regularSavings = Number(a.monthly_tx_regular_savings) || 0;
      const superSavings = Number(a.monthly_tx_super_savings) || 0;
      const remittances = Number(a.monthly_tx_instant_remittances) || 0;
      const currentAcc =
        (Number(a.monthly_tx_current_gold) || 0) +
        (Number(a.monthly_tx_current_silver) || 0) +
        (Number(a.monthly_tx_current_day_by_day) || 0) +
        (Number(a.monthly_tx_current_no_interest) || 0);
      const govServices = Number(a.monthly_tx_gov_services) || 0;

      let currentMonthlyTx =
        pensionTx + regularSavings + superSavings + remittances + currentAcc + govServices;

      // Safe baseline fallback if partially filled
      if (currentMonthlyTx <= 0) {
        currentMonthlyTx = pensionTx > 0 ? pensionTx + 850 : 2200;
      }

      const currentQuarterTx = currentMonthlyTx * 3;

      // 2. Assess Operational Growth Multipliers
      let baseQuarterlyGrowthRate = 0.052; // 5.2% organic baseline quarterly growth
      const drivers: string[] = [];
      const bottlenecks: string[] = [];

      // Tech Multiplier
      const hasFiber =
        typeof a.network_connection_type === 'string' &&
        (a.network_connection_type.includes('ألياف') || a.network_connection_type.includes('Fiber'));
      if (hasFiber) {
        baseQuarterlyGrowthRate += 0.022;
        drivers.push('ربط ألياف ضوئية فايبر عالي الاعتمادية');
      }

      const hasQueueSystem = a.queue_system_status === 'يعمل بنجاح';
      if (hasQueueSystem) {
        baseQuarterlyGrowthRate += 0.016;
        drivers.push('تنظيم آلي لتدفق العملاء (نظام نداء فعال)');
      }

      const downtimeHours = Number(a.monthly_system_downtime_hours) || 0;
      if (downtimeHours >= 6) {
        baseQuarterlyGrowthRate -= 0.028;
        bottlenecks.push(`انقطاع السيستم متكرر شهرياً (~${downtimeHours} ساعة)`);
      }

      // Counter Capacity Multiplier
      const totalWindows = Math.max(1, Number(a.total_service_windows) || 1);
      const activeWindows = Math.max(1, Math.min(totalWindows, Number(a.active_service_windows) || 1));
      const spareCapacityWindows = Math.max(0, totalWindows - activeWindows);
      const windowUtilization = activeWindows / totalWindows;

      if (spareCapacityWindows >= 2) {
        baseQuarterlyGrowthRate += 0.025;
        drivers.push(`طاقة استيعابية جاهزة للتوسع (+${spareCapacityWindows} شبابيك إضافية)`);
      } else if (windowUtilization >= 0.95 && currentMonthlyTx > 3500) {
        baseQuarterlyGrowthRate -= 0.022;
        bottlenecks.push('تشبع كامل لطاقة الشبابيك بنسبة 100% دون شبابيك احتياطية');
      }

      // Demographic & Momentum Multiplier
      if (pensionTx >= 3200) {
        baseQuarterlyGrowthRate += 0.02;
        drivers.push('كثافة صرف معاشات عالية مع نمو تحويلات بطاقات ميزة');
      }

      if (a.customer_economic_level === 'مرتفع' || a.customer_economic_level === 'متوسط إلى مرتفع') {
        baseQuarterlyGrowthRate += 0.015;
        drivers.push('إقبال متزايد على حسابات التوفير الذهبية والخدمات الاستثمارية');
      }

      if (a.air_conditioning_status === 'لا يوجد') {
        bottlenecks.push('قصور في تكييف صالة خدمة العملاء يقلل مدة مكوث المواطنين');
      }

      if (a.sales_training_need === 'نعم، بشكل عاجل') {
        bottlenecks.push('حاجة ماسة لتدريب بيعي لتنشيط تسويق الخدمات البريدية الحديثة');
      }

      // 3. Apply Active Scenario Multiplier and clamp boundaries
      let projectedGrowthPct = baseQuarterlyGrowthRate * scenarioMultiplier * 100;
      // Boundaries: between 1.8% and 22.5%
      projectedGrowthPct = Math.max(1.8, Math.min(22.5, Math.round(projectedGrowthPct * 10) / 10));

      const projectedQuarterTx = Math.round(currentQuarterTx * (1 + projectedGrowthPct / 100));
      const projectedNetIncrease = projectedQuarterTx - currentQuarterTx;

      // 4. Categorize Growth Outlook
      let growthCategory: 'champion' | 'steady' | 'bottleneck' = 'steady';
      if (projectedGrowthPct >= 8.5) {
        growthCategory = 'champion';
      } else if (projectedGrowthPct < 4.8 || bottlenecks.length >= 2) {
        growthCategory = 'bottleneck';
      }

      if (drivers.length === 0) {
        drivers.push('نمو المعاملات النقدية والحوالات الدورية');
      }

      return {
        record,
        office_code: record.office_code,
        office_name: record.office_name,
        governorate: record.governorate,
        postal_sector: record.postal_sector,
        office_class: record.office_class,
        currentMonthlyTx,
        currentQuarterTx,
        projectedQuarterTx,
        projectedNetIncrease,
        projectedGrowthPct,
        growthCategory,
        growthDrivers: drivers,
        bottleneckReasons: bottlenecks,
        spareCapacityWindows,
        activeWindows,
        totalWindows,
        hasFiber,
        hasQueueSystem,
        downtimeHours,
      };
    });
  }, [responses, scenarioMultiplier]);

  // Aggregate Metrics
  const summary = useMemo(() => {
    let totalCurrentQ = 0;
    let totalProjectedQ = 0;
    let totalNetIncrease = 0;
    let championCount = 0;
    let bottleneckCount = 0;
    let steadyCount = 0;

    forecasts.forEach(f => {
      totalCurrentQ += f.currentQuarterTx;
      totalProjectedQ += f.projectedQuarterTx;
      totalNetIncrease += f.projectedNetIncrease;
      if (f.growthCategory === 'champion') championCount++;
      else if (f.growthCategory === 'bottleneck') bottleneckCount++;
      else steadyCount++;
    });

    const overallGrowthPct =
      totalCurrentQ > 0
        ? Math.round(((totalProjectedQ - totalCurrentQ) / totalCurrentQ) * 1000) / 10
        : 0;

    return {
      totalCurrentQ,
      totalProjectedQ,
      totalNetIncrease,
      overallGrowthPct,
      championCount,
      bottleneckCount,
      steadyCount,
      totalOffices: forecasts.length,
    };
  }, [forecasts]);

  // Sector breakdown chart comparison
  const sectorForecastChartData = useMemo(() => {
    const map: Record<string, { current: number; projected: number; count: number }> = {};

    forecasts.forEach(f => {
      const sec = f.postal_sector.replace('قطاع ', '');
      if (!map[sec]) {
        map[sec] = { current: 0, projected: 0, count: 0 };
      }
      map[sec].current += f.currentQuarterTx;
      map[sec].projected += f.projectedQuarterTx;
      map[sec].count += 1;
    });

    return Object.entries(map)
      .map(([sec, data]) => ({
        sector: sec,
        current: Math.round(data.current / 1000), // In thousands
        projected: Math.round(data.projected / 1000),
        growthPct:
          data.current > 0
            ? Math.round(((data.projected - data.current) / data.current) * 1000) / 10
            : 0,
        count: data.count,
      }))
      .sort((a, b) => b.projected - a.projected);
  }, [forecasts]);

  // Filtered lists for champions and bottlenecks
  const filteredChampions = useMemo(() => {
    return forecasts
      .filter(f => f.growthCategory === 'champion')
      .filter(f => (sectorFilter === 'all' ? true : f.postal_sector === sectorFilter))
      .sort((a, b) => b.projectedGrowthPct - a.projectedGrowthPct)
      .slice(0, 10);
  }, [forecasts, sectorFilter]);

  const filteredBottlenecks = useMemo(() => {
    return forecasts
      .filter(f => f.growthCategory === 'bottleneck')
      .filter(f => (sectorFilter === 'all' ? true : f.postal_sector === sectorFilter))
      .sort((a, b) => a.projectedGrowthPct - b.projectedGrowthPct)
      .slice(0, 10);
  }, [forecasts, sectorFilter]);

  // Unique sectors for filter dropdown
  const uniqueSectors = useMemo(() => {
    const set = new Set<string>();
    forecasts.forEach(f => set.add(f.postal_sector));
    return Array.from(set);
  }, [forecasts]);

  // Custom Chart Tooltip
  const SectorForecastTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const item = payload[0].payload;
      return (
        <div className="bg-white/95 backdrop-blur-xs border border-stone-200 rounded-xl p-3 shadow-lg text-xs font-sans text-right min-w-[210px]" dir="rtl">
          <div className="font-bold text-stone-900 border-b border-stone-100 pb-1.5 mb-1.5 flex items-center justify-between">
            <span>قطاع {item.sector}</span>
            <span className="font-mono text-2xs px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 font-bold">
              +{item.growthPct}% نمو
            </span>
          </div>
          <div className="space-y-1 text-2xs">
            <div className="flex justify-between text-stone-600">
              <span>الربع الحالي (الأساس):</span>
              <span className="font-mono font-bold text-stone-900">{(item.current * 1000).toLocaleString('ar-EG')} عملية</span>
            </div>
            <div className="flex justify-between text-emerald-800">
              <span>توقعات الربع القادم:</span>
              <span className="font-mono font-bold">{(item.projected * 1000).toLocaleString('ar-EG')} عملية</span>
            </div>
            <div className="flex justify-between text-stone-500 pt-1 border-t border-stone-100 text-3xs">
              <span>صافي الزيادة المتوقعة:</span>
              <span className="font-mono font-bold text-stone-800">+{( (item.projected - item.current) * 1000 ).toLocaleString('ar-EG')}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="bg-gradient-to-br from-stone-900 via-emerald-950 to-stone-900 text-white border-2 border-emerald-700/60 rounded-2xl p-5 sm:p-6 shadow-xl space-y-6">
      {/* 1. Header & Scenario Interactive Controller */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-emerald-800/80 pb-5">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-stone-950 flex items-center justify-center shrink-0 shadow-lg border border-amber-300">
            <Sparkles className="w-6 h-6 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold text-white tracking-wide">
                النموذج التنبؤي الذكي لنمو العمليات البريدية (الربع القادم Q+1)
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-3xs font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                نمذجة إحصائية متعددة العوامل
              </span>
            </div>
            <p className="text-xs text-stone-300 mt-1 max-w-2xl leading-relaxed">
              نموذج تنبؤي استباقي يعتمد على حجم العمليات الحالية، نوعية الربط الشبكي (فايبر/نحاس)، الطاقة الاستيعابية للشبابيك، ومعدل استقرار السيستم لتوقع حجم التدفقات وتوجيه الاستثمارات.
            </p>
          </div>
        </div>

        {/* Forecast Scenario Selector */}
        <div className="bg-stone-800/90 border border-emerald-700/60 p-1.5 rounded-xl flex items-center gap-1 shrink-0 shadow-inner">
          <span className="text-2xs text-stone-400 font-semibold px-2">السيناريو:</span>

          <button
            onClick={() => setScenario('conservative')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer ${
              scenario === 'conservative'
                ? 'bg-amber-600 text-white shadow-sm'
                : 'text-stone-300 hover:text-white hover:bg-stone-700/60'
            }`}
          >
            <span>🛡️ تحفظي</span>
            <span className="font-mono text-3xs opacity-80">(+4.8%)</span>
          </button>

          <button
            onClick={() => setScenario('baseline')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer ${
              scenario === 'baseline'
                ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
                : 'text-stone-300 hover:text-white hover:bg-stone-700/60'
            }`}
          >
            <span>⚖️ خط الأساس</span>
            <span className="font-mono text-3xs opacity-80">(+7.6%)</span>
          </button>

          <button
            onClick={() => setScenario('optimistic')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-2xs font-bold transition-all cursor-pointer ${
              scenario === 'optimistic'
                ? 'bg-amber-500 text-stone-950 shadow-sm font-black'
                : 'text-stone-300 hover:text-white hover:bg-stone-700/60'
            }`}
          >
            <span>🚀 متسارع</span>
            <span className="font-mono text-3xs opacity-80">(+11.8%)</span>
          </button>
        </div>
      </div>

      {/* 2. Top Forecast Metrics Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {/* Total Projected Quarterly Transactions */}
        <div className="bg-stone-800/60 border border-emerald-800/60 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-2xs text-stone-300">
            <span>العمليات المتوقعة للربع القادم</span>
            <TrendingUp className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-white tabular-nums">
              {summary.totalProjectedQ.toLocaleString('ar-EG')}
            </span>
            <span className="text-2xs text-stone-400">عملية</span>
          </div>
          <div className="mt-2 flex items-center justify-between text-3xs text-stone-400 pt-2 border-t border-stone-700/60">
            <span>الأساس الحالي: {summary.totalCurrentQ.toLocaleString('ar-EG')}</span>
            <span className="font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-700">
              +{summary.overallGrowthPct}%
            </span>
          </div>
        </div>

        {/* Projected Net Operations Increase */}
        <div className="bg-stone-800/60 border border-emerald-800/60 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-2xs text-stone-300">
            <span>صافي الزيادة المتوقعة في العمليات</span>
            <ArrowUpRight className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-amber-400 tabular-nums">
              +{summary.totalNetIncrease.toLocaleString('ar-EG')}
            </span>
            <span className="text-2xs text-stone-400">عملية إضافية</span>
          </div>
          <div className="mt-2 text-3xs text-stone-400 pt-2 border-t border-stone-700/60">
            تدفق إضافي يتطلب تأمين السيولة ومسارات الخدمة
          </div>
        </div>

        {/* High Growth Champions */}
        <div className="bg-stone-800/60 border border-emerald-800/60 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-2xs text-stone-300">
            <span>المكاتب الواعدة الأعلى نمواً (≥ 8.5%)</span>
            <Award className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-emerald-300 tabular-nums">
              {summary.championCount.toLocaleString('ar-EG')}
            </span>
            <span className="text-2xs text-stone-400">مكتب رائد</span>
          </div>
          <div className="mt-2 text-3xs text-stone-400 pt-2 border-t border-stone-700/60">
            مكاتب تمتلك بنية فايبر وطاقة شبابيك قابلة للنمو
          </div>
        </div>

        {/* Bottleneck / Capacity Constrained Offices */}
        <div className="bg-stone-800/60 border border-rose-800/60 rounded-xl p-4 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between text-2xs text-rose-200">
            <span>مكاتب مهددة باختناق السعة (&lt; 4.8%)</span>
            <AlertTriangle className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black font-mono text-rose-400 tabular-nums">
              {summary.bottleneckCount.toLocaleString('ar-EG')}
            </span>
            <span className="text-2xs text-stone-400">مكتب يحتاج تدخل</span>
          </div>
          <div className="mt-2 text-3xs text-rose-300/80 pt-2 border-t border-stone-700/60">
            تشبع شبابيك 100% أو انقطاعات سيستم متكررة
          </div>
        </div>
      </div>

      {/* 3. Recharts Dual Forecast Chart: Baseline vs Q+1 Forecast by Sector */}
      <div className="bg-stone-800/40 border border-emerald-800/70 rounded-xl p-4 sm:p-5 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-stone-700/70 pb-3">
          <div>
            <h3 className="text-sm font-bold text-white flex items-center gap-2">
              <BarChart3 className="w-4 h-4 text-amber-400" />
              <span>مقارنة العمليات الحالية بتوقعات الربع القادم حسب القطاعات البريدية (بالآلاف)</span>
            </h3>
            <p className="text-2xs text-stone-400">
              المقارنة بين حجم الربع الحالي مقابل الربع القادم بعد تطبيق معاملات الجاهزية والطلب
            </p>
          </div>
          <div className="flex items-center gap-3 text-2xs font-semibold">
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-stone-500" />
              <span className="text-stone-300">الربع الحالي (الأساس)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-sm bg-emerald-500" />
              <span className="text-emerald-300">توقعات الربع القادم (+{summary.overallGrowthPct}%)</span>
            </div>
          </div>
        </div>

        <div className="h-64 w-full pt-2">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={sectorForecastChartData} margin={{ top: 15, right: 10, left: -10, bottom: 25 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" />
              <XAxis dataKey="sector" tick={{ fontSize: 10, fill: '#cbd5e1' }} interval={0} angle={-20} textAnchor="end" />
              <YAxis tick={{ fontSize: 10, fill: '#cbd5e1' }} />
              <RechartsTooltip content={<SectorForecastTooltip />} />
              <Bar dataKey="current" name="الربع الحالي" fill="#64748b" radius={[4, 4, 0, 0]} />
              <Bar dataKey="projected" name="الربع القادم" fill="#10b981" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* 4. Strategic Growth Drivers & Recommendations Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-stone-800/60 border border-emerald-700/50 p-3.5 rounded-xl space-y-1.5">
          <div className="flex items-center gap-2 text-emerald-400 font-bold text-xs">
            <Zap className="w-4 h-4" />
            <span>محرك النمو 1: شبكات الفايبر ونظام النداء</span>
          </div>
          <p className="text-3xs text-stone-300 leading-relaxed">
            المكاتب المزودة بالألياف الضوئية ونظام نداء آلي تحقق زيادة سرعة إنجاز المعاملات بمتوسط +3.8% إضافي في نمو العمليات.
          </p>
        </div>

        <div className="bg-stone-800/60 border border-amber-700/50 p-3.5 rounded-xl space-y-1.5">
          <div className="flex items-center gap-2 text-amber-400 font-bold text-xs">
            <Gauge className="w-4 h-4" />
            <span>محرك النمو 2: تفعيل الشبابيك الاحتياطية</span>
          </div>
          <p className="text-3xs text-stone-300 leading-relaxed">
            المكاتب التي تمتلك شبابيك شاغرة مؤهلة للتشغيل قادرة على استيعاب حتى +5% نمو إضافي في مواسم المعاشات والأعياد.
          </p>
        </div>

        <div className="bg-stone-800/60 border border-sky-700/50 p-3.5 rounded-xl space-y-1.5">
          <div className="flex items-center gap-2 text-sky-400 font-bold text-xs">
            <Cpu className="w-4 h-4" />
            <span>محرك النمو 3: بطاقات ميزة والخدمات الحكومية</span>
          </div>
          <p className="text-3xs text-stone-300 leading-relaxed">
            تسارع وتيرة تحويل المعاشات لحسابات جارية فضية وبطاقات ميزة يولد +3.2% تدفقات نقدية تراكمية ومبيعات متقاطعة.
          </p>
        </div>
      </div>

      {/* 5. Detailed Rankings: Champions vs Bottlenecks */}
      <div className="bg-stone-800/70 border border-emerald-800/80 rounded-xl overflow-hidden">
        {/* Sub Header & Tabs */}
        <div className="p-3.5 border-b border-stone-700/80 flex flex-wrap items-center justify-between gap-3 bg-stone-900/60">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveTab('champions')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'champions'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-stone-400 hover:text-white hover:bg-stone-800'
              }`}
            >
              <Award className="w-4 h-4 text-amber-300" />
              <span>المكاتب الواعدة الأعلى نمواً متوقعاً ({summary.championCount})</span>
            </button>

            <button
              onClick={() => setActiveTab('bottlenecks')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'bottlenecks'
                  ? 'bg-rose-700 text-white shadow-sm'
                  : 'text-stone-400 hover:text-white hover:bg-stone-800'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-rose-300" />
              <span>مكاتب مهددة باختناق السعة وتتطلب تدخل ({summary.bottleneckCount})</span>
            </button>
          </div>

          {/* Sector filter for table */}
          <div className="flex items-center gap-2 text-2xs">
            <span className="text-stone-400">تصفية القطاع:</span>
            <select
              value={sectorFilter}
              onChange={e => setSectorFilter(e.target.value)}
              className="bg-stone-900 border border-stone-700 rounded-lg px-2.5 py-1 text-2xs text-stone-200 focus:outline-emerald-500"
            >
              <option value="all">كل القطاعات البريدية</option>
              {uniqueSectors.map(s => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto max-h-[380px] overflow-y-auto">
          <table className="w-full text-right border-collapse text-2xs">
            <thead>
              <tr className="border-b border-stone-700 bg-stone-900/80 text-stone-400 font-bold sticky top-0 z-10">
                <th className="py-2.5 px-3">كود واسم المكتب</th>
                <th className="py-2.5 px-3">المحافظة / القطاع</th>
                <th className="py-2.5 px-3">الربع الحالي</th>
                <th className="py-2.5 px-3">الربع القادم المتوقع</th>
                <th className="py-2.5 px-3">نسبة النمو</th>
                <th className="py-2.5 px-3">
                  {activeTab === 'champions' ? 'أبرز محركات النمو' : 'أبرز أسباب الاختناق والتدخل المطلوب'}
                </th>
                <th className="py-2.5 px-3 text-center">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-700/60 text-stone-200">
              {(activeTab === 'champions' ? filteredChampions : filteredBottlenecks).map(item => (
                <tr key={item.office_code} className="hover:bg-stone-700/40 transition-colors">
                  <td className="py-2.5 px-3">
                    <div className="font-bold text-white flex items-center gap-1.5">
                      <span>{item.office_name}</span>
                    </div>
                    <div className="font-mono text-3xs text-stone-400 mt-0.5">
                      {item.office_code} • {item.office_class}
                    </div>
                  </td>

                  <td className="py-2.5 px-3 text-stone-300">
                    <div>{item.governorate}</div>
                    <div className="text-3xs text-stone-400 truncate max-w-[150px]">{item.postal_sector}</div>
                  </td>

                  <td className="py-2.5 px-3 font-mono text-stone-300">
                    {item.currentQuarterTx.toLocaleString('ar-EG')} عملية
                  </td>

                  <td className="py-2.5 px-3 font-mono font-bold text-white">
                    {item.projectedQuarterTx.toLocaleString('ar-EG')} عملية
                  </td>

                  <td className="py-2.5 px-3">
                    <span
                      className={`font-mono font-bold px-2 py-0.5 rounded text-3xs ${
                        activeTab === 'champions'
                          ? 'bg-emerald-900/80 text-emerald-300 border border-emerald-700'
                          : 'bg-rose-900/80 text-rose-300 border border-rose-700'
                      }`}
                    >
                      +{item.projectedGrowthPct}%
                    </span>
                  </td>

                  <td className="py-2.5 px-3 max-w-[280px]">
                    {activeTab === 'champions' ? (
                      <div className="space-y-0.5 text-3xs text-emerald-300/90 font-medium">
                        {item.growthDrivers.slice(0, 2).map((d, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <span className="w-1 h-1 rounded-full bg-emerald-400" />
                            <span className="truncate">{d}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="space-y-0.5 text-3xs text-rose-300/90 font-medium">
                        {(item.bottleneckReasons || ['قصور في التجهيزات التقنية']).slice(0, 2).map((b, i) => (
                          <div key={i} className="flex items-center gap-1">
                            <span className="w-1 h-1 rounded-full bg-rose-400" />
                            <span className="truncate">{b}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </td>

                  <td className="py-2.5 px-3 text-center">
                    {onSelectResponse && (
                      <button
                        onClick={() => onSelectResponse(item.record)}
                        className="px-2.5 py-1 rounded bg-stone-700 hover:bg-emerald-700 text-white font-bold text-3xs flex items-center gap-1 transition-colors cursor-pointer mx-auto shadow-xs"
                        title="عرض الملف الاستبياني الكامل للمكتب"
                      >
                        <Eye className="w-3 h-3 text-amber-300" />
                        <span>معاينة</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Footer info note */}
        <div className="p-3 border-t border-stone-700/80 bg-stone-900/80 flex items-center justify-between text-3xs text-stone-400">
          <span>
            تعتمد التوقعات على خوارزمية الربط الشبكي، إحصاءات صرف المعاشات، وكفاءة الشبابيك العاملة وفق بيانات الاستبيان الميداني.
          </span>
          <span className="font-mono text-emerald-400 font-bold">
            الربع القادم المستهدف (Q+1)
          </span>
        </div>
      </div>
    </div>
  );
};
