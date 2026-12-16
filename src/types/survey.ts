export type OfficeOperationalStatus = 'نشط' | 'تحت الصيانة' | 'مغلق مؤقتاً';

export interface PostOffice {
  id: string;
  office_code: string;
  office_name: string;
  postal_code: string;
  postal_sector: string;
  postal_area: string;
  governorate_district: string;
  office_manager_name: string;
  manager_mobile: string;
  office_internal_number?: string;
  google_maps_url?: string;
  office_detailed_address?: string;
  office_class: 'رئيسي' | 'فئة أولى' | 'فئة ثانية' | 'فئة ثالثة' | 'كشك بريدي' | 'سيارة بريد متنقلة' | 'مكاتب بالنوادي' | 'مكاتب بالجامعات' | string;
  office_building_type: 'مبنى منفصل' | 'داخل مبنى سكني' | 'داخل مبنى إداري' | 'داخل مجمع خدمي' | string;
  operational_status?: OfficeOperationalStatus | string;
  created_at: string;
  updated_at: string;
}

export interface PeakDayRecord {
  day: string;
  reason: string;
}

export interface SurveyData {
  // Section 1: Basic Office Data
  office_code: string;
  office_name: string;
  postal_code: string;
  postal_sector: string;
  postal_area: string;
  governorate_district: string;
  office_manager_name: string;
  manager_mobile: string;
  office_internal_number: string;
  office_class: string;
  office_building_type: string;
  operational_status: OfficeOperationalStatus | string;

  // Section 2: Geographical Location & Surrounding Environment
  office_detailed_address: string;
  google_maps_url: string;
  nearest_post_office_distance_km: number | null;
  nearest_post_office_distance_known: boolean;
  surrounding_area_types: string[];
  commercial_environment: string[];
  landmark_1: string;
  landmark_2: string;
  landmark_3: string;

  // Section 3: Demographic Analysis & Customer Behavior
  customer_segment_ranks: string[]; // 7 ranked segments
  daily_customer_volume: string;
  customer_economic_level: string;
  top_services_ranked: string[]; // 3 ranked services

  // Section 4: Infrastructure & Operations
  total_service_windows: number;
  active_service_windows: number;
  counter_employees: number;
  reviewers: number;
  postal_workers: number; // عمال بريد
  contract_workers: number; // عمال تعاقد شركة
  customer_service_employee: 'يوجد' | 'لا يوجد';
  queue_system_status: 'يعمل بنجاح' | 'معطل' | 'غير متاح';
  air_conditioning_status: 'ممتازة' | 'متوسطة' | 'لا يوجد';
  atm_status: 'يوجد داخل المكتب' | 'يوجد خارج المكتب' | 'لا يوجد';
  internal_advertising_signage: 'يوجد' | 'لا يوجد';
  office_ownership: 'ملك للهيئة' | 'إيجار' | 'حق انتفاع' | 'تبرع';
  office_area_sqm: number;
  customer_hall_area_sqm: number;
  staff_area_sqm: number;
  accessibility_ramp: 'يوجد' | 'لا يوجد';
  building_condition: 'ممتاز' | 'يحتاج دهانات' | 'يحتاج ترميم شامل';
  security_cameras: 'متوفر وتعمل' | 'متوفر ومعطلة' | 'غير متوفر';
  fire_fighting_system: 'متوفر وتعمل' | 'متوفر وتتطلب صيانة' | 'غير متوفر';
  equipped_safe: 'متوفر ومجهزة' | 'متوفر وغير مجهزة' | 'غير متوفر';
  power_water_stability: 'مستقرة تماماً' | 'انقطاعات متكررة' | 'غير مستقرة';
  emergency_generator: 'متوفر ويعمل' | 'متوفر ومعطل' | 'غير متوفر';

  // Section 5 (Tech): Technology & Networks
  network_connection_type: 'ألياف ضوئية Fiber' | 'خطوط نحاسية' | 'شريحة 4G' | '5G' | string;
  monthly_system_downtime_hours: number;
  working_computers: number;
  nonworking_computers: number;
  printer_count: number;
  barcode_scanner_count: number;
  pos_machine_count: number;

  // Section 6: Financial, Operations & Competitiveness
  peak_hours_from: string;
  peak_hours_to: string;
  peak_days: [PeakDayRecord, PeakDayRecord, PeakDayRecord];
  nearby_competitors_exist: 'نعم' | 'لا';
  nearby_competitors_details: string[];
  nearby_competitors_other?: string;
  weakness_network_coverage: 'نعم' | 'لا';
  weakness_insufficient_cash: 'نعم' | 'لا';
  weakness_low_service_demand: 'نعم' | 'لا';
  weak_services: string[]; // up to 5 services

