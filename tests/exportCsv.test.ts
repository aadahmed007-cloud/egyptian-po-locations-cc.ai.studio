import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../server/db';
import { SurveyResponseRecord } from '../src/types/survey';

test('exportToCsvString preserves Arabic UTF-8 and sanitizes formula triggers', () => {
  const mockRecord: SurveyResponseRecord = {
    id: 'test-resp-001',
    response_id: 'EGP-PO-11511-9999',
    office_id: 'test-off-001',
    office_code: 'TEST-CSV-01',
    office_name: '=SUM(1+1) مكتب بريد العتبة التجريبي',
    governorate: '+القاهرة',
    postal_sector: '@قطاع القاهرة',
    postal_area: '-منطقة وسط',
    office_class: '\tفئة أولى',
    operational_status: 'نشط',
    manager_name: 'أحمد "المدير" علي, مدير المكتب',
    manager_mobile: '01012345678',
    started_at: '2026-10-02T00:00:00.000Z',
    submitted_at: '2026-10-02T00:00:00.000Z',
    status: 'completed',
    completion_duration_minutes: 20,
    answers: {
      office_code: 'TEST-CSV-01',
      office_name: '=SUM(1+1) مكتب بريد العتبة التجريبي',
      postal_code: '11511',
      postal_sector: '@قطاع القاهرة',
      postal_area: '-منطقة وسط',
      governorate_district: '+القاهرة',
      office_manager_name: 'أحمد "المدير" علي, مدير المكتب',
      manager_mobile: '01012345678',
      office_internal_number: '101',
      office_class: '\tفئة أولى',
      office_building_type: 'مبنى منفصل',
      operational_status: 'نشط',
      office_detailed_address: 'شارع الهيئة, عمارة "أ"\nالدور الأرضي',
      google_maps_url: 'https://maps.google.com/?q=30,31',
      nearest_post_office_distance_km: 2.5,
      nearest_post_office_distance_known: false,
      surrounding_area_types: ['تجاري'],
      commercial_environment: ['أسواق'],
      landmark_1: 'ميدان العتبة',
      landmark_2: '',
      landmark_3: '',
      customer_segment_ranks: [],
      daily_customer_volume: 'أكثر من 600',
      customer_economic_level: 'متوسط',
      top_services_ranked: [],
      total_service_windows: 10,
      active_service_windows: 8,
      counter_employees: 8,
      reviewers: 2,
      postal_workers: 4,
      contract_workers: 2,
      customer_service_employee: 'يوجد',
      queue_system_status: 'يعمل بنجاح',
      air_conditioning_status: 'ممتازة',
      atm_status: 'يوجد داخل المكتب',
      internal_advertising_signage: 'يوجد',
      office_ownership: 'ملك للهيئة',
      office_area_sqm: 250,
      customer_hall_area_sqm: 100,
      staff_area_sqm: 150,
      accessibility_ramp: 'يوجد',
      building_condition: 'ممتاز',
      security_cameras: 'متوفر وتعمل',
      fire_fighting_system: 'متوفر وتعمل',
      equipped_safe: 'متوفر ومجهزة',
      power_water_stability: 'مستقرة تماماً',
      emergency_generator: 'متوفر ويعمل',
      network_connection_type: 'فايبر',
      monthly_system_downtime_hours: 0,
      working_computers: 10,
      nonworking_computers: 0,
      printer_count: 5,
      barcode_scanner_count: 8,
      pos_machine_count: 4,
      peak_hours_from: '09:00',
      peak_hours_to: '14:00',
      peak_days: [{ day: 'الأحد', reason: 'معاشات' }, { day: 'الإثنين', reason: 'معاشات' }, { day: 'الثلاثاء', reason: 'معاشات' }],
      nearby_competitors_exist: 'لا',
      nearby_competitors_details: [],
      weakness_network_coverage: 'لا',
      weakness_insufficient_cash: 'لا',
      weakness_low_service_demand: 'لا',
      weak_services: [],
      new_current_gold: 10,
      new_current_silver: 20,
      new_current_day_by_day: 5,
      new_current_no_interest: 5,
      new_regular_savings_accounts_monthly: 50,
      new_super_savings_accounts_monthly: 25,
      new_meza_pension_cards_monthly: 100,
      new_easypay_cards_monthly: 40,
      monthly_tx_regular_savings: 500,
      monthly_tx_super_savings: 200,
      monthly_tx_current_silver: 150,
      monthly_tx_current_gold: 80,
      monthly_tx_current_day_by_day: 30,
      monthly_tx_current_no_interest: 40,
      monthly_tx_pensions: 3200,
      monthly_tx_instant_remittances: 450,
      monthly_tx_gov_services: 600,
      monthly_tx_express_mail: 80,
      monthly_tx_parcels: 40,
      monthly_tx_easybox: 10,
      monthly_complaints_count: 2,
      complaint_causes: [],
      complaint_cause_other: '',
      customer_feedback_measurement: 'يوجد',
      local_competitive_advantage: 'موقع استراتيجي',
      estimated_market_share: 'أكثر من 50%',
      upsell_opportunity: 'بطاقات ميزة',
      service_brochures_available: 'يوجد',
      interactive_promotional_screens: 'يوجد',
      signage_clarity: 'واضحة وممتازة',
      sales_training_need: 'متوسط',
      field_visits_last_6_months: 'نعم',
      field_visits_count: 4,
      no_field_visits_reason: '',
      final_manager_name: 'أحمد علي',
    } as any,
    created_at: '2026-10-02T00:00:00.000Z',
    updated_at: '2026-10-02T00:00:00.000Z',
  };

  const csv = db.exportToCsvString([mockRecord]);

  // 1. Verify UTF-8 BOM
  assert.ok(csv.startsWith('\uFEFF'), 'CSV must start with UTF-8 BOM for Excel Arabic compatibility');

  // 2. Verify Arabic text preserved
  assert.ok(csv.includes('مكتب بريد العتبة التجريبي'), 'Arabic text should be preserved');

  // 3. Verify Formula triggers sanitized with leading single quote (')
  // Value starting with '=' should be prepended with "'" -> "'=SUM(1+1)..."
  assert.ok(csv.includes(`"'=SUM(1+1)`), 'Value starting with "=" must be sanitized with leading apostrophe');

  // Value starting with '+' should be prepended with "'" -> "'+القاهرة"
  assert.ok(csv.includes(`"'+القاهرة"`), 'Value starting with "+" must be sanitized with leading apostrophe');

  // Value starting with '@' should be prepended with "'" -> "'@قطاع القاهرة"
  assert.ok(csv.includes(`"'@قطاع القاهرة"`), 'Value starting with "@" must be sanitized with leading apostrophe');

  // Value starting with '-' should be prepended with "'" -> "'-منطقة وسط"
  assert.ok(csv.includes(`"'-منطقة وسط"`), 'Value starting with "-" must be sanitized with leading apostrophe');

  // Value starting with tab '\t' should be prepended with "'" -> "'\tفئة أولى"
  assert.ok(csv.includes(`"'\tفئة أولى"`), 'Value starting with tab must be sanitized with leading apostrophe');

  // 4. Verify quotes correctly escaped
  assert.ok(csv.includes('أحمد ""المدير"" علي'), 'Double quotes must be escaped as double-quotes');
});
