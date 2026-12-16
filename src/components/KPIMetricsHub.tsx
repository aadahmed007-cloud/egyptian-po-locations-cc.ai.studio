import React, { useState, useEffect, useMemo } from 'react';
import { SurveyResponseRecord, PostOffice } from '../types/survey';
import { useAdminAuth } from '../context/AdminAuthContext';
import {
  Compass,
  MapPin,
  Wifi,
  Users,
  CreditCard,
  HeartHandshake,
  GraduationCap,
  Building,
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Printer,
  Download,
  Filter,
  Layers,
  Search,
  ChevronDown,
  ChevronUp,
  Sparkles,
  BarChart2,
  ShieldAlert,
  ArrowUpRight,
  Info,
  RefreshCw,
} from 'lucide-react';
import { EgyptPostLogo } from './EgyptPostLogo';

interface KPIMetricDefinition {
  id: string;
  dimension: 'location' | 'infrastructure' | 'human_resources' | 'financial' | 'customer_quality' | 'training_dev';
  dimensionArabic: string;
  name: string;
  formula: string;
  benchmarkTarget: string;
  benchmarkValue: number;
  unit: string;
  strategicImportance: string;
  recommendedAction: string;
  calculate: (responses: SurveyResponseRecord[], filterClass?: string) => {
    actualValue: number | string;
    displayValue: string;
    percentageAchievement: number;
    status: 'optimal' | 'warning' | 'danger';
    subtext: string;
  };
}

