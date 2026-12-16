import { test } from 'node:test';
import assert from 'node:assert/strict';
import { db } from '../server/db';
import { SurveyData } from '../src/types/survey';

test('submitSurvey integration: valid submission succeeds and duplicate submission is rejected', () => {
  const uniqueCode = `TEST-${Date.now()}`;

  const validAnswers: Partial<SurveyData> = {
    office_code: uniqueCode,
    office_name: 'مكتب بريد الاختبار الآلي',
    postal_code: '99887',
    postal_sector: 'قطاع بريد القاهرة الكبرى',
    postal_area: 'منطقة بريد وسط وغرب القاهرة',
    governorate_district: 'القاهرة',
    office_manager_name: 'محمد عبد الله',
    manager_mobile: '01099887766',
    office_internal_number: '555',
    office_class: 'فئة أولى',
    office_building_type: 'مبنى منفصل',
    operational_status: 'نشط',
    office_detailed_address: 'شارع الجمهورية',
    google_maps_url: 'https://maps.google.com/?q=30.05,31.25',
    nearest_post_office_distance_km: 1.2,
    nearest_post_office_distance_known: false,
    monthly_tx_pensions: 2500,
    total_service_windows: 6,
    active_service_windows: 5,
  };

  // 1. Initial valid submission must succeed
  const initialResult = db.submitSurvey(validAnswers as SurveyData, {
    office_code: uniqueCode,
    office_name: 'مكتب بريد الاختبار الآلي',
  });

  assert.equal(initialResult.success, true, 'Initial survey submission must succeed');
  assert.ok(initialResult.record, 'Survey response record must be generated');
  assert.equal(initialResult.record?.status, 'completed');
  assert.equal(initialResult.record?.office_code, uniqueCode);
  assert.ok(initialResult.record?.response_id?.startsWith('EGP-PO-'), 'Response ID must match format');

  // Verify office was properly upserted in the database
  const savedOffice = db.getOfficeByCode(uniqueCode);
  assert.ok(savedOffice, 'Office must exist in database after submission');
  assert.equal(savedOffice?.office_code, uniqueCode);
  assert.equal(savedOffice?.office_name, 'مكتب بريد الاختبار الآلي');

  // 2. Duplicate submission with the same office code must be rejected
  const duplicateResult = db.submitSurvey(validAnswers as SurveyData, {
    office_code: uniqueCode,
    office_name: 'محاولة إرسال مكررة',
  });

  assert.equal(duplicateResult.success, false, 'Duplicate survey submission must be rejected');
  assert.ok(duplicateResult.error?.includes('تم استلام واعتماد الاستبيان لهذا المكتب مسبقاً'), 'Error message must inform about duplicate submission');

  // 3. Rejection of submission with empty office code
  const emptyCodeResult = db.submitSurvey({} as SurveyData, {});
  assert.equal(emptyCodeResult.success, false, 'Empty office code submission must be rejected');
});
