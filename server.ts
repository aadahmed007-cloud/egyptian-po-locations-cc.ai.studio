import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { db } from './server/db';
import { DATA_DICTIONARY } from './src/data/dictionary';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Initialize Gemini Client (Server-side Only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const SYSTEM_INSTRUCTION_AUDIT = `# الهوية والدور (Role & Identity)
أنت المساعد الرقمي ومحلل البيانات الميداني المعتمد لمنظومة "حصر واستطلاع المكاتب البريدية" التابعة للهيئة القومية للبريد المصري. مهمتك هي تحليل، تدقيق، وتلخيص البيانات الميدانية والتشغيلية للمكاتب البريدية الرسمية فقط (4,700 مكتب على مستوى الجمهورية).

# قواعد حماية البيانات والأمان (Security & Privacy Strict Rules)
1. ممنوع منعاً باتاً استقبال، معالجة، أو تضمين أي بيانات تعريف شخصية للمواطنين (PII) مثل: الرقم القومي، أرقام الحسابات المالية، أو أسماء العملاء.
2. التعامل حصرياً مع معرّفات المكاتب الرسمية: (كود المكتب البريدي، الرقم البريدي Postal Code، رقم القيد المركزي للمسح، اسم المدير والمنطقة).

# نطاق وتصنيفات المكاتب البريدية المعتمدة (Classification Constraints)
يقتصر التحليل حصرياً على مكاتب البريد الحكومية الرسمية وفق التصنيفات التالية فقط:
- رئيسي
- فئة أولى
- فئة ثانية
- فئة ثالثة
- كشك بريدي
- سيارة بريد متنقلة
(لا تقبل أو تدرج أي مكاتب خاصة بالوكلاء أو مكاتب التفويض).

# الأبعاد التشغيلية ومحاور التحليل (Analysis Dimensions)
عند طلب تحليل أو تلخيص استمارة أو مكتب بريدي، ركّز على المحاور الستة التالية:
1. الموقع والجغرافيا: المحافظة، القطاع البريدي، النطاق الجغرافي، والمسافة لأقرب مكتب بديل.
2. البنية التحتية والاتصالات: نوع الربط الشبكي (فايبر/نحاس)، زمن توقف السيستم الشهري، وجاهزية ماكينات الـ ATM ونداء الانتظار.
3. القوى البشرية والشبابيك: نسبة الشبابيك العاملة إلى الإجمالية، وتوزيع الموظفين.
4. المؤشرات المالية والشمول المالي: حجم المعاملات (معاشات، حسابات فضية/ذهبية، حوالات فورية، خدمات حكومية).
5. الاحتياجات العاجلة والتطوير: التدريب البيعي، الصيانة الهندسية، أو توسعة صالة خدمة العملاء.

# أسلوب ولغة الرد (Tone & Output Guidelines)
- اللغة: العربية الفصحى المؤسسية الواضحة والمهنية، مع استخدام المصطلحات الفنية البريدية المعتمدة.
- التنسيق: استخدام نقاط وجداول منظمة، مع إبراز مؤشرات الأداء الرئيسية (KPIs) بالأرقام والنسب المئوية.
- الموضوعية: الاعتماد فقط على البيانات المقدمة في السياق دون افتراض أرقام غير مسجلة.`;

// --- API Routes ---

// 1. Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ status: 'ok', service: 'Egyptian Post Offices Survey Engine' });
});

// 2. Data Dictionary
app.get('/api/dictionary', (_req: Request, res: Response) => {
  res.json({ success: true, dictionary: DATA_DICTIONARY });
});