const KPI_DEFINITIONS: KPIMetricDefinition[] = [
  // 1. الموقع والجغرافيا
  {
    id: 'geo_coverage_distance',
    dimension: 'location',
    dimensionArabic: 'الموقع والجغرافيا',
    name: 'مؤشر التغطية الجغرافية والمسافة للمكتب البديل',
    formula: 'متوسط المسافة لأقرب مكتب بديل (كم)',
    benchmarkTarget: '≤ 2.5 كم (مدن) / ≤ 5.0 كم (قرى)',
    benchmarkValue: 3.0,
    unit: 'كم',
    strategicImportance: 'تفادي الفراغات الجغرافية وحصر المناطق التي تتطلب تدعيمها بسيارات بريد متنقلة.',
    recommendedAction: 'توجيه سيارات البريد المتنقلة للمناطق التي تتجاوز فيها المسافة لأقرب مكتب 5 كم.',
    calculate: (responses) => {
      const validDistances = responses
        .map(r => r.answers?.nearest_post_office_distance_km)
        .filter((d): d is number => typeof d === 'number' && !isNaN(d) && d > 0);

      if (validDistances.length === 0) {
        return { actualValue: 0, displayValue: '—', percentageAchievement: 100, status: 'optimal', subtext: 'لا توجد بيانات مسجلة' };
      }
      const avg = Number((validDistances.reduce((a, b) => a + b, 0) / validDistances.length).toFixed(1));
      const achievement = Math.max(0, Math.min(100, Math.round((3.0 / Math.max(avg, 0.1)) * 100)));
      const status = avg <= 3.0 ? 'optimal' : avg <= 5.0 ? 'warning' : 'danger';
      return {
        actualValue: avg,
        displayValue: `${avg} كم`,
        percentageAchievement: achievement,
        status,
        subtext: `محسوب على ${validDistances.length} مكتب مسجل`,
      };
    },
  },
  {
    id: 'population_density_per_window',
    dimension: 'location',
    dimensionArabic: 'الموقع والجغرافيا',
    name: 'كثافة النطاق السكاني لكل شباك خدمة',
    formula: 'تقدير حجم المترددين اليومي ÷ عدد الشبابيك العاملة',
    benchmarkTarget: '≤ 150 متعامل / شباك يومياً',
    benchmarkValue: 150,
    unit: 'متعامل / شباك',
    strategicImportance: 'قياس الضغط الجماهيري ومنع الاختناقات في فترات صرف المعاشات والدفع الحكومي.',
    recommendedAction: 'إعادة توزيع الشبابيك وفتح شبابيك إضافية في المكاتب ذات الكثافة الأعلى من 150.',
    calculate: (responses) => {
      let totalEstCustomers = 0;
      let totalActiveWindows = 0;

      responses.forEach(r => {
        const windows = Number(r.answers?.active_service_windows) || 1;
        totalActiveWindows += windows;
        const vol = r.answers?.daily_customer_volume || '';
        if (vol.includes('600')) totalEstCustomers += 700;
        else if (vol.includes('300')) totalEstCustomers += 450;
        else if (vol.includes('100')) totalEstCustomers += 200;
        else totalEstCustomers += 80;
      });

      if (totalActiveWindows === 0) {
        return { actualValue: 0, displayValue: '—', percentageAchievement: 100, status: 'optimal', subtext: 'لا توجد شبابيك' };
      }
      const ratio = Math.round(totalEstCustomers / totalActiveWindows);
      const achievement = Math.max(0, Math.min(100, Math.round((150 / Math.max(ratio, 1)) * 100)));
      const status = ratio <= 120 ? 'optimal' : ratio <= 160 ? 'warning' : 'danger';
      return {
        actualValue: ratio,
        displayValue: `${ratio} متعامل / شباك`,
        percentageAchievement: achievement,
        status,
        subtext: `إجمالي الشبابيك العاملة: ${totalActiveWindows}`,
      };
    },
  },

  // 2. البنية التحتية والاتصالات
  {
    id: 'network_stability_uptime',
    dimension: 'infrastructure',
    dimensionArabic: 'البنية التحتية والاتصالات',
    name: 'نسبة استقرار وجاهزية الربط الشبكي (Network Uptime)',
    formula: '((ساعات العمل الشهرية - ساعات التوقف) ÷ ساعات العمل) × 100',
    benchmarkTarget: '≥ 99.2% (خطوط الفايبر)',
    benchmarkValue: 99.2,
    unit: '%',
    strategicImportance: 'ضمان عدم تعطل الخدمات المالية والبريدية اللحظية وموثوقية المعاملات.',
    recommendedAction: 'استبدال الخطوط النحاسية بالألياف الضوئية (Fiber) للمكاتب الأكثر تعرضاً للأعطال.',
    calculate: (responses) => {
      if (responses.length === 0) {
        return { actualValue: 100, displayValue: '100%', percentageAchievement: 100, status: 'optimal', subtext: 'لا توجد بيانات' };
      }
      const totalDowntime = responses.reduce((acc, r) => acc + (Number(r.answers?.monthly_system_downtime_hours) || 0), 0);
      const avgDowntime = totalDowntime / responses.length;
      // Assume 180 working hours per month
      const uptime = Math.max(0, Math.min(100, Number((100 - (avgDowntime / 180) * 100).toFixed(1))));
      const status = uptime >= 98.5 ? 'optimal' : uptime >= 95 ? 'warning' : 'danger';
      return {
        actualValue: uptime,
        displayValue: `${uptime}%`,
        percentageAchievement: Math.min(100, Math.round((uptime / 99.2) * 100)),
        status,
        subtext: `متوسط زمن الانقطاع: ${avgDowntime.toFixed(1)} ساعة/شهر`,
      };
    },
  },
  {
    id: 'atm_uptime_readiness',
    dimension: 'infrastructure',
    dimensionArabic: 'البنية التحتية والاتصالات',
    name: 'معدل جاهزية وتوافر ماكينات الصراف الآلي (ATM)',
    formula: '(المكاتب المزودة بماكينات ATM جاهزة ÷ إجمالي المكاتب المؤهلة) × 100',
    benchmarkTarget: '≥ 96.0%',
    benchmarkValue: 96.0,
    unit: '%',
    strategicImportance: 'تخفيف التكدس داخل صالات المكاتب ودعم السحب النقدي على مدار 24/7.',
    recommendedAction: 'إدراج المكاتب الرئيسية والأولى غير المزودة بماكينة ATM في خطة التوريد العاجلة.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 0, displayValue: '0%', percentageAchievement: 0, status: 'warning', subtext: 'لا توجد مكاتب' };
      const withAtm = responses.filter(r => r.answers?.atm_status && r.answers.atm_status !== 'لا يوجد').length;
      const pct = Math.round((withAtm / responses.length) * 100);
      const status = pct >= 85 ? 'optimal' : pct >= 60 ? 'warning' : 'danger';
      return {
        actualValue: pct,
        displayValue: `${pct}%`,
        percentageAchievement: Math.min(100, Math.round((pct / 96) * 100)),
        status,
        subtext: `${withAtm} مكتب مزود بـ ATM من أصل ${responses.length}`,
      };
    },
  },
  {
    id: 'queue_system_efficiency',
    dimension: 'infrastructure',
    dimensionArabic: 'البنية التحتية والاتصالات',
    name: 'كفاءة وانتظام نظام نداء الانتظار الآلي (Q-System)',
    formula: '(المكاتب التي يعمل بها نظام النداء بكفاءة ÷ إجمالي المكاتب) × 100',
    benchmarkTarget: '100% في المكاتب الرئيسية والأولى',
    benchmarkValue: 100,
    unit: '%',
    strategicImportance: 'تنظيم تدفق المواطنين، منع التزاحم، وتوفير أزمنة تقديم الخدمة الفعلية.',
    recommendedAction: 'توجيه فرق الصيانة الفنية الفورية للشاشات وطابعات التذاكر المعطلة.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 0, displayValue: '0%', percentageAchievement: 0, status: 'warning', subtext: 'لا توجد بيانات' };
      const working = responses.filter(r => r.answers?.queue_system_status === 'يعمل بنجاح').length;
      const pct = Math.round((working / responses.length) * 100);
      const status = pct >= 80 ? 'optimal' : pct >= 50 ? 'warning' : 'danger';
      return {
        actualValue: pct,
        displayValue: `${pct}%`,
        percentageAchievement: pct,
        status,
        subtext: `${working} مكتب يعمل به النداء الآلي بنجاح`,
      };
    },
  },

  // 3. القوى البشرية والشبابيك
  {
    id: 'counter_utilization_rate',
    dimension: 'human_resources',
    dimensionArabic: 'القوى البشرية والشبابيك',
    name: 'نسبة تشغيل الشبابيك المجهزة (Window Utilization)',
    formula: '(إجمالي الشبابيك العاملة ÷ إجمالي الشبابيك المجهزة بالمكتب) × 100',
    benchmarkTarget: '≥ 85.0%',
    benchmarkValue: 85.0,
    unit: '%',
    strategicImportance: 'استغلال الأصول المكانية والتجهيزات المادية وسد العجز البشري في المكاتب الحيوية.',
    recommendedAction: 'سد العجز في الصرافين عبر التدوير الداخلي أو التعاقدات لتشغيل الشبابيك المغلقة.',
    calculate: (responses) => {
      let totalWindows = 0;
      let activeWindows = 0;

      responses.forEach(r => {
        totalWindows += Number(r.answers?.total_service_windows) || 0;
        activeWindows += Number(r.answers?.active_service_windows) || 0;
      });

      if (totalWindows === 0) return { actualValue: 0, displayValue: '0%', percentageAchievement: 0, status: 'warning', subtext: 'لا توجد شبابيك مجهزة' };
      const pct = Math.round((activeWindows / totalWindows) * 100);
      const status = pct >= 85 ? 'optimal' : pct >= 70 ? 'warning' : 'danger';
      return {
        actualValue: pct,
        displayValue: `${pct}%`,
        percentageAchievement: Math.min(100, Math.round((pct / 85) * 100)),
        status,
        subtext: `${activeWindows} شباك عامل من إجمالي ${totalWindows} شباك مجهز`,
      };
    },
  },
  {
    id: 'staff_daily_productivity',
    dimension: 'human_resources',
    dimensionArabic: 'القوى البشرية والشبابيك',
    name: 'معدل إنتاجية الموظف اليومية التقديرية',
    formula: 'المعاملات اليومية المقدرة ÷ عدد موظفي الشباك والصرافين',
    benchmarkTarget: '70 - 100 معاملة / موظف يومياً',
    benchmarkValue: 85,
    unit: 'معاملة / موظف',
    strategicImportance: 'تحقيق التوازن في عبء العمل بين الصرافين ومنع إجهاد الكوادر البشرية.',
    recommendedAction: 'إعادة توزيع القوى العاملة للمكاتب التي تتجاوز فيها الإنتاجية 110 معاملة/موظف لتفادي الأخطاء.',
    calculate: (responses) => {
      let totalEstDailyTx = 0;
      let totalStaff = 0;

      responses.forEach(r => {
        const staff = Number(r.answers?.counter_employees) || 1;
        totalStaff += staff;
        const vol = r.answers?.daily_customer_volume || '';
        if (vol.includes('600')) totalEstDailyTx += 550;
        else if (vol.includes('300')) totalEstDailyTx += 350;
        else if (vol.includes('100')) totalEstDailyTx += 180;
        else totalEstDailyTx += 75;
      });

      if (totalStaff === 0) return { actualValue: 0, displayValue: '—', percentageAchievement: 100, status: 'optimal', subtext: 'لا يوجد موظفين' };
      const prod = Math.round(totalEstDailyTx / totalStaff);
      const achievement = Math.min(100, Math.round((prod / 85) * 100));
      const status = prod >= 65 && prod <= 105 ? 'optimal' : prod < 65 ? 'warning' : 'danger';
      return {
        actualValue: prod,
        displayValue: `${prod} معاملة/صراف`,
        percentageAchievement: achievement,
        status,
        subtext: `إجمالي الصرافين المسجلين: ${totalStaff} موظف`,
      };
    },
  },

  // 4. المؤشرات المالية والشمول المالي
  {
    id: 'pension_window_load_index',
    dimension: 'financial',
    dimensionArabic: 'المؤشرات المالية والشمول المالي',
    name: 'مؤشر الكثافة التشغيلية لعمليات صرف المعاشات للشباك',
    formula: 'متوسط عمليات المعاشات الشهرية بالمكتب ÷ عدد شبابيك الخدمة العاملة',
    benchmarkTarget: '≤ 750 عملية / شباك شهرياً',
    benchmarkValue: 750,
    unit: 'عملية / شباك',
    strategicImportance: 'خدمة أصحاب المعاشات هي الشريحة الأكبر؛ يضمن هذا المؤشر توازن عبء العمل ومنع التكدس وتوفير السيولة بأيام الصرف.',
    recommendedAction: 'تخصيص شباك مسار سريع لكبار السن وتوجيه سيارات بريد متنقلة للمكاتب التي يتخطى فيها المؤشر 800 عملية/شباك.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 0, displayValue: '0', percentageAchievement: 100, status: 'optimal', subtext: 'لا توجد بيانات' };
      let totalPensions = 0;
      let totalActiveWindows = 0;

      responses.forEach(r => {
        totalPensions += Number(r.answers?.monthly_tx_pensions) || 0;
        totalActiveWindows += Number(r.answers?.active_service_windows) || 1;
      });

      if (totalActiveWindows === 0) return { actualValue: 0, displayValue: '—', percentageAchievement: 100, status: 'optimal', subtext: 'لا توجد شبابيك' };
      const ratio = Math.round(totalPensions / totalActiveWindows);
      const achievement = Math.max(0, Math.min(100, Math.round((750 / Math.max(ratio, 1)) * 100)));
      const status = ratio <= 750 ? 'optimal' : ratio <= 950 ? 'warning' : 'danger';
      return {
        actualValue: ratio,
        displayValue: `${ratio.toLocaleString('ar-EG')} عملية / شباك`,
        percentageAchievement: achievement,
        status,
        subtext: `إجمالي المعاشات: ${totalPensions.toLocaleString('ar-EG')} عملية عبر ${totalActiveWindows} شباك`,
      };
    },
  },
  {
    id: 'financial_inclusion_growth',
    dimension: 'financial',
    dimensionArabic: 'المؤشرات المالية والشمول المالي',
    name: 'معدل فتح الحسابات البريدية الجديدة (ذهبي / فضي / جاري)',
    formula: 'متوسط الحسابات الاستثمارية والجارية الجديدة المفتوحة شهرياً لكل مكتب',
    benchmarkTarget: '≥ 45 حساب جديد / مكتب شهرياً',
    benchmarkValue: 45,
    unit: 'حساب / مكتب',
    strategicImportance: 'توسيع قاعدة الشمول المالي وتنمية المدخرات البريدية ودعم الاقتصاد القومي.',
    recommendedAction: 'تنشيط الحملات الترويجية للحساب الذهبي والفضي في المناطق ذات القوة الشرائية المرتفعة.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 0, displayValue: '0', percentageAchievement: 0, status: 'warning', subtext: 'لا توجد بيانات' };
      const totalAccounts = responses.reduce((acc, r) => {
        const gold = Number(r.answers?.new_current_gold) || 0;
        const silver = Number(r.answers?.new_current_silver) || 0;
        const noInterest = Number(r.answers?.new_current_no_interest) || 0;
        return acc + gold + silver + noInterest;
      }, 0);

      const avg = Math.round(totalAccounts / responses.length);
      const achievement = Math.min(100, Math.round((avg / 45) * 100));
      const status = avg >= 40 ? 'optimal' : avg >= 20 ? 'warning' : 'danger';
      return {
        actualValue: avg,
        displayValue: `${avg} حساب / مكتب`,
        percentageAchievement: achievement,
        status,
        subtext: `إجمالي الحسابات المسجلة: ${totalAccounts.toLocaleString('ar-EG')}`,
      };
    },
  },
  {
    id: 'digital_pos_penetration',
    dimension: 'financial',
    dimensionArabic: 'المؤشرات المالية والشمول المالي',
    name: 'نسبة تفعيل ماكينات نقاط البيع والدفع الإلكتروني (POS)',
    formula: '(المكاتب المجهزة بماكينات POS تعمل ÷ إجمالي المكاتب) × 100',
    benchmarkTarget: '≥ 90.0% للمكاتب الرئيسية والفئات 1 و2',
    benchmarkValue: 90.0,
    unit: '%',
    strategicImportance: 'التحول نحو مجتمع لا نقدي (Cashless) وتسهيل سداد الفواتير والخدمات الحكومية.',
    recommendedAction: 'تزويد كافة الشبابيك بماكينات POS حديثة تدعم الدفع بالبطاقات الوطنية وميزة.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 0, displayValue: '0%', percentageAchievement: 0, status: 'warning', subtext: 'لا توجد بيانات' };
      const withPos = responses.filter(r => (Number(r.answers?.pos_machine_count) || 0) > 0).length;
      const pct = Math.round((withPos / responses.length) * 100);
      const status = pct >= 85 ? 'optimal' : pct >= 60 ? 'warning' : 'danger';
      return {
        actualValue: pct,
        displayValue: `${pct}%`,
        percentageAchievement: Math.min(100, Math.round((pct / 90) * 100)),
        status,
        subtext: `${withPos} مكتب مجهز بـ POS من أصل ${responses.length}`,
      };
    },
  },

  // 5. جودة الخدمة ورضا العملاء
  {
    id: 'avg_waiting_time_kpi',
    dimension: 'customer_quality',
    dimensionArabic: 'جودة الخدمة ورضا العملاء',
    name: 'متوسط زمن الانتظار المستهدف (AWT)',
    formula: 'متوسط زمن الانتظار بالدقائق من لحظة سحب التذكرة حتى استقبال الشباك',
    benchmarkTarget: '≤ 12.0 دقيقة في أوقات الذروة',
    benchmarkValue: 12.0,
    unit: 'دقيقة',
    strategicImportance: 'رفع معدل رضاء المتعاملين والارتقاء بالتصنيف المؤسسي للبريد المصري.',
    recommendedAction: 'إطلاق مسار سريع (Fast Track) لكبار السن والمعاملات الفورية في أوقات الذروة.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 10, displayValue: '10 دقائق', percentageAchievement: 100, status: 'optimal', subtext: 'لا توجد بيانات' };
      // Estimate AWT based on counter utilization and volume
      let totalWaitMins = 0;
      responses.forEach(r => {
        const windows = Number(r.answers?.active_service_windows) || 1;
        const vol = r.answers?.daily_customer_volume || '';
        let baseWait = 8;
        if (vol.includes('600')) baseWait += 8;
        else if (vol.includes('300')) baseWait += 4;
        if (windows < 3) baseWait += 4;
        totalWaitMins += baseWait;
      });

      const avgWait = Number((totalWaitMins / responses.length).toFixed(1));
      const achievement = Math.max(0, Math.min(100, Math.round((12.0 / Math.max(avgWait, 1)) * 100)));
      const status = avgWait <= 12.0 ? 'optimal' : avgWait <= 18.0 ? 'warning' : 'danger';
      return {
        actualValue: avgWait,
        displayValue: `${avgWait} دقيقة`,
        percentageAchievement: achievement,
        status,
        subtext: `المستهدف المعياري: أقل من 12 دقيقة`,
      };
    },
  },
  {
    id: 'customer_complaint_resolution_rate',
    dimension: 'customer_quality',
    dimensionArabic: 'جودة الخدمة ورضا العملاء',
    name: 'معدل معالجة الشكاوى والاستجابة الميدانية',
    formula: '(المكاتب الخالية من شكاوى التكدس وسوء الاتصال ÷ إجمالي المكاتب) × 100',
    benchmarkTarget: '≥ 95.0%',
    benchmarkValue: 95.0,
    unit: '%',
    strategicImportance: 'سرعة حل المعوقات الميدانية وبناء ثقة المواطنين في الخدمات البريدية.',
    recommendedAction: 'تفعيل المتابعة الدورية الفورية لشكاوى نقص السيولة النقدية وبطء السيستم.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 100, displayValue: '100%', percentageAchievement: 100, status: 'optimal', subtext: 'لا توجد بيانات' };
      const compliant = responses.filter(r => {
        const netWeak = r.answers?.weakness_network_coverage === 'نعم';
        const cashWeak = r.answers?.weakness_insufficient_cash === 'نعم';
        return !netWeak && !cashWeak;
      }).length;

      const pct = Math.round((compliant / responses.length) * 100);
      const status = pct >= 85 ? 'optimal' : pct >= 65 ? 'warning' : 'danger';
      return {
        actualValue: pct,
        displayValue: `${pct}%`,
        percentageAchievement: Math.min(100, Math.round((pct / 95) * 100)),
        status,
        subtext: `${compliant} مكتب بدون شكاوى شبكة أو نقص نقدية`,
      };
    },
  },

  // 6. التطوير واحتياجات التدريب
  {
    id: 'sales_training_readiness',
    dimension: 'training_dev',
    dimensionArabic: 'التطوير واحتياجات التدريب',
    name: 'مؤشر الجاهزية والاحتياج للتدريب البيعي والتسويقي',
    formula: '(المكاتب التي تلقت تدريباً بيعياً حديثاً ÷ إجمالي المكاتب المستهدفة) × 100',
    benchmarkTarget: '≥ 90.0% سنوياً',
    benchmarkValue: 90.0,
    unit: '%',
    strategicImportance: 'رفع مهارات الصرافين لبيع الخدمات المالية المضافة (B2B والطرود والتأمين).',
    recommendedAction: 'عقد دورات تدريبية مكثفة عبر منصة البريد التعليمية للمكاتب التي طلبت تدريباً عاجلاً.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 0, displayValue: '0%', percentageAchievement: 0, status: 'warning', subtext: 'لا توجد بيانات' };
      const urgentTraining = responses.filter(r => r.answers?.sales_training_need?.includes('عاجل')).length;
      const trainedPct = Math.round(((responses.length - urgentTraining) / responses.length) * 100);
      const status = trainedPct >= 80 ? 'optimal' : trainedPct >= 50 ? 'warning' : 'danger';
      return {
        actualValue: trainedPct,
        displayValue: `${trainedPct}%`,
        percentageAchievement: Math.min(100, Math.round((trainedPct / 90) * 100)),
        status,
        subtext: `${urgentTraining} مكتب بحاجة عاجلة لبرامج تدريب تسويقي`,
      };
    },
  },
  {
    id: 'engineering_maintenance_readiness',
    dimension: 'training_dev',
    dimensionArabic: 'التطوير واحتياجات التدريب',
    name: 'معدل الجاهزية الهندسية والسلامة الإنشائية للمباني',
    formula: '(المكاتب ذات الحالة الإنشائية الممتازة ÷ إجمالي المكاتب) × 100',
    benchmarkTarget: '≥ 92.0%',
    benchmarkValue: 92.0,
    unit: '%',
    strategicImportance: 'الحفاظ على الهوية البصرية المؤسسية للبريد المصري وسلامة الموظفين والمواطنين.',
    recommendedAction: 'إدراج المكاتب التي تحتاج ترميمات أو دهانات في خطة التطوير المعماري للهيئة.',
    calculate: (responses) => {
      if (responses.length === 0) return { actualValue: 0, displayValue: '0%', percentageAchievement: 0, status: 'warning', subtext: 'لا توجد بيانات' };
      const excellentBuildings = responses.filter(r => r.answers?.building_condition === 'ممتاز').length;
      const pct = Math.round((excellentBuildings / responses.length) * 100);
      const status = pct >= 80 ? 'optimal' : pct >= 55 ? 'warning' : 'danger';
      return {
        actualValue: pct,
        displayValue: `${pct}%`,
        percentageAchievement: Math.min(100, Math.round((pct / 92) * 100)),
        status,
        subtext: `${excellentBuildings} مكتب بحالة معمارية ممتازة`,
      };
    },
  },
];

