import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import * as XLSX from 'xlsx';
import { PostOffice, SurveyData, SurveyResponseRecord, DashboardStats, OperationalAlertRecord } from '../src/types/survey';
import { DATA_DICTIONARY } from '../src/data/dictionary';
import { generate1000OfficesAndResponses } from './generate1000Offices';

interface DatabaseSchema {
  offices: PostOffice[];
  responses: SurveyResponseRecord[];
  alerts?: OperationalAlertRecord[];
}

const DB_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.resolve(DB_DIR, 'database.json');

class DatabaseEngine {
  private data: DatabaseSchema = {
    offices: [],
    responses: [],
  };
  private isInitialized = false;

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (!fs.existsSync(DB_DIR)) {
        fs.mkdirSync(DB_DIR, { recursive: true });
      }

      if (fs.existsSync(DB_FILE)) {
        const content = fs.readFileSync(DB_FILE, 'utf-8');
        this.data = JSON.parse(content);

        if (!this.data.offices || this.data.offices.length < 500 || !this.data.responses || this.data.responses.length < 500) {
          this.seedInitialData();
          this.saveToFile();
        }
      } else {
        this.seedInitialData();
        this.saveToFile();
      }
      this.isInitialized = true;
    } catch (err) {
      console.error('Failed to initialize database file, resetting to initial state:', err);
      this.seedInitialData();
      this.saveToFile();
      this.isInitialized = true;
    }
  }

  private saveToFile() {
    try {
      fs.writeFileSync(DB_FILE, JSON.stringify(this.data, null, 2), 'utf-8');
    } catch (err) {
      console.error('Error saving database to file:', err);
    }
  }

  private seedInitialData() {
    const seeded = generate1000OfficesAndResponses();
    this.data.offices = seeded.offices;
    this.data.responses = seeded.responses;
  }

  // --- Office Methods ---
  public getAllOffices(query?: { search?: string; governorate?: string; sector?: string }): PostOffice[] {
    let list = this.data.offices;

    if (query?.governorate) {
      list = list.filter(o => o.governorate_district === query.governorate);
    }
    if (query?.sector) {
      list = list.filter(o => o.postal_sector === query.sector);
    }
    if (query?.search) {
      const q = query.search.trim().toLowerCase();
      list = list.filter(o =>
        o.office_name.toLowerCase().includes(q) ||
        o.office_code.toLowerCase().includes(q) ||
        o.postal_code.toLowerCase().includes(q) ||
        o.office_manager_name.toLowerCase().includes(q) ||
        o.governorate_district.toLowerCase().includes(q)
      );
    }
    return list;
  }

  public getOfficeByCode(code: string): PostOffice | undefined {
    const cleanCode = code.trim().toLowerCase();
    return this.data.offices.find(o => o.office_code.trim().toLowerCase() === cleanCode);
  }

  public upsertOffice(officeData: Partial<PostOffice> & { office_code: string; office_name: string }): PostOffice {
    const cleanCode = (officeData.office_code || '').trim();
    const cleanName = (officeData.office_name || '').trim();
    const existingIndex = this.data.offices.findIndex(
      o => o.office_code.trim().toLowerCase() === cleanCode.toLowerCase()
    );

    const now = new Date().toISOString();

    if (existingIndex >= 0) {
      const existing = this.data.offices[existingIndex];
      // Explicit Whitelist for Office updates: protect id, office_code, and system timestamps
      this.data.offices[existingIndex] = {
        id: existing.id,
        office_code: existing.office_code,
        office_name: cleanName || existing.office_name,
        postal_code: officeData.postal_code !== undefined ? String(officeData.postal_code).trim() : existing.postal_code,
        postal_sector: officeData.postal_sector !== undefined ? String(officeData.postal_sector).trim() : existing.postal_sector,
        postal_area: officeData.postal_area !== undefined ? String(officeData.postal_area).trim() : existing.postal_area,
        governorate_district: officeData.governorate_district !== undefined ? String(officeData.governorate_district).trim() : existing.governorate_district,
        office_manager_name: officeData.office_manager_name !== undefined ? String(officeData.office_manager_name).trim() : existing.office_manager_name,
        manager_mobile: officeData.manager_mobile !== undefined ? String(officeData.manager_mobile).trim() : existing.manager_mobile,
        office_internal_number: officeData.office_internal_number !== undefined ? String(officeData.office_internal_number).trim() : existing.office_internal_number,
        office_class: officeData.office_class !== undefined ? officeData.office_class : existing.office_class,
        office_building_type: officeData.office_building_type !== undefined ? officeData.office_building_type : existing.office_building_type,
        operational_status: officeData.operational_status !== undefined ? officeData.operational_status : existing.operational_status,
        google_maps_url: officeData.google_maps_url !== undefined ? String(officeData.google_maps_url).trim() : existing.google_maps_url,
        office_detailed_address: officeData.office_detailed_address !== undefined ? String(officeData.office_detailed_address).trim() : existing.office_detailed_address,
        created_at: existing.created_at,
        updated_at: now,
      };
      this.saveToFile();
      return this.data.offices[existingIndex];
    } else {
      const newOffice: PostOffice = {
        id: `off-${(this.data.offices.length + 1).toString().padStart(4, '0')}`,
        office_code: cleanCode,
        office_name: cleanName,
        postal_code: officeData.postal_code !== undefined ? String(officeData.postal_code).trim() : '',
        postal_sector: officeData.postal_sector !== undefined ? String(officeData.postal_sector).trim() : '',
        postal_area: officeData.postal_area !== undefined ? String(officeData.postal_area).trim() : '',
        governorate_district: officeData.governorate_district !== undefined ? String(officeData.governorate_district).trim() : '',
        office_manager_name: officeData.office_manager_name !== undefined ? String(officeData.office_manager_name).trim() : '',
        manager_mobile: officeData.manager_mobile !== undefined ? String(officeData.manager_mobile).trim() : '',
        office_internal_number: officeData.office_internal_number !== undefined ? String(officeData.office_internal_number).trim() : '',
        office_class: officeData.office_class || 'فئة أولى',
        office_building_type: officeData.office_building_type || 'مبنى منفصل',
        operational_status: officeData.operational_status || 'نشط',
        google_maps_url: officeData.google_maps_url ? String(officeData.google_maps_url).trim() : '',
        office_detailed_address: officeData.office_detailed_address ? String(officeData.office_detailed_address).trim() : '',
        created_at: now,
        updated_at: now,
      };
      this.data.offices.push(newOffice);
      this.saveToFile();
      return newOffice;
    }
  }

  public updateOfficeLocation(
    code: string,
    googleMapsUrl: string,
    detailedAddress?: string
  ): {
    success: boolean;
    office?: PostOffice;
    response?: SurveyResponseRecord;
    error?: string;
  } {
    const cleanCode = (code || '').trim().toLowerCase();
    if (!cleanCode) {
      return { success: false, error: 'كود المكتب مطلوب لتحديث الموقع الجغرافي.' };
    }

    const now = new Date().toISOString();
    const officeIdx = this.data.offices.findIndex(
      o => o.office_code.trim().toLowerCase() === cleanCode
    );
    const respIdx = this.data.responses.findIndex(
      r => r.office_code.trim().toLowerCase() === cleanCode
    );

    if (officeIdx < 0 && respIdx < 0) {
      return { success: false, error: 'لم يتم العثور على المكتب المطلوب.' };
    }

    if (officeIdx >= 0) {
      this.data.offices[officeIdx] = {
        ...this.data.offices[officeIdx],
        google_maps_url: googleMapsUrl,
        ...(detailedAddress ? { office_detailed_address: detailedAddress } : {}),
        updated_at: now,
      };
    }

    if (respIdx >= 0) {
      const existingResp = this.data.responses[respIdx];
      this.data.responses[respIdx] = {
        ...existingResp,
        updated_at: now,
        answers: {
          ...existingResp.answers,
          google_maps_url: googleMapsUrl,
          ...(detailedAddress ? { office_detailed_address: detailedAddress } : {}),
        },
      };
    }

    this.saveToFile();
    return {
      success: true,
      office: officeIdx >= 0 ? this.data.offices[officeIdx] : undefined,
      response: respIdx >= 0 ? this.data.responses[respIdx] : undefined,
    };
  }

  // --- Response Methods ---
  public getResponseByOfficeCode(code: string): SurveyResponseRecord | undefined {
    const cleanCode = code.trim().toLowerCase();
    return this.data.responses.find(r => r.office_code.trim().toLowerCase() === cleanCode);
  }

  public getResponseById(id: string): SurveyResponseRecord | undefined {
    return this.data.responses.find(r => r.id === id || r.response_id === id);
  }

  public getResponses(filters?: {
    search?: string;
    governorate?: string;
    sector?: string;
    postal_area?: string;
    office_class?: string;
    status?: string;
    operational_status?: string;
    competitor?: string;
    distance_range?: string;
    pension_volume?: string;
  }): SurveyResponseRecord[] {
    let list = this.data.responses;

    if (filters?.governorate) {
      list = list.filter(r => r.governorate === filters.governorate);
    }
    if (filters?.sector) {
      list = list.filter(r => r.postal_sector === filters.sector);
    }
    if (filters?.postal_area) {
      list = list.filter(r => r.postal_area === filters.postal_area);
    }
    if (filters?.office_class) {
      list = list.filter(r => r.office_class === filters.office_class);
    }
    if (filters?.status) {
      list = list.filter(r => r.status === filters.status);
    }
    if (filters?.operational_status) {
      list = list.filter(r => (r.answers?.operational_status || r.operational_status || 'نشط') === filters.operational_status);
    }
    if (filters?.competitor) {
      list = list.filter(r => r.answers.nearby_competitors_exist === filters.competitor);
    }
    if (filters?.distance_range) {
      list = list.filter(r => {
        const dist = r.answers.nearest_post_office_distance_km;
        if (filters.distance_range === 'unknown') {
          return dist === null || dist === undefined || isNaN(dist) || r.answers.nearest_post_office_distance_known === true;
        }
        if (dist === null || dist === undefined || isNaN(dist)) return false;
        if (filters.distance_range === '0-1') return dist <= 1;
        if (filters.distance_range === '1-3') return dist > 1 && dist <= 3;
        if (filters.distance_range === '3-5') return dist > 3 && dist <= 5;
        if (filters.distance_range === '5+') return dist > 5;
        return true;
      });
    }
    if (filters?.pension_volume) {
      list = list.filter(r => {
        const p = Number(r.answers?.monthly_tx_pensions) || 0;
        if (filters.pension_volume === 'heavy') return p >= 3500;
        if (filters.pension_volume === 'medium') return p >= 2000 && p < 3500;
        if (filters.pension_volume === 'light') return p < 2000;
        return true;
      });
    }
    if (filters?.search) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter(r =>
        r.office_name.toLowerCase().includes(q) ||
        r.office_code.toLowerCase().includes(q) ||
        r.response_id.toLowerCase().includes(q) ||
        r.manager_name.toLowerCase().includes(q) ||
        r.governorate.toLowerCase().includes(q)
      );
    }

    return list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  public submitSurvey(answers: SurveyData, officeData: Partial<PostOffice>): {
    success: boolean;
    record?: SurveyResponseRecord;
    error?: string;
  } {
    const code = (answers.office_code || officeData.office_code || '').trim();
    if (!code) {
      return { success: false, error: 'كود المكتب البريدي مطلوب لمنع التكرار وحصر المكاتب.' };
    }

    // 1. Check duplicate submitted survey for same office code
    const existing = this.getResponseByOfficeCode(code);
    if (existing && existing.status === 'completed') {
      return {
        success: false,
        error: `عفواً، تم استلام واعتماد الاستبيان لهذا المكتب مسبقاً برقم استجابة (${existing.response_id}) بتاريخ ${new Date(existing.submitted_at || '').toLocaleDateString('ar-EG')}. لا يُسمح بإعادة الإرسال لنفس كود المكتب منعاً لتكرار البيانات.`,
      };
    }

    // 2. Ensure office is registered in offices table
    const office = this.upsertOffice({
      office_code: code,
      office_name: answers.office_name || officeData.office_name || 'مكتب بريد',
      postal_code: answers.postal_code || officeData.postal_code || '',
      postal_sector: answers.postal_sector || officeData.postal_sector || '',
      postal_area: answers.postal_area || officeData.postal_area || '',
      governorate_district: answers.governorate_district || officeData.governorate_district || '',
      office_manager_name: answers.office_manager_name || officeData.office_manager_name || '',
      manager_mobile: answers.manager_mobile || officeData.manager_mobile || '',
      office_internal_number: answers.office_internal_number || officeData.office_internal_number || '',
      office_class: answers.office_class || officeData.office_class || 'فئة أولى',
      office_building_type: answers.office_building_type || officeData.office_building_type || 'مبنى منفصل',
      operational_status: answers.operational_status || officeData.operational_status || 'نشط',
      google_maps_url: answers.google_maps_url || officeData.google_maps_url || '',
      office_detailed_address: answers.office_detailed_address || officeData.office_detailed_address || '',
    });

    const now = new Date().toISOString();
    const postalCode = answers.postal_code || office.postal_code || '00000';
    const sequenceNum = (this.data.responses.length + 1).toString().padStart(4, '0');
    const responseId = `EGP-PO-${postalCode}-${sequenceNum}`;

    // Conditional logic sanitization:
    // If distance is unknown: distance_km must be null
    if (answers.nearest_post_office_distance_known) {
      answers.nearest_post_office_distance_km = null;
    }

    const newRecord: SurveyResponseRecord = {
      id: `resp-${crypto.randomUUID()}`,
      response_id: responseId,
      office_id: office.id,
      office_code: office.office_code,
      office_name: office.office_name,
      governorate: office.governorate_district,
      postal_sector: office.postal_sector,
      postal_area: office.postal_area,
      office_class: office.office_class,
      operational_status: answers.operational_status || office.operational_status || 'نشط',
      manager_name: office.office_manager_name,
      manager_mobile: office.manager_mobile,
      started_at: answers.submission_date || now,
      submitted_at: now,
      status: 'completed',
      completion_duration_minutes: 20,
      answers: {
        ...answers,
        operational_status: answers.operational_status || office.operational_status || 'نشط',
        submission_date: now,
      },
      created_at: now,
      updated_at: now,
    };

    if (existing && existing.status === 'draft') {
      const idx = this.data.responses.findIndex(r => r.id === existing.id);
      this.data.responses[idx] = newRecord;
    } else {
      this.data.responses.push(newRecord);
    }

    this.saveToFile();
    return { success: true, record: newRecord };
  }

  public saveDraft(answers: Partial<SurveyData>): { success: boolean; record: SurveyResponseRecord } {
    const code = (answers.office_code || 'DRAFT-' + Date.now()).trim();
    const existing = this.getResponseByOfficeCode(code);
    const now = new Date().toISOString();

    if (existing && existing.status === 'completed') {
      throw new Error('لا يمكن حفظ مسودة لمكتب تم اعتماد وإرسال استبيانه بالفعل.');
    }

    const office = this.upsertOffice({
      office_code: code,
      office_name: answers.office_name || 'مسودة غير مكتملة',
      postal_code: answers.postal_code || '',
      postal_sector: answers.postal_sector || '',
      postal_area: answers.postal_area || '',
      governorate_district: answers.governorate_district || '',
      office_manager_name: answers.office_manager_name || '',
      manager_mobile: answers.manager_mobile || '',
      office_class: answers.office_class || 'فئة أولى',
      office_building_type: answers.office_building_type || 'مبنى منفصل',
      operational_status: answers.operational_status || 'نشط',
      google_maps_url: answers.google_maps_url || '',
      office_detailed_address: answers.office_detailed_address || '',
    });

    const draftRecord: SurveyResponseRecord = {
      id: existing?.id || `draft-${crypto.randomUUID()}`,
      response_id: existing?.response_id || `DRAFT-${Date.now().toString().slice(-6)}`,
      office_id: office.id,
      office_code: code,
      office_name: answers.office_name || 'مسودة مكتب بريد',
      governorate: answers.governorate_district || '',
      postal_sector: answers.postal_sector || '',
      postal_area: answers.postal_area || '',
      office_class: answers.office_class || 'فئة أولى',
      operational_status: answers.operational_status || 'نشط',
      manager_name: answers.office_manager_name || '',
      manager_mobile: answers.manager_mobile || '',
      started_at: existing?.started_at || now,
      submitted_at: null,
      status: 'draft',
      completion_duration_minutes: 0,
      answers: answers as SurveyData,
      created_at: existing?.created_at || now,
      updated_at: now,
    };

    if (existing) {
      const idx = this.data.responses.findIndex(r => r.id === existing.id);
      this.data.responses[idx] = draftRecord;
    } else {
      this.data.responses.push(draftRecord);
    }

    this.saveToFile();
    return { success: true, record: draftRecord };
  }

  // --- Dashboard Analytics ---
  public getDashboardStats(): DashboardStats {
    const totalOffices = 4700; // Target: 4,700 post offices nationwide
    const completedResponses = this.data.responses.filter(r => r.status === 'completed');
    const draftResponses = this.data.responses.filter(r => r.status === 'draft');
    const completedCount = completedResponses.length;
    const totalResponsesCount = this.data.responses.length;
    const nonResponding = Math.max(0, totalOffices - completedCount);
    const completionRate = Number(((completedCount / totalOffices) * 100).toFixed(1));

    // Responses by governorate
    const govMap = new Map<string, number>();
    completedResponses.forEach(r => {
      const g = r.governorate || 'غير محدد';
      govMap.set(g, (govMap.get(g) || 0) + 1);
    });
    const responsesByGov = Array.from(govMap.entries())
      .map(([governorate, count]) => ({ governorate, count }))
      .sort((a, b) => b.count - a.count);

    // Responses by sector
    const sectorMap = new Map<string, number>();
    completedResponses.forEach(r => {
      const s = r.postal_sector || 'غير محدد';
      sectorMap.set(s, (sectorMap.get(s) || 0) + 1);
    });
    const responsesBySector = Array.from(sectorMap.entries())
      .map(([sector, count]) => ({ sector, count }))
      .sort((a, b) => b.count - a.count);

    // Responses by class
    const classMap = new Map<string, number>();
    completedResponses.forEach(r => {
      const c = r.office_class || 'غير محدد';
      classMap.set(c, (classMap.get(c) || 0) + 1);
    });
    const responsesByClass = Array.from(classMap.entries())
      .map(([office_class, count]) => ({ office_class, count }))
      .sort((a, b) => b.count - a.count);

    // Responses by Operational Status
    const opStatusMap = new Map<string, number>();
    completedResponses.forEach(r => {
      const st = r.answers?.operational_status || r.operational_status || 'نشط';
      opStatusMap.set(st, (opStatusMap.get(st) || 0) + 1);
    });
    const responsesByOperationalStatus = Array.from(opStatusMap.entries())
      .map(([status, count]) => ({ status, count }))
      .sort((a, b) => b.count - a.count);

    // Distance distribution
    let distanceSum = 0;
    let distanceCount = 0;
    const distBuckets = { '0 - 1 كم': 0, '1.1 - 2 كم': 0, '2.1 - 4 كم': 0, 'أكثر من 4 كم': 0, 'غير محدد / لا أعلم': 0 };

    completedResponses.forEach(r => {
      const d = r.answers.nearest_post_office_distance_km;
      if (d === null || d === undefined || isNaN(d) || r.answers.nearest_post_office_distance_known === true) {
        distBuckets['غير محدد / لا أعلم']++;
      } else {
        distanceSum += d;
        distanceCount++;
        if (d <= 1) distBuckets['0 - 1 كم']++;
        else if (d <= 2) distBuckets['1.1 - 2 كم']++;
        else if (d <= 4) distBuckets['2.1 - 4 كم']++;
        else distBuckets['أكثر من 4 كم']++;
      }
    });

    const avgDistance = distanceCount > 0 ? Number((distanceSum / distanceCount).toFixed(2)) : null;
    const distanceDistribution = Object.entries(distBuckets).map(([range, count]) => ({ range, count }));

    // Customer volume distribution
    const volMap = new Map<string, number>();
    completedResponses.forEach(r => {
      const v = r.answers.daily_customer_volume || 'غير محدد';
      volMap.set(v, (volMap.get(v) || 0) + 1);
    });
    const customerVolumeDist = Array.from(volMap.entries()).map(([volume, count]) => ({ volume, count }));

    // Top complaints
    const complaintMap = new Map<string, number>();
    completedResponses.forEach(r => {
      r.answers.complaint_causes?.forEach(c => {
        complaintMap.set(c, (complaintMap.get(c) || 0) + 1);
      });
    });
    const topComplaints = Array.from(complaintMap.entries())
      .map(([cause, count]) => ({ cause, count }))
      .sort((a, b) => b.count - a.count);

    // Top demanded services
    const servicesMap = new Map<string, number>();
    completedResponses.forEach(r => {
      r.answers.top_services_ranked?.forEach(s => {
        servicesMap.set(s, (servicesMap.get(s) || 0) + 1);
      });
    });
    const topDemandedServices = Array.from(servicesMap.entries())
      .map(([service, count]) => ({ service, count }))
      .sort((a, b) => b.count - a.count);

    // Competitive advantages
    const advMap = new Map<string, number>();
    completedResponses.forEach(r => {
      const a = r.answers.local_competitive_advantage || 'غير محدد';
      advMap.set(a, (advMap.get(a) || 0) + 1);
    });
    const topCompetitiveAdv = Array.from(advMap.entries())
      .map(([advantage, count]) => ({ advantage, count }))
      .sort((a, b) => b.count - a.count);

    // Operational indicators
    let downtimeSum = 0;
    let workingQueueCount = 0;
    let hasAtmCount = 0;
    let fiberCount = 0;
    let urgentTrainingCount = 0;

    completedResponses.forEach(r => {
      downtimeSum += Number(r.answers.monthly_system_downtime_hours || 0);
      if (r.answers.queue_system_status === 'يعمل بنجاح') workingQueueCount++;
      if (r.answers.atm_status && r.answers.atm_status !== 'لا يوجد') hasAtmCount++;
      if (r.answers.network_connection_type?.includes('Fiber')) fiberCount++;
      if (r.answers.sales_training_need?.includes('بشكل عاجل')) urgentTrainingCount++;
    });

    // Pension transactions stats
    let totalPensions = 0;
    let officesWithPensions = 0;
    let pensionHeavyOffices = 0; // >= 3500
    completedResponses.forEach(r => {
      const p = Number(r.answers?.monthly_tx_pensions) || 0;
      if (p > 0) {
        totalPensions += p;
        officesWithPensions++;
        if (p >= 3500) pensionHeavyOffices++;
      }
    });
    const avgPensionsPerOffice = officesWithPensions > 0 ? Math.round(totalPensions / officesWithPensions) : 0;

    const count = completedCount || 1;

    return {
      total_offices: totalOffices,
      total_responses: totalResponsesCount,
      completed_responses: completedCount,
      draft_responses: draftResponses.length,
      non_responding_offices: nonResponding,
      completion_rate_percentage: completionRate,
      responses_by_governorate: responsesByGov,
      responses_by_sector: responsesBySector,
      responses_by_class: responsesByClass,
      responses_by_operational_status: responsesByOperationalStatus,
      distance_distribution: distanceDistribution,
      avg_distance_km: avgDistance,
      customer_volume_distribution: customerVolumeDist,
      top_complaints: topComplaints,
      top_demanded_services: topDemandedServices,
      top_competitive_advantages: topCompetitiveAdv,
      pension_stats: {
        total_monthly_pensions: totalPensions,
        avg_monthly_pensions_per_office: avgPensionsPerOffice,
        pension_heavy_offices: pensionHeavyOffices,
        pct_pension_heavy: officesWithPensions > 0 ? Math.round((pensionHeavyOffices / officesWithPensions) * 100) : 0,
      },
      operational_indicators: {
        avg_downtime_hours: Number((downtimeSum / count).toFixed(1)),
        pct_working_queue: Number(((workingQueueCount / count) * 100).toFixed(1)),
        pct_has_atm: Number(((hasAtmCount / count) * 100).toFixed(1)),
        pct_fiber_connected: Number(((fiberCount / count) * 100).toFixed(1)),
        pct_sales_training_urgent: Number(((urgentTrainingCount / count) * 100).toFixed(1)),
      },
    };
  }

  // --- Export Methods ---
  public getExportRows(customList?: SurveyResponseRecord[]) {
    const list = customList || this.data.responses;
    return list.map(r => {
      const a = r.answers;
      return {
        'رقم الاستجابة': r.response_id,
        'كود المكتب': r.office_code,
        'اسم المكتب البريدي': r.office_name,
        'الكود البريدي': a.postal_code,
        'القطاع البريدي': a.postal_sector,
        'المنطقة البريدية': a.postal_area,
        'المحافظة': a.governorate_district,
        'اسم مدير المكتب': a.office_manager_name,
        'رقم هاتف المدير': a.manager_mobile,
        'الرقم الداخلي': a.office_internal_number || '',
        'درجة المكتب': a.office_class,
        'طبيعة المبنى': a.office_building_type,
        'الحالة التشغيلية للمكتب': a.operational_status || r.operational_status || 'نشط',
        'العنوان التفصيلي': a.office_detailed_address,
        'رابط خرائط جوجل': a.google_maps_url || '',
        'المسافة لأقرب مكتب (كم)': a.nearest_post_office_distance_km !== null ? a.nearest_post_office_distance_km : 'غير محدد',
        'طبيعة المنطقة المحيطة': a.surrounding_area_types?.join(' | ') || '',
        'المحيط التجاري (1-3 كم)': a.commercial_environment?.join(' | ') || '',
        'أبرز المعالم': [a.landmark_1, a.landmark_2, a.landmark_3].filter(Boolean).join(' | '),
        'ترتيب الشرائح الأكثر تعاملا': a.customer_segment_ranks?.join(' > ') || '',
        'متوسط العملاء اليومي': a.daily_customer_volume,
        'المستوى الاقتصادي': a.customer_economic_level,
        'أهم 3 خدمات طلباً': a.top_services_ranked?.join(' | ') || '',
        'إجمالي الشبابيك': a.total_service_windows,
        'الشبابيك العاملة': a.active_service_windows,
        'موظفو الشبابيك': a.counter_employees,
        'المراجعين': a.reviewers,
        'عمال بريد': a.postal_workers,
        'عمال تعاقد شركة': a.contract_workers,
        'موظف خدمة عملاء': a.customer_service_employee,
        'نظام النداء الآلي': a.queue_system_status,
        'التكييفات والتهوية': a.air_conditioning_status,
        'ماكينة ATM': a.atm_status,
        'لوحات إعلانية داخلية': a.internal_advertising_signage,
        'ملكية المكتب': a.office_ownership,
        'مساحة المكتب (م²)': a.office_area_sqm,
        'مساحة صالة العملاء (م²)': a.customer_hall_area_sqm,
        'مساحة العاملين (م²)': a.staff_area_sqm,
        'رامب لذوي الهمم': a.accessibility_ramp,
        'الحالة الإنشائية': a.building_condition,
        'كاميرات مراقبة': a.security_cameras,
        'شبكة إطفاء الحريق': a.fire_fighting_system,
        'خزينة مجهزة': a.equipped_safe,
        'استقرار الكهرباء والمياه': a.power_water_stability,
        'مولد طوارئ': a.emergency_generator,
        'نوع خط الربط': a.network_connection_type,
        'ساعات انقطاع السيستم شهرياً': a.monthly_system_downtime_hours,
        'الحواسب الشغالة': a.working_computers,
        'الحواسب العاطلة': a.nonworking_computers,
        'عدد الطابعات': a.printer_count,
        'قارئات الباركود': a.barcode_scanner_count,
        'ماكينات POS': a.pos_machine_count,
        'ساعات الذروة': `${a.peak_hours_from || ''} - ${a.peak_hours_to || ''}`,
        'وجود منافسين': a.nearby_competitors_exist,
        'أنواع المنافسين': a.nearby_competitors_details?.join(' | ') || '',
        'تعثر بسبب الشبكة': a.weakness_network_coverage,
        'تعثر بسبب السيولة': a.weakness_insufficient_cash,
        'تعثر لضعف الإقبال': a.weakness_low_service_demand,
        'خدمات ضعيفة': a.weak_services?.filter(Boolean).join(' | ') || '',
        'حسابات جارية ذهبي جديدة': a.new_current_gold,
        'حسابات جارية فضي جديدة': a.new_current_silver,
        'حسابات جارية يوم على يوم جديدة': a.new_current_day_by_day,
        'حسابات جارية بدون عائد جديدة': a.new_current_no_interest,
        'توفير عادي شهرياً': a.new_regular_savings_accounts_monthly,
        'سوبر توفير شهرياً': a.new_super_savings_accounts_monthly,
        'بطاقات ميزة معاشات': a.new_meza_pension_cards_monthly,
        'بطاقات إيزي باي': a.new_easypay_cards_monthly,
        'معاملات المعاشات الشهرية': a.monthly_tx_pensions,
        'تقدير المعاشات اليومي (فترة الذروة)': Math.round((Number(a.monthly_tx_pensions) || 0) / 6),
        'كثافة المعاشات لكل شباك': Math.round((Number(a.monthly_tx_pensions) || 0) / Math.max(1, Number(a.active_service_windows) || 1)),
        'معاملات الحوالات': a.monthly_tx_instant_remittances,
        'معاملات الطرود والبريد السريع': (Number(a.monthly_tx_express_mail || 0) + Number(a.monthly_tx_parcels || 0)),
        'معدل الشكاوى الشهري': a.monthly_complaints_count,
        'أسباب الشكاوى': a.complaint_causes?.join(' | ') || '',
        'الميزة التنافسية': a.local_competitive_advantage,
        'حصة شحن الطرود التقديرية': a.estimated_market_share,
        'أفضل فرصة بيع إضافي': a.upsell_opportunity,
        'حاجة التدريب التسويقي': a.sales_training_need,
        'زيارات ميدانية 6 أشهر': a.field_visits_last_6_months,
        'عدد الزيارات': a.field_visits_count || 0,
        'عقود B2B': a.b2b_agreements_count || 0,
        'أهم متطلب عاجل': a.urgent_requirements?.[0] || a.urgent_requirement_1 || '',
        'الاعتماد - اسم المدير': a.final_manager_name,
        'تاريخ الاعتماد': r.submitted_at || r.created_at,
        'حالة الاستجابة': r.status === 'completed' ? 'معتمد ومكتمل' : 'مسودة',
      };
    });
  }

  public exportToExcelBuffer(customList?: SurveyResponseRecord[], sheetTitle: string = 'استبيان المكاتب البريدية'): Buffer {
    const rows = this.getExportRows(customList);
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Auto set column widths for Arabic readability
    const colWidths = Object.keys(rows[0] || {}).map(key => ({
      wch: Math.max(key.length * 2, 18),
    }));
    worksheet['!cols'] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, sheetTitle);

    // Also add Data Dictionary sheet!
    const dictRows = DATA_DICTIONARY.map(d => ({
      'المتغير (Variable)': d.variable,
      'السؤال باللغة العربية': d.arabic_question,
      'القسم': d.section,
      'نوع البيانات': d.data_type,
      'نوع الحقل': d.input_type,
      'مطلوب': d.required ? 'نعم' : 'لا',
      'قواعد التحقق Validation': d.validation,
    }));
    const dictSheet = XLSX.utils.json_to_sheet(dictRows);
    dictSheet['!cols'] = [
      { wch: 25 },
      { wch: 45 },
      { wch: 30 },
      { wch: 15 },
      { wch: 20 },
      { wch: 10 },
      { wch: 35 },
    ];
    XLSX.utils.book_append_sheet(workbook, dictSheet, 'قاموس البيانات Data Dictionary');

    return XLSX.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  public exportToCsvString(customList?: SurveyResponseRecord[]): string {
    const rows = this.getExportRows(customList);
    if (rows.length === 0) return '';
    const headers = Object.keys(rows[0]);
    const escapeCsv = (val: unknown) => {
      if (val === null || val === undefined) return '""';
      let str = String(val);
      // CSV Formula Injection Defense (OWASP):
      // Neutralize spreadsheet command triggers (=, +, -, @, \t, \r)
      if (/^[=+\-@\t\r]/.test(str)) {
        str = "'" + str;
      }
      str = str.replace(/"/g, '""');
      return `"${str}"`;
    };

    const csvLines = [
      // UTF-8 BOM for Excel Arabic character support
      '\uFEFF' + headers.map(escapeCsv).join(','),
      ...rows.map(row => headers.map(h => escapeCsv((row as Record<string, unknown>)[h])).join(',')),
    ];

    return csvLines.join('\r\n');
  }

  // --- Operational Alerts Engine ---
  public getAlertsHistory(): OperationalAlertRecord[] {
    return (this.data.alerts || []).sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  }

  public getBelowAveragePensionOffices(customThreshold?: number) {
    const completed = this.data.responses.filter(r => r.status === 'completed');
    let totalPensions = 0;
    completed.forEach(r => {
      totalPensions += Number(r.answers?.monthly_tx_pensions) || 0;
    });
    const avg = completed.length > 0 ? Math.round(totalPensions / completed.length) : 2618;
    const threshold = customThreshold !== undefined && customThreshold > 0 ? customThreshold : avg;

    const belowAverage = completed
      .filter(r => (Number(r.answers?.monthly_tx_pensions) || 0) < threshold)
      .map(r => {
        const p = Number(r.answers?.monthly_tx_pensions) || 0;
        return {
          office_code: r.office_code,
          office_name: r.office_name,
          governorate: r.governorate,
          postal_area: r.postal_area,
          manager_name: r.manager_name,
          manager_mobile: r.manager_mobile,
          office_class: r.office_class,
          pension_tx: p,
          average_threshold: threshold,
          deficit: threshold - p,
          deficit_percentage: Math.round(((threshold - p) / threshold) * 100),
          active_service_windows: r.answers?.active_service_windows || 1,
        };
      })
      .sort((a, b) => b.deficit - a.deficit);

    return {
      average_threshold: threshold,
      total_completed: completed.length,
      below_average_count: belowAverage.length,
      below_average_percentage: Math.round((belowAverage.length / Math.max(1, completed.length)) * 100),
      offices: belowAverage,
    };
  }

  public dispatchPensionAlert(options: {
    targetOfficeCodes?: string[];
    customMessage?: string;
    dispatchedBy?: string;
    channels?: ('sms' | 'internal_system' | 'email')[];
    customThreshold?: number;
  }): OperationalAlertRecord {
    if (!this.data.alerts) this.data.alerts = [];

    const stats = this.getBelowAveragePensionOffices(options.customThreshold);
    let targetOffices = stats.offices;
    if (options.targetOfficeCodes && options.targetOfficeCodes.length > 0) {
      const codeSet = new Set(options.targetOfficeCodes);
      targetOffices = targetOffices.filter(o => codeSet.has(o.office_code));
    }

    const defaultMsg = `تنبيه تشغيلي عاجل: متوسط عمليات المعاشات الشهرية بمكتبكم يقل عن المعدل العام المستهدف للهيئة (~${stats.average_threshold.toLocaleString('ar-EG')} عملية). يُرجى تفعيل خطة تيسير المعاملات واستقطاب بطاقات ميزة وتكثيف جهود الخدمة.`;

    const alertRecord: OperationalAlertRecord = {
      id: 'ALT-' + Date.now().toString(36).toUpperCase() + '-' + Math.random().toString(36).substring(2, 6).toUpperCase(),
      created_at: new Date().toISOString(),
      title: targetOffices.length === 1
        ? `تنبيه تنشيط عمليات المعاشات - ${targetOffices[0].office_name}`
        : `تنبيه آلي مجمع لكافة المكاتب الأقل من المتوسط في عمليات المعاشات (${targetOffices.length} مكتب)`,
      type: targetOffices.length === 1 ? 'single_office_pension' : 'below_average_pensions',
      target_office_codes: targetOffices.map(o => o.office_code),
      total_offices_affected: targetOffices.length,
      average_threshold: stats.average_threshold,
      message_template: options.customMessage || defaultMsg,
      dispatched_by: options.dispatchedBy || 'الإدارة المركزية للعمليات والشمول المالي',
      channels: options.channels || ['sms', 'internal_system'],
      status: 'completed',
      sample_offices: targetOffices.slice(0, 10).map(o => ({
        code: o.office_code,
        name: o.office_name,
        governorate: o.governorate,
        pension_tx: o.pension_tx,
        manager_name: o.manager_name,
        manager_mobile: o.manager_mobile,
        deficit: o.deficit,
      })),
    };

    this.data.alerts.push(alertRecord);
    this.saveToFile();
    return alertRecord;
  }
}

export const db = new DatabaseEngine();