  // Section 7: Financial Inclusion
  new_current_gold: number;
  new_current_silver: number;
  new_current_day_by_day: number;
  new_current_no_interest: number;
  new_regular_savings_accounts_monthly: number;
  new_super_savings_accounts_monthly: number;
  new_meza_pension_cards_monthly: number;
  new_easypay_cards_monthly: number;
  monthly_tx_regular_savings: number;
  monthly_tx_super_savings: number;
  monthly_tx_current_silver: number;
  monthly_tx_current_gold: number;
  monthly_tx_current_day_by_day: number;
  monthly_tx_current_no_interest: number;
  monthly_tx_pensions: number;
  daily_peak_pension_tx?: number;
  monthly_tx_instant_remittances: number;
  monthly_tx_gov_services: number;
  monthly_tx_express_mail: number;
  monthly_tx_parcels: number;
  monthly_tx_easybox: number;

  // Section 8: Customer Satisfaction & Complaints
  monthly_complaints_count: number;
  complaint_causes: string[];
  complaint_cause_other: string;
  customer_feedback_measurement: 'يوجد' | 'لا يوجد';

  // Section 9: Local Competitive Advantage
  local_competitive_advantage: string;
  estimated_market_share: 'أقل من 25%' | '25%–50%' | 'أكثر من 50%' | string;
  upsell_opportunity: string;

  // Section 10: Promotion & Marketing
  service_brochures_available: 'يوجد' | 'لا يوجد';
  interactive_promotional_screens: 'يوجد' | 'لا يوجد';
  signage_clarity: 'واضحة وممتازة' | 'متوسطة الوضوح' | 'غير واضحة / متهالكة وتحتاج تجديد';

  // Section 11: Marketing Training
  sales_training_need: 'نعم، بشكل عاجل' | 'متوسط' | 'لا، الفريق مؤهل تماماً';

  // Section 12: B2B Partnerships
  field_visits_last_6_months: 'نعم' | 'لا';
  field_visits_count: number;
  no_field_visits_reason: string;
  b2b_agreements_count: number;
  agreement_examples: [string, string, string];

  // Section 13: Manager Suggestions
  urgent_requirements?: [string, string, string];
  urgent_requirement_1?: string;
  urgent_requirement_2?: string;
  urgent_requirement_3?: string;

  // Section 14: Sign-off & Confirmation
  final_manager_name: string;
  submission_date: string;
  official_acknowledgment: boolean;
}

export interface SurveyResponseRecord {
  id: string; // internal UUID
  response_id: string; // Human readable tracking ID e.g. EGP-2026-0042
  office_id: string;
  office_code: string;
  office_name: string;
  governorate: string;
  postal_sector: string;
  postal_area: string;
  office_class: string;
  operational_status?: OfficeOperationalStatus | string;
  manager_name: string;
  manager_mobile: string;
  started_at: string;
  submitted_at: string | null;
  status: 'draft' | 'completed';
  completion_duration_minutes: number;
  answers: SurveyData;
  created_at: string;
  updated_at: string;
}

export interface DashboardStats {
  total_offices: number;
  total_responses: number;
  completed_responses: number;
  draft_responses: number;
  non_responding_offices: number;
  completion_rate_percentage: number;
  responses_by_governorate: { governorate: string; count: number }[];
  responses_by_sector: { sector: string; count: number }[];
  responses_by_class: { office_class: string; count: number }[];
  responses_by_operational_status?: { status: string; count: number }[];
  distance_distribution: { range: string; count: number }[];
  avg_distance_km: number | null;
  customer_volume_distribution: { volume: string; count: number }[];
  top_complaints: { cause: string; count: number }[];
  top_demanded_services: { service: string; count: number }[];
  top_competitive_advantages: { advantage: string; count: number }[];
  pension_stats?: {
    total_monthly_pensions: number;
    avg_monthly_pensions_per_office: number;
    pension_heavy_offices: number;
    pct_pension_heavy: number;
  };
  operational_indicators: {
    avg_downtime_hours: number;
    pct_working_queue: number;
    pct_has_atm: number;
    pct_fiber_connected: number;
    pct_sales_training_urgent: number;
  };
}

export interface DataDictionaryEntry {
  variable: string;
  arabic_question: string;
  section: string;
  data_type: string;
  input_type: string;
  required: boolean;
  validation: string;
}

export interface OperationalAlertRecord {
  id: string;
  created_at: string;
  title: string;
  type: 'below_average_pensions' | 'single_office_pension' | 'custom_operational';
  target_office_codes: string[];
  total_offices_affected: number;
  average_threshold: number;
  message_template: string;
  dispatched_by: string;
  channels: ('sms' | 'internal_system' | 'email')[];
  status: 'dispatched' | 'completed';
  sample_offices?: {
    code: string;
    name: string;
    governorate: string;
    pension_tx: number;
    manager_name: string;
    manager_mobile: string;
    deficit: number;
  }[];
}