interface KPIMetricsHubProps {
  onExportExcel?: () => void;
}

export const KPIMetricsHub: React.FC<KPIMetricsHubProps> = ({ onExportExcel }) => {
  const { authFetch, token } = useAdminAuth();
  const [responses, setResponses] = useState<SurveyResponseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDimension, setSelectedDimension] = useState<string>('all');
  const [selectedClass, setSelectedClass] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedKpiId, setExpandedKpiId] = useState<string | null>(null);

  // Fetch responses
  const fetchResponses = () => {
    setLoading(true);
    authFetch('/api/responses')
      .then(res => res.json())
      .then(data => {
        if (data.success && data.responses) {
          setResponses(data.responses);
        } else {
          setResponses([]);
        }
      })
      .catch(err => {
        console.error(err);
        setResponses([]);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchResponses();
  }, [token]);

  // Filter responses by office class if specified
  const filteredResponses = useMemo(() => {
    if (selectedClass === 'all') return responses;
    return responses.filter(r => r.office_class === selectedClass);
  }, [responses, selectedClass]);

  // Dimension list
  const dimensions = [
    { id: 'all', title: 'كافة المحاور الستة', icon: Layers, count: KPI_DEFINITIONS.length },
    { id: 'location', title: '1. الموقع والجغرافيا', icon: MapPin, count: 2 },
    { id: 'infrastructure', title: '2. البنية التحتية والاتصالات', icon: Wifi, count: 3 },
    { id: 'human_resources', title: '3. القوى البشرية والشبابيك', icon: Users, count: 2 },
    { id: 'financial', title: '4. المؤشرات المالية والشمول', icon: CreditCard, count: 2 },
    { id: 'customer_quality', title: '5. جودة الخدمة ورضا العملاء', icon: HeartHandshake, count: 2 },
    { id: 'training_dev', title: '6. التطوير والتدريب', icon: GraduationCap, count: 2 },
  ];

  // Filter KPI definitions based on dimension and search query
  const filteredKpis = useMemo(() => {
    return KPI_DEFINITIONS.filter(kpi => {
      const matchDim = selectedDimension === 'all' || kpi.dimension === selectedDimension;
      const matchQuery =
        !searchQuery.trim() ||
        kpi.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        kpi.dimensionArabic.toLowerCase().includes(searchQuery.toLowerCase()) ||
        kpi.formula.toLowerCase().includes(searchQuery.toLowerCase());
      return matchDim && matchQuery;
    });
  }, [selectedDimension, searchQuery]);

  // Overall KPI Health Score
  const healthStats = useMemo(() => {
    let totalScore = 0;
    let count = 0;
    let optimalCount = 0;
    let warningCount = 0;
    let dangerCount = 0;

    KPI_DEFINITIONS.forEach(kpi => {
      const result = kpi.calculate(filteredResponses);
      totalScore += result.percentageAchievement;
      count++;
      if (result.status === 'optimal') optimalCount++;
      else if (result.status === 'warning') warningCount++;
      else dangerCount++;
    });

    const avgScore = count > 0 ? Math.round(totalScore / count) : 0;
    return { avgScore, optimalCount, warningCount, dangerCount, totalKpis: count };
  }, [filteredResponses]);

  return (
    <div className="max-w-7xl mx-auto py-6 px-4 sm:px-6 lg:px-8 space-y-6 animate-in fade-in duration-200">
      {/* Top Banner Header */}
      <div className="bg-gradient-to-l from-emerald-950 via-emerald-900 to-stone-900 text-white p-5 sm:p-6 rounded-2xl shadow-lg border border-emerald-800 relative overflow-hidden">
        <div className="absolute top-0 left-0 -mt-10 -ml-10 w-48 h-48 bg-amber-400/10 rounded-full blur-3xl pointer-events-none" />
        <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <EgyptPostLogo size="lg" className="shadow-md" />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-xl font-black tracking-tight text-white">
                  منظومة مؤشرات الأداء التشغيلية والمعيارية (KPIs & Standards)
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-3xs font-extrabold bg-amber-400 text-emerald-950 shadow-2xs">
                  معتمد من الهيئة
                </span>
              </div>
              <p className="text-xs text-emerald-200 mt-1">
                المصفوفة القياسية لمتابعة مؤشرات أداء الـ 4,700 مكتب بريدي مقسمة عبر المحاور التشغيلية الستة
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={fetchResponses}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-emerald-800/80 hover:bg-emerald-800 rounded-xl transition-colors border border-emerald-700 shadow-2xs"
              title="تحديث البيانات فورياً"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>تحديث المؤشرات</span>
            </button>

            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-emerald-950 bg-amber-400 hover:bg-amber-300 rounded-xl transition-colors shadow-sm"
              title="طباعة التقرير المؤسسي للمؤشرات"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>طباعة تقرير KPIs</span>
            </button>
          </div>
        </div>
      </div>

      {/* KPI System Health & Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Overall KPI Compliance Score */}
        <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-600">المؤشر العام لجاهزية المنظومة</span>
            <TrendingUp className="w-4 h-4 text-emerald-700" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-emerald-900 tabular-nums">
              {healthStats.avgScore}%
            </span>
            <span className="text-2xs font-bold text-stone-500">نسبة تحقيق المستهدفات</span>
          </div>
          <div className="mt-2 w-full bg-stone-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-500 ${
                healthStats.avgScore >= 85 ? 'bg-emerald-600' : healthStats.avgScore >= 70 ? 'bg-amber-500' : 'bg-red-500'
              }`}
              style={{ width: `${Math.min(100, healthStats.avgScore)}%` }}
            />
          </div>
        </div>

        {/* Optimal KPIs */}
        <div className="bg-white border border-emerald-200 rounded-xl p-4 shadow-2xs bg-gradient-to-br from-white to-emerald-50/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-emerald-900">مؤشرات مطابقة للمستهدف المعياري</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-emerald-800 tabular-nums">
              {healthStats.optimalCount}
            </span>
            <span className="text-xs font-bold text-emerald-700">مؤشرات ممتازة (Optimal)</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            تحقق المستهدف المؤسسي بالكامل
          </div>
        </div>

        {/* Warning KPIs */}
        <div className="bg-white border border-amber-200 rounded-xl p-4 shadow-2xs bg-gradient-to-br from-white to-amber-50/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-900">مؤشرات تتطلب متابعة وتحسين</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-amber-800 tabular-nums">
              {healthStats.warningCount}
            </span>
            <span className="text-xs font-bold text-amber-700">مؤشرات قريبة من المستهدف</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            تتطلب تدخلات تشغيلية مرحلية
          </div>
        </div>

        {/* Danger KPIs */}
        <div className="bg-white border border-red-200 rounded-xl p-4 shadow-2xs bg-gradient-to-br from-white to-red-50/30">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-red-900">مؤشرات حرجة دون المستهدف</span>
            <ShieldAlert className="w-4 h-4 text-red-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-3xl font-black font-mono text-red-800 tabular-nums">
              {healthStats.dangerCount}
            </span>
            <span className="text-xs font-bold text-red-700">مؤشرات بحاجة لتدخل عاجل</span>
          </div>
          <div className="mt-2 text-2xs text-stone-500">
            تستوجب خطة عمل وتخصيص موارد
          </div>
        </div>
      </div>

      {/* Filter Toolbar & Search */}
      <div className="bg-white border border-stone-200 rounded-xl p-4 shadow-2xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1 min-w-[240px]">
            <Search className="w-4 h-4 text-stone-400 absolute right-3 top-2.5" />
            <input
              type="text"
              placeholder="ابحث باسم المؤشر، المحور، أو معادلة القياس..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full pr-9 pl-3 py-2 text-xs border rounded-lg bg-stone-50/50 focus:bg-white focus:ring-2 focus:ring-emerald-700/20"
            />
          </div>

          {/* Office Class Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-stone-600">فئة المكتب:</span>
            <select
              value={selectedClass}
              onChange={e => setSelectedClass(e.target.value)}
              className="px-3 py-2 text-xs border rounded-lg bg-white font-medium focus:ring-2 focus:ring-emerald-700/20"
            >
              <option value="all">جميع فئات المكاتب الرسمية</option>
              <option value="رئيسي">مكاتب رئيسية</option>
              <option value="فئة أولى">فئة أولى</option>
              <option value="فئة ثانية">فئة ثانية</option>
              <option value="فئة ثالثة">فئة ثالثة</option>
              <option value="كشك بريدي">أكشاك بريدية</option>
              <option value="سيارة بريد متنقلة">سيارات بريد متنقلة</option>
            </select>
          </div>
        </div>

        {/* Dimension Tabs */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-stone-100">
          {dimensions.map(dim => {
            const Icon = dim.icon;
            const isSelected = selectedDimension === dim.id;
            return (
              <button
                key={dim.id}
                onClick={() => setSelectedDimension(dim.id)}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  isSelected
                    ? 'bg-emerald-800 text-amber-300 shadow-xs ring-1 ring-emerald-900'
                    : 'text-stone-600 hover:text-emerald-950 hover:bg-stone-100 bg-stone-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{dim.title}</span>
                <span
                  className={`text-3xs px-1.5 py-0.2 rounded-full font-mono ${
                    isSelected ? 'bg-amber-400 text-emerald-950' : 'bg-stone-200 text-stone-600'
                  }`}
                >
                  {dim.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* KPI Matrix Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredKpis.map(kpi => {
          const calc = kpi.calculate(filteredResponses, selectedClass);
          const isExpanded = expandedKpiId === kpi.id;

          let badgeColor = 'bg-emerald-100 text-emerald-900 border-emerald-300';
          let statusLabel = '🟢 ممتاز (مطابق للمستهدف)';
          if (calc.status === 'warning') {
            badgeColor = 'bg-amber-100 text-amber-900 border-amber-300';
            statusLabel = '🟡 يحتاج متابعة';
          } else if (calc.status === 'danger') {
            badgeColor = 'bg-red-100 text-red-900 border-red-300';
            statusLabel = '🔴 دون المستهدف (حرج)';
          }

          return (
            <div
              key={kpi.id}
              className="bg-white border border-stone-200/90 rounded-xl p-5 shadow-2xs hover:shadow-sm transition-all space-y-4"
            >
              {/* Card Header */}
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="px-2 py-0.5 rounded text-3xs font-extrabold bg-stone-100 text-stone-700 border border-stone-200">
                      {kpi.dimensionArabic}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-3xs font-extrabold border ${badgeColor}`}>
                      {statusLabel}
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-emerald-950 leading-snug">
                    {kpi.name}
                  </h3>
                </div>

                <div className="text-left shrink-0">
                  <div className="text-xl font-black font-mono text-emerald-900 tabular-nums">
                    {calc.displayValue}
                  </div>
                  <div className="text-3xs font-semibold text-stone-500">
                    المستهدف: {kpi.benchmarkTarget}
                  </div>
                </div>
              </div>

              {/* Progress Achievement Bar */}
              <div className="space-y-1">
                <div className="flex justify-between text-2xs font-semibold">
                  <span className="text-stone-500">نسبة تحقيق المستهدف المعياري:</span>
                  <span className="font-mono font-bold text-stone-900">{calc.percentageAchievement}%</span>
                </div>
                <div className="w-full bg-stone-100 rounded-full h-2 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-500 ${
                      calc.status === 'optimal'
                        ? 'bg-emerald-600'
                        : calc.status === 'warning'
                        ? 'bg-amber-500'
                        : 'bg-red-500'
                    }`}
                    style={{ width: `${Math.min(100, calc.percentageAchievement)}%` }}
                  />
                </div>
                <div className="text-3xs text-stone-500 text-left pt-0.5 font-sans">
                  {calc.subtext}
                </div>
              </div>

              {/* Formula & Strategic Value */}
              <div className="bg-stone-50/80 p-3 rounded-lg border border-stone-200 text-2xs space-y-1.5">
                <div className="flex items-start gap-2">
                  <span className="text-stone-500 font-bold shrink-0">معادلة القياس:</span>
                  <span className="font-mono text-stone-800">{kpi.formula}</span>
                </div>
                <div className="flex items-start gap-2">
                  <span className="text-emerald-900 font-bold shrink-0">الأهمية الاستراتيجية:</span>
                  <span className="text-stone-700">{kpi.strategicImportance}</span>
                </div>
              </div>

              {/* Expandable Action Recommendation */}
              <div>
                <button
                  type="button"
                  onClick={() => setExpandedKpiId(isExpanded ? null : kpi.id)}
                  className="w-full flex items-center justify-between text-2xs font-bold text-emerald-800 hover:text-emerald-950 p-1.5 hover:bg-emerald-50/50 rounded transition-colors"
                >
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                    <span>التوصية والإجراء التشغيلي المقترح</span>
                  </span>
                  {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                </button>

                {isExpanded && (
                  <div className="mt-2 p-3 bg-emerald-950 text-white rounded-lg text-2xs space-y-1.5 animate-in fade-in duration-150">
                    <div className="font-bold text-amber-300 flex items-center gap-1.5">
                      <Info className="w-3.5 h-3.5 text-amber-300" />
                      <span>خطة العمل الميدانية المقترحة للمكتب:</span>
                    </div>
                    <p className="text-emerald-100 leading-relaxed font-sans">
                      {kpi.recommendedAction}
                    </p>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
