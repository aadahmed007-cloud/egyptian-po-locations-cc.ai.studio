import { SurveyResponseRecord, SurveyData } from '../types/survey';

export type OfficeOperationalStatus = 'operational' | 'requires_attention' | 'under_maintenance';

export interface OfficeStatusDetails {
  status: OfficeOperationalStatus;
  label: string;
  color: string;
  badgeBg: string;
  badgeBorder: string;
  badgeText: string;
  iconSymbol: string;
  badgeDotColor: string;
  reasons: string[];
}

/**
 * Evaluates the operational and structural status of a post office
 * based on building condition, queue system, air conditioning, downtime, and utilities.
 */
export function evaluateOfficeStatus(record: SurveyResponseRecord): OfficeStatusDetails {
  const answers: Partial<SurveyData> = record.answers || {};
  const reasons: string[] = [];

  const buildingCondition = answers.building_condition;
  const downtimeHours = answers.monthly_system_downtime_hours ?? 0;
  const queueStatus = answers.queue_system_status;
  const powerWater = answers.power_water_stability;
  const nonworkingComputers = answers.nonworking_computers ?? 0;
  const acStatus = answers.air_conditioning_status;
  const securityCameras = answers.security_cameras;

  // 1. Critical / Under Maintenance (Red)
  const isSevereRestoration = buildingCondition === 'يحتاج ترميم شامل';
  const isHighDowntime = downtimeHours >= 7;
  const isQueueBrokenAndPowerBad = queueStatus === 'معطل' && powerWater === 'غير مستقرة';

  if (isSevereRestoration) {
    reasons.push('المبنى بحاجة إلى ترميم شامل وتأهيل إنشائي');
  }
  if (isHighDowntime) {
    reasons.push(`توقف متكرر للأنظمة والشبكة (${downtimeHours} ساعة شهرياً)`);
  }
  if (isQueueBrokenAndPowerBad) {
    reasons.push('تعطل نظام النداء الآلي مع عدم استقرار المرافق');
  }

  if (isSevereRestoration || (isHighDowntime && queueStatus === 'معطل')) {
    return {
      status: 'under_maintenance',
      label: 'قيد الصيانة والترميم',
      color: '#dc2626', // Red
      badgeBg: 'bg-red-50',
      badgeBorder: 'border-red-200',
      badgeText: 'text-red-800',
      badgeDotColor: '#ef4444',
      iconSymbol: '🔴',
      reasons: reasons.length > 0 ? reasons : ['يحتاج إلى أعمال صيانة وترميم شاملة'],
    };
  }

  // 2. Requires Attention (Yellow / Amber)
  const needsPaint = buildingCondition === 'يحتاج دهانات';
  const isQueueDown = queueStatus === 'معطل' || queueStatus === 'غير متاح';
  const moderateDowntime = downtimeHours >= 3;
  const hasBrokenComputers = nonworkingComputers > 0;
  const noAC = acStatus === 'لا يوجد';
  const cameraDown = securityCameras === 'متوفر ومعطلة' || securityCameras === 'غير متوفر';
  const powerFluctuations = powerWater === 'انقطاعات متكررة';

  if (needsPaint) reasons.push('المبنى بحاجة لتجديد الدهانات والواجهة');
  if (isQueueDown && queueStatus === 'معطل') reasons.push('نظام النداء الآلي معطل');
  if (moderateDowntime) reasons.push(`معدل توقف ملحوظ (${downtimeHours} ساعة شهرياً)`);
  if (hasBrokenComputers) reasons.push(`يوجد ${nonworkingComputers} حاسب آلي معطل`);
  if (noAC) reasons.push('صالة العملاء تفتقر لنظام تكييف');
  if (cameraDown) reasons.push('كاميرات المراقبة بحاجة إلى صيانة');
  if (powerFluctuations) reasons.push('انقطاعات متكررة في التيار والخدمات');

  if (needsPaint || isQueueDown || moderateDowntime || hasBrokenComputers || noAC || cameraDown || powerFluctuations) {
    return {
      status: 'requires_attention',
      label: 'يتطلب اهتمام ومتابعة',
      color: '#d97706', // Amber/Yellow
      badgeBg: 'bg-amber-50',
      badgeBorder: 'border-amber-200',
      badgeText: 'text-amber-800',
      badgeDotColor: '#f59e0b',
      iconSymbol: '🟡',
      reasons: reasons.length > 0 ? reasons : ['يحتاج إلى تحسينات في الخدمات والتجهيزات'],
    };
  }

  // 3. Operational (Green)
  return {
    status: 'operational',
    label: 'يعمل بكفاءة وجاهزية',
    color: '#059669', // Emerald/Green
    badgeBg: 'bg-emerald-50',
    badgeBorder: 'border-emerald-200',
    badgeText: 'text-emerald-800',
    badgeDotColor: '#10b981',
    iconSymbol: '🟢',
    reasons: ['حالة المبنى ممتازة وجميع التجهيزات تعمل بانتظام'],
  };
}