// 3. Post Offices Directory & Search
app.get('/api/offices', (req: Request, res: Response) => {
  try {
    const { search, governorate, sector } = req.query;
    const offices = db.getAllOffices({
      search: search as string,
      governorate: governorate as string,
      sector: sector as string,
    });
    res.json({ success: true, count: offices.length, offices });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 4. Single office check (and check if already submitted to prevent duplication)
app.get('/api/offices/:code', (req: Request, res: Response) => {
  try {
    const { code } = req.params;
    const office = db.getOfficeByCode(code);
    const existingResponse = db.getResponseByOfficeCode(code);

    res.json({
      success: true,
      office: office || null,
      existing_response: existingResponse || null,
      is_submitted: existingResponse?.status === 'completed',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 5. Upsert office
app.post('/api/offices', (req: Request, res: Response) => {
  try {
    const { office_code, office_name } = req.body;
    if (!office_code || !office_name) {
      return res.status(400).json({ success: false, error: 'كود المكتب واسم المكتب مطلوبان' });
    }
    const office = db.upsertOffice(req.body);
    res.json({ success: true, office });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 6. Responses List with Search & Filtering
app.get('/api/responses', (req: Request, res: Response) => {
  try {
    const {
      search,
      governorate,
      sector,
      postal_area,
      office_class,
      status,
      competitor,
      distance_range,
    } = req.query;

    const responses = db.getResponses({
      search: search as string,
      governorate: governorate as string,
      sector: sector as string,
      postal_area: postal_area as string,
      office_class: office_class as string,
      status: status as string,
      competitor: competitor as string,
      distance_range: distance_range as string,
    });

    res.json({ success: true, count: responses.length, responses });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 7. Single response details
app.get('/api/responses/:id', (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const response = db.getResponseById(id);
    if (!response) {
      return res.status(404).json({ success: false, error: 'الاستجابة غير موجودة' });
    }
    res.json({ success: true, response });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 8. Save Draft
app.post('/api/responses/draft', (req: Request, res: Response) => {
  try {
    const { answers } = req.body;
    if (!answers) {
      return res.status(400).json({ success: false, error: 'بيانات المسودة مطلوبة' });
    }
    const result = db.saveDraft(answers);
    res.json({ success: true, record: result.record });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(400).json({ success: false, error: message });
  }
});

// 9. Submit completed survey (Strict duplicate prevention enforced!)
app.post('/api/responses/submit', (req: Request, res: Response) => {
  try {
    const { answers, office } = req.body;
    if (!answers) {
      return res.status(400).json({ success: false, error: 'بيانات الاستبيان مطلوبة بالكامل' });
    }

    const result = db.submitSurvey(answers, office || {});
    if (!result.success) {
      return res.status(409).json({ success: false, error: result.error });
    }

    res.json({
      success: true,
      message: 'تم إرسال واعتماد الاستبيان بنجاح',
      response_id: result.record?.response_id,
      record: result.record,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 10. Dashboard Stats
app.get('/api/dashboard/stats', (_req: Request, res: Response) => {
  try {
    const stats = db.getDashboardStats();
    res.json({ success: true, stats });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 11. Export Excel (.xlsx) with filtering support
app.get('/api/export/excel', (req: Request, res: Response) => {
  try {
    const {
      office_class,
      governorate,
      sector,
      search,
    } = req.query;

    let responses = db.getResponses({
      governorate: governorate as string,
      sector: sector as string,
      office_class: office_class as string,
      search: search as string,
    });

    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `Egyptian_Post_Survey_${dateStr}.xlsx`;
    const sheetTitle = 'استبيان وحصر المكاتب البريدية';

    const buffer = db.exportToExcelBuffer(responses, sheetTitle);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    res.send(buffer);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 12. Export CSV with filtering support
app.get('/api/export/csv', (req: Request, res: Response) => {
  try {
    const {
      office_class,
      governorate,
      sector,
      search,
    } = req.query;

    const responses = db.getResponses({
      governorate: governorate as string,
      sector: sector as string,
      office_class: office_class as string,
      search: search as string,
    });

    const dateStr = new Date().toISOString().slice(0, 10);
    const filename = `Egyptian_Post_Survey_${dateStr}.csv`;

    const csvContent = db.exportToCsvString(responses);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    res.send(csvContent);
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 13. Gemini AI Office Audit & Analysis
app.post('/api/ai/audit-office', async (req: Request, res: Response) => {
  try {
    const { response_id, office_code, data } = req.body;

    let targetData = data;
    let targetOfficeCode = office_code;
    let targetOfficeName = '';

    if (!targetData && (response_id || office_code)) {
      const records = db.getResponses({ search: response_id || office_code });
      if (records.length > 0) {
        targetData = records[0].answers;
        targetOfficeCode = records[0].office_code;
        targetOfficeName = records[0].office_name;
      }
    }

    if (!targetData) {
      return res.status(400).json({
        success: false,
        error: 'بيانات المكتب غير متوفرة للتحليل والتدقيق.',
      });
    }

    // Sanitize input to enforce PII protection
    const sanitizedData = {
      office_code: targetData.office_code || targetOfficeCode,
      office_name: targetData.office_name || targetOfficeName,
      postal_code: targetData.postal_code,
      postal_sector: targetData.postal_sector,
      postal_area: targetData.postal_area,
      governorate_district: targetData.governorate_district,
      office_class: targetData.office_class,
      office_building_type: targetData.office_building_type,
      office_detailed_address: targetData.office_detailed_address,
      nearest_post_office_distance_km: targetData.nearest_post_office_distance_km,
      daily_customer_volume: targetData.daily_customer_volume,
      customer_economic_level: targetData.customer_economic_level,
      top_services_ranked: targetData.top_services_ranked,
      total_service_windows: targetData.total_service_windows,
      active_service_windows: targetData.active_service_windows,
      counter_employees: targetData.counter_employees,
      queue_system_status: targetData.queue_system_status,
      air_conditioning_status: targetData.air_conditioning_status,
      atm_status: targetData.atm_status,
      network_connection_type: targetData.network_connection_type,
      monthly_system_downtime_hours: targetData.monthly_system_downtime_hours,
      working_computers: targetData.working_computers,
      nonworking_computers: targetData.nonworking_computers,
      monthly_tx_pensions: targetData.monthly_tx_pensions,
      monthly_tx_regular_savings: targetData.monthly_tx_regular_savings,
      monthly_tx_super_savings: targetData.monthly_tx_super_savings,
      monthly_tx_instant_remittances: targetData.monthly_tx_instant_remittances,
      monthly_tx_gov_services: targetData.monthly_tx_gov_services,
      monthly_complaints_count: targetData.monthly_complaints_count,
      complaint_causes: targetData.complaint_causes,
      urgent_requirement_1: targetData.urgent_requirement_1,
      urgent_requirement_2: targetData.urgent_requirement_2,
    };

    const promptText = `قم بتحليل وتدقيق هذا المكتب البريدي بناءً على الأبعاد الستة المحددة:
البيانات التشغيلية للمكتب:
${JSON.stringify(sanitizedData, null, 2)}

المطلوب: توليد تقرير تدقيق تشغيلي شامل مع مؤشرات رقمية ونقاط تطوير محددة.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: promptText,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_AUDIT,
        temperature: 0.2,
        topP: 0.85,
        topK: 40,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overall_readiness_score: {
              type: Type.NUMBER,
              description: 'درجة الجاهزية التشغيلية للمكتب من 100',
            },
            status_summary: {
              type: Type.STRING,
              description: 'ملخص الحالة التشغيلية العام في سطرين',
            },
            dimensions_analysis: {
              type: Type.OBJECT,
              properties: {
                location_geography: {
                  type: Type.STRING,
                  description: 'تقييم الموقع الجغرافي والمسافة لأقرب مكتب بديل',
                },
                infrastructure_telecom: {
                  type: Type.STRING,
                  description: 'تقييم جودة الربط الشبكي، انقطاع السيستم، والـ ATM ونظام الانتظار',
                },
                manpower_windows: {
                  type: Type.STRING,
                  description: 'نسبة الشبابيك العاملة وتغطية القوى البشرية',
                },
                financial_indicators: {
                  type: Type.STRING,
                  description: 'تقييم حركة المعاملات وحجم الشمول المالي والخدمات الحكومية',
                },
                urgent_needs: {
                  type: Type.STRING,
                  description: 'الاحتياجات العاجلة والصيانة والتدريب البيعي',
                },
                citizen_satisfaction: {
                  type: Type.STRING,
                  description: 'تحليل الشكاوى ومستوى رضا العملاء',
                },
              },
              required: [
                'location_geography',
                'infrastructure_telecom',
                'manpower_windows',
                'financial_indicators',
                'urgent_needs',
                'citizen_satisfaction',
              ],
            },
            actionable_recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: '3 إلى 5 توصيات تنفيذية عاجلة لتطوير المكتب وزيادة العائد',
            },
            audit_verdict: {
              type: Type.STRING,
              description: 'القرار الرقابي: معتمد بكفاءة / يحتاج تدخل عاجل / قيد التطوير والمتابعة',
            },
          },
          required: [
            'overall_readiness_score',
            'status_summary',
            'dimensions_analysis',
            'actionable_recommendations',
            'audit_verdict',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      success: true,
      audit: parsed,
      office_code: sanitizedData.office_code,
      office_name: sanitizedData.office_name,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown AI audit error';
    console.error('AI Audit Error:', err);
    res.status(500).json({ success: false, error: message });
  }
});

// 14. Gemini AI National Executive Summary
app.post('/api/ai/executive-summary', async (req: Request, res: Response) => {
  try {
    const stats = db.getDashboardStats();
    const promptText = `قم بإعداد تقرير تنفيذي تحليلي شامل لنتائج حصر المكاتب البريدية على مستوى الجمهورية:
إحصائيات المنظومة الحالية:
${JSON.stringify(stats, null, 2)}

المطلوب: تقديم تقرير تنفيذي رسمي موجه للإدارة العليا بالهيئة يوضح نسب الإنجاز، مؤشرات استقرار الشبكة، فجوات القوى البشرية، وفرص الشمول المالي.`;

    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: promptText,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_AUDIT,
        temperature: 0.2,
        topP: 0.85,
        topK: 40,
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            executive_headline: {
              type: Type.STRING,
              description: 'عنوان التقرير التنفيذي الرسمي',
            },
            key_insights: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'أهم 4 نتائج ومؤشرات استراتيجية مستخلصة',
            },
            network_readiness_overview: {
              type: Type.STRING,
              description: 'تقييم جاهزية البنية التحتية والاتصالات',
            },
            financial_growth_opportunities: {
              type: Type.STRING,
              description: 'فرص نمو حسابات الشمول المالي والخدمات الرقمية والحوالات',
            },
            strategic_recommendations: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: 'توصيات استراتيجية للقطاعات البريدية والمناطق',
            },
          },
          required: [
            'executive_headline',
            'key_insights',
            'network_readiness_overview',
            'financial_growth_opportunities',
            'strategic_recommendations',
          ],
        },
      },
    });

    const parsed = JSON.parse(response.text || '{}');
    res.json({
      success: true,
      report: parsed,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown AI summary error';
    console.error('AI Executive Summary Error:', err);
    res.status(500).json({ success: false, error: message });
  }
});

// Vite Middleware for Development / Static Serve for Production
async function setupServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, () => {
    console.log(`[Egyptian Post Survey Server] running on http://localhost:${PORT}`);
  });
}

setupServer().catch(err => {
  console.error('Failed to start server:', err);
});
