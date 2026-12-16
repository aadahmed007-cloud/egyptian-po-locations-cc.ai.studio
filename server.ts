import express, { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { db } from './server/db';
import { DATA_DICTIONARY } from './src/data/dictionary';
import { extractCoordinatesFromGoogleMapsUrl, isValidEgyptCoord } from './src/utils/coordinates';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// --- Administrative Security & Authorization Layer ---

/**
 * Timing-safe string comparison using constant-time SHA-256 digests.
 * Handles inputs of any length without leaking timing or character length,
 * and prevents RangeError on differing buffer sizes.
 */
function safeCompareKeys(a: string | undefined | null, b: string | undefined | null): boolean {
  if (!a || !b) return false;
  const bufA = crypto.createHash('sha256').update(String(a)).digest();
  const bufB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(bufA, bufB);
}

// In-Memory Active Admin Sessions Store (Ephemeral, Server-Managed)
interface AdminSession {
  createdAt: number;
  expiresAt: number;
}
const activeSessions = new Map<string, AdminSession>();
const SESSION_TTL_MS = 12 * 60 * 60 * 1000; // 12 hours TTL

// Periodic garbage collection of expired sessions
setInterval(() => {
  const now = Date.now();
  for (const [token, session] of activeSessions.entries()) {
    if (session.expiresAt <= now) {
      activeSessions.delete(token);
    }
  }
}, 60 * 60 * 1000).unref();

/**
 * Strict Administrative Authorization Middleware.
 * Eliminates all spoofable browser headers (Sec-Fetch-Site, Origin, Referer, Host).
 * Never accepts requests merely because they appear to be same-origin.
 * Validates against active server-managed sessions OR direct server ADMIN_API_KEY.
 * Fails securely if ADMIN_API_KEY is not configured.
 */
const requireAdminAuth = (req: Request, res: Response, next: () => void) => {
  const authHeader = req.headers['authorization'] || '';
  const adminKeyHeader = req.headers['x-admin-key'] as string | undefined;
  const bearerToken = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  const providedKey = (adminKeyHeader || bearerToken || '').trim();
  if (!providedKey) {
    return res.status(401).json({
      success: false,
      error: 'غير مصرح بالوصول: يتطلب هذا الإجراء صلاحيات إدارية موثقة (Unauthorized Admin Access)',
    });
  }

  // 1. Verify against active server-managed session tokens
  const session = activeSessions.get(providedKey);
  if (session && session.expiresAt > Date.now()) {
    return next();
  }

  // 2. Verify against configured server environment ADMIN_API_KEY
  const serverAdminKey = process.env.ADMIN_API_KEY;
  if (serverAdminKey && safeCompareKeys(providedKey, serverAdminKey)) {
    return next();
  }

  return res.status(401).json({
    success: false,
    error: 'غير مصرح بالوصول: مفتاح الصلاحيات الإدارية غير صالح أو منتهي الصلاحية (Invalid or Expired Admin Credentials)',
  });
};

// In-Memory Sliding-Window Rate Limiter for AI endpoints
interface RateLimitRecord {
  timestamps: number[];
}
const aiRateLimitMap = new Map<string, RateLimitRecord>();
const AI_WINDOW_MS = 60 * 1000; // 1 minute
const AI_MAX_REQUESTS_PER_MINUTE = 15;
const AI_MAX_PAYLOAD_CHARS = 50_000; // 50 KB max text payload

const aiRateLimiter = (req: Request, res: Response, next: () => void) => {
  const clientIp = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
  const now = Date.now();

  const payloadStr = JSON.stringify(req.body || '');
  if (payloadStr.length > AI_MAX_PAYLOAD_CHARS) {
    return res.status(413).json({
      success: false,
      error: 'حجم البيانات المدخلة يتجاوز الحد المسموح به لعمليات التدقيق الذكي (Payload Too Large).',
    });
  }

  const record = aiRateLimitMap.get(clientIp) || { timestamps: [] };
  record.timestamps = record.timestamps.filter(ts => now - ts < AI_WINDOW_MS);

  if (record.timestamps.length >= AI_MAX_REQUESTS_PER_MINUTE) {
    const oldest = record.timestamps[0];
    const retryAfterSec = Math.ceil((AI_WINDOW_MS - (now - oldest)) / 1000);
    res.setHeader('Retry-After', retryAfterSec);
    return res.status(429).json({
      success: false,
      error: `تم تجاوز معدل الطلبات المسموح به لخدمة التدقيق الذكي (${AI_MAX_REQUESTS_PER_MINUTE} طلب/دقيقة). يرجى المحاولة بعد ${retryAfterSec} ثانية.`,
    });
  }

  record.timestamps.push(now);
  aiRateLimitMap.set(clientIp, record);
  next();
};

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

// --- Authentication Management Endpoints ---

// Auth 1: Admin Login
app.post('/api/auth/login', (req: Request, res: Response) => {
  try {
    const { admin_key } = req.body || {};
    const serverAdminKey = process.env.ADMIN_API_KEY;

    if (!serverAdminKey) {
      console.error('[Security] ADMIN_API_KEY environment variable is not configured');
      return res.status(500).json({
        success: false,
        error: 'خدمة التحقق الإداري غير مهيأة على الخادم حالياً',
      });
    }

    if (!admin_key || !safeCompareKeys(admin_key, serverAdminKey)) {
      return res.status(401).json({
        success: false,
        error: 'مفتاح الإدارة غير صالح (Invalid Admin Key)',
      });
    }

    const sessionToken = crypto.randomBytes(32).toString('hex');
    activeSessions.set(sessionToken, {
      createdAt: Date.now(),
      expiresAt: Date.now() + SESSION_TTL_MS,
    });

    res.json({
      success: true,
      token: sessionToken,
      expires_in: SESSION_TTL_MS / 1000,
      message: 'تم تسجيل الدخول الإداري بنجاح',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// Auth 2: Verify active session status
app.get('/api/auth/status', (req: Request, res: Response) => {
  const authHeader = req.headers['authorization'] || '';
  const adminKeyHeader = req.headers['x-admin-key'] as string | undefined;
  const bearerToken = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const providedKey = (adminKeyHeader || bearerToken || '').trim();

  if (!providedKey) {
    return res.json({ success: true, authenticated: false });
  }

  const session = activeSessions.get(providedKey);
  const isValidSession = !!session && session.expiresAt > Date.now();
  const serverAdminKey = process.env.ADMIN_API_KEY;
  const isValidDirectKey = !!serverAdminKey && safeCompareKeys(providedKey, serverAdminKey);

  res.json({
    success: true,
    authenticated: isValidSession || isValidDirectKey,
  });
});

// Auth 3: Logout
app.post('/api/auth/logout', (req: Request, res: Response) => {
  const authHeader = req.headers['authorization'] || '';
  const adminKeyHeader = req.headers['x-admin-key'] as string | undefined;
  const bearerToken = typeof authHeader === 'string' && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  const providedKey = (adminKeyHeader || bearerToken || '').trim();

  if (providedKey) {
    activeSessions.delete(providedKey);
  }
  res.json({ success: true, message: 'تم تسجيل الخروج بنجاح' });
});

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
      existing_response: existingResponse ? {
        response_id: existingResponse.response_id,
        status: existingResponse.status,
      } : null,
      is_submitted: existingResponse?.status === 'completed',
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 5. Upsert office (Protected Admin Route)
app.post('/api/offices', requireAdminAuth, (req: Request, res: Response) => {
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

// Helper: Strict SSRF-safe allowlist for Google Maps URLs
function parseAllowedGoogleMapsUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return null;
    const host = parsed.hostname.toLowerCase();
    if (host === 'maps.app.goo.gl' || host === 'maps.google.com') {
      return parsed;
    }
    if ((host === 'goo.gl' || host === 'www.google.com' || host === 'google.com') && parsed.pathname.startsWith('/maps')) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

async function resolveGoogleMapsShortUrl(initialUrl: string): Promise<{
  resolvedUrl: string;
  lat?: number;
  lng?: number;
}> {
  let currentUrl = initialUrl;
  for (let hop = 0; hop < 4; hop++) {
    const allowed = parseAllowedGoogleMapsUrl(currentUrl);
    if (!allowed) break;

    const direct = extractCoordinatesFromGoogleMapsUrl(currentUrl);
    if (direct.isExact) {
      return { resolvedUrl: currentUrl, lat: direct.lat, lng: direct.lng };
    }

    try {
      const response = await fetch(allowed.toString(), {
        method: 'GET',
        redirect: 'manual',
        signal: AbortSignal.timeout(4500),
        headers: { 'User-Agent': 'EgyptianPostSurveyEngine/1.0' },
      });

      const location = response.headers.get('location');
      if (location && response.status >= 300 && response.status < 400) {
        const nextUrl = new URL(location, allowed.toString()).toString();
        if (!parseAllowedGoogleMapsUrl(nextUrl)) {
          break;
        }
        currentUrl = nextUrl;
        continue;
      }
      break;
    } catch {
      break;
    }
  }

  const finalCheck = extractCoordinatesFromGoogleMapsUrl(currentUrl);
  return finalCheck.isExact
    ? { resolvedUrl: currentUrl, lat: finalCheck.lat, lng: finalCheck.lng }
    : { resolvedUrl: currentUrl };
}

// 5b. Resolve Google Maps short link (SSRF-safe allowlist)
app.post('/api/utils/resolve-maps-url', aiRateLimiter, async (req: Request, res: Response) => {
  try {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl) {
      return res.status(400).json({ success: false, error: 'يرجى إدخال رابط خرائط جوجل.' });
    }

    const isHttpUrl = rawUrl.includes('://');
    if (isHttpUrl && !parseAllowedGoogleMapsUrl(rawUrl)) {
      return res.status(400).json({
        success: false,
        error: 'الرابط غير صالح: يُسمح فقط بروابط خرائط جوجل الرسمية (Google Maps HTTPS) أو الإحداثيات الجغرافية داخل مصر.',
      });
    }

    const direct = extractCoordinatesFromGoogleMapsUrl(rawUrl);
    if (direct.isExact) {
      return res.json({
        success: true,
        isExact: true,
        resolved_url: `https://www.google.com/maps?q=${direct.lat},${direct.lng}`,
        lat: direct.lat,
        lng: direct.lng,
        coordinates: { lat: direct.lat, lng: direct.lng },
      });
    }

    if (!isHttpUrl || !parseAllowedGoogleMapsUrl(rawUrl)) {
      return res.status(400).json({
        success: false,
        error: 'الرابط غير صالح: يُسمح فقط بروابط خرائط جوجل الرسمية (Google Maps HTTPS) أو الإحداثيات الجغرافية داخل مصر.',
      });
    }

    const resolved = await resolveGoogleMapsShortUrl(rawUrl);
    if (resolved.lat !== undefined && resolved.lng !== undefined) {
      return res.json({
        success: true,
        isExact: true,
        resolved_url: `https://www.google.com/maps?q=${resolved.lat},${resolved.lng}`,
        lat: resolved.lat,
        lng: resolved.lng,
        coordinates: { lat: resolved.lat, lng: resolved.lng },
      });
    }

    return res.status(422).json({
      success: false,
      error: 'تعذر استخراج إحداثيات دقيقة داخل مصر من هذا الرابط. يُرجى نسخ الرابط الكامل الذي يحتوي على الإحداثيات أو إدخال (خط العرض, خط الطول).',
    });
  } catch {
    res.status(500).json({ success: false, error: 'حدث خطأ أثناء معالجة رابط الخريطة.' });
  }
});

// 5c. Update exact geographic location for an office (Protected Admin Route)
app.patch('/api/offices/:code/location', requireAdminAuth, async (req: Request, res: Response) => {
  try {
    const code = decodeURIComponent(req.params.code || '').trim();
    const { google_maps_url, latitude, longitude, office_detailed_address } = req.body || {};
    const cleanAddress = typeof office_detailed_address === 'string' ? office_detailed_address.trim() : undefined;

    let finalLat: number | undefined;
    let finalLng: number | undefined;

    if (latitude !== undefined && longitude !== undefined) {
      const parsedLat = Number(latitude);
      const parsedLng = Number(longitude);
      if (!isValidEgyptCoord(parsedLat, parsedLng)) {
        return res.status(400).json({
          success: false,
          error: 'الإحداثيات المدخلة خارج النطاق الجغرافي لمصر.',
        });
      }
      finalLat = Number(parsedLat.toFixed(6));
      finalLng = Number(parsedLng.toFixed(6));
    } else if (typeof google_maps_url === 'string' && google_maps_url.trim()) {
      const rawInput = google_maps_url.trim();
      const isHttpUrl = rawInput.includes('://');
      if (isHttpUrl && !parseAllowedGoogleMapsUrl(rawInput)) {
        return res.status(400).json({
          success: false,
          error: 'يُسمح فقط بروابط خرائط جوجل الرسمية (Google Maps HTTPS) أو إدخال الإحداثيات مباشرة.',
        });
      }
      const extracted = extractCoordinatesFromGoogleMapsUrl(rawInput);
      if (extracted.isExact) {
        finalLat = extracted.lat;
        finalLng = extracted.lng;
      } else if (parseAllowedGoogleMapsUrl(rawInput)) {
        const resolved = await resolveGoogleMapsShortUrl(rawInput);
        if (resolved.lat !== undefined && resolved.lng !== undefined) {
          finalLat = resolved.lat;
          finalLng = resolved.lng;
        }
      }
    }

    if (finalLat === undefined || finalLng === undefined) {
      return res.status(400).json({
        success: false,
        error: 'يرجى إدخال رابط خرائط جوجل صالح يحتوي على إحداثيات داخل مصر أو كتابة الإحداثيات (مثال: 30.0528, 31.2475).',
      });
    }

    const canonicalMapsUrl = `https://www.google.com/maps?q=${finalLat},${finalLng}`;
    const updated = db.updateOfficeLocation(code, canonicalMapsUrl, cleanAddress);
    if (!updated.success) {
      return res.status(404).json({ success: false, error: updated.error || 'المكتب غير موجود.' });
    }

    res.json({
      success: true,
      google_maps_url: canonicalMapsUrl,
      coordinates: { lat: finalLat, lng: finalLng },
      office: updated.office,
      response: updated.response,
    });
  } catch {
    res.status(500).json({ success: false, error: 'تعذر تحديث الموقع الجغرافي للمكتب.' });
  }
});

// 6. Responses List with Search & Filtering (Protected Admin Route)
app.get('/api/responses', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const {
      search,
      governorate,
      sector,
      postal_area,
      office_class,
      status,
      operational_status,
      competitor,
      distance_range,
      pension_volume,
    } = req.query;

    const responses = db.getResponses({
      search: search as string,
      governorate: governorate as string,
      sector: sector as string,
      postal_area: postal_area as string,
      office_class: office_class as string,
      status: status as string,
      operational_status: operational_status as string,
      competitor: competitor as string,
      distance_range: distance_range as string,
      pension_volume: pension_volume as string,
    });

    res.json({ success: true, count: responses.length, responses });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 7. Single response details (Protected Admin Route)
app.get('/api/responses/:id', requireAdminAuth, (req: Request, res: Response) => {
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

// 11. Export Excel (.xlsx) with filtering support (Protected Admin Route)
app.get('/api/export/excel', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const {
      office_class,
      governorate,
      sector,
      postal_area,
      status,
      operational_status,
      distance_range,
      pension_volume,
      search,
    } = req.query;

    let responses = db.getResponses({
      governorate: governorate as string,
      sector: sector as string,
      postal_area: postal_area as string,
      office_class: office_class as string,
      status: status as string,
      operational_status: operational_status as string,
      distance_range: distance_range as string,
      pension_volume: pension_volume as string,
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

// 12. Export CSV with filtering support (Protected Admin Route)
app.get('/api/export/csv', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const {
      office_class,
      governorate,
      sector,
      status,
      operational_status,
      distance_range,
      search,
    } = req.query;

    const responses = db.getResponses({
      governorate: governorate as string,
      sector: sector as string,
      office_class: office_class as string,
      status: status as string,
      operational_status: operational_status as string,
      distance_range: distance_range as string,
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

// 12.1 Operational Alerts: Get Below Average Pension Offices (Protected Admin Route)
app.get('/api/alerts/pension-deficit', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const thresholdParam = req.query.threshold ? Number(req.query.threshold) : undefined;
    const stats = db.getBelowAveragePensionOffices(thresholdParam);
    res.json({ success: true, ...stats });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 12.2 Operational Alerts: Get History (Protected Admin Route)
app.get('/api/alerts/history', requireAdminAuth, (_req: Request, res: Response) => {
  try {
    const history = db.getAlertsHistory();
    res.json({ success: true, count: history.length, history });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 12.3 Operational Alerts: Dispatch Alert (Bulk or Single) (Protected Admin Route)
app.post('/api/alerts/dispatch', requireAdminAuth, (req: Request, res: Response) => {
  try {
    const { target_office_codes, custom_message, dispatched_by, channels, threshold } = req.body;
    const alertRecord = db.dispatchPensionAlert({
      targetOfficeCodes: target_office_codes,
      customMessage: custom_message,
      dispatchedBy: dispatched_by,
      channels,
      customThreshold: threshold ? Number(threshold) : undefined,
    });
    res.json({
      success: true,
      message: 'تم إرسال التنبيهات التشغيلية بنجاح وتوثيقها في النظام',
      alert: alertRecord,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    res.status(500).json({ success: false, error: message });
  }
});

// 13. Gemini AI Office Audit & Analysis (Protected & Rate Limited)
app.post('/api/ai/audit-office', requireAdminAuth, aiRateLimiter, async (req: Request, res: Response) => {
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

    let parsedAudit: Record<string, unknown> = {};
    try {
      const rawText = (response.text || '{}').trim();
      const cleanJson = rawText.replace(/^```json\s*/i, '').replace(/^```\s*/i, '').replace(/\s*```$/i, '').trim();
      parsedAudit = JSON.parse(cleanJson);
    } catch {
      console.error('Failed to parse Gemini response JSON safely');
      return res.status(502).json({
        success: false,
        error: 'تعذر معالجة استجابة الذكاء الاصطناعي بتنسيق سليم. يرجى إعادة المحاولة.',
      });
    }

    res.json({
      success: true,
      audit: parsedAudit,
      office_code: sanitizedData.office_code,
      office_name: sanitizedData.office_name,
    });
  } catch (err: unknown) {
    // Avoid leaking internal API keys, tokens, or system paths to client
    const safeMsg = 'حدث خطأ أثناء إجراء التدقيق الآلي للمكتب. يرجى المحاولة لاحقاً.';
    console.error('AI Audit Error');
    res.status(500).json({ success: false, error: safeMsg });
  }
});

// 14. Gemini Maps Grounding Intelligence (gemini-4-hydrogen + google_maps tool)
app.post('/api/ai/maps-grounding', requireAdminAuth, aiRateLimiter, async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        success: false,
        error: 'مفتاح Gemini API غير مهيأ في إعدادات الخادم (Settings > Secrets).',
      });
    }

    const {
      office_name,
      office_code,
      governorate,
      address,
      latitude,
      longitude,
      query,
    } = req.body || {};

    const cleanOfficeName = typeof office_name === 'string' ? office_name.trim() : '';
    const cleanGov = typeof governorate === 'string' ? governorate.trim() : '';
    const cleanAddress = typeof address === 'string' ? address.trim() : '';
    const cleanQuery = typeof query === 'string' ? query.trim() : '';
    const cleanCode = typeof office_code === 'string' ? office_code.trim() : '';

    if (!cleanQuery && !cleanOfficeName && !cleanGov) {
      return res.status(400).json({
        success: false,
        error: 'يرجى تحديد اسم المكتب أو المحافظة أو نص الاستعلام الجغرافي.',
      });
    }

    const parsedLat = typeof latitude === 'number' ? latitude : Number(latitude);
    const parsedLng = typeof longitude === 'number' ? longitude : Number(longitude);
    const hasValidCoords =
      Number.isFinite(parsedLat) &&
      Number.isFinite(parsedLng) &&
      parsedLat >= -90 &&
      parsedLat <= 90 &&
      parsedLng >= -180 &&
      parsedLng <= 180;

    const locationContext = [
      cleanOfficeName ? `اسم المكتب: ${cleanOfficeName}` : '',
      cleanCode ? `كود المكتب: ${cleanCode}` : '',
      cleanGov ? `المحافظة: ${cleanGov}` : '',
      cleanAddress ? `العنوان المسجل: ${cleanAddress}` : '',
      hasValidCoords ? `الإحداثيات الجغرافية التقريبية: (${parsedLat.toFixed(6)}, ${parsedLng.toFixed(6)})` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const userQuestion =
      cleanQuery ||
      'حدّد الموقع الفعلي وأبرز المعالم المحيطة، ومحطات النقل، والبنوك أو ماكينات الـ ATM القريبة، وأقرب مكاتب بريد مصر أو فروع شركات الشحن المنافسة في هذا النطاق.';

    const inputPrompt = `الموقع المستهدف للتحليل الميداني للبريد المصري:
${locationContext}

الاستعلام المطلوب من بيانات خرائط جوجل الحية:
${userQuestion}`;

    const googleMapsTool: { type: 'google_maps'; latitude?: number; longitude?: number } =
      hasValidCoords
        ? { type: 'google_maps', latitude: parsedLat, longitude: parsedLng }
        : { type: 'google_maps' };

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      input: inputPrompt,
      system_instruction:
        'أنت محلل جغرافي وميداني لمنظومة مكاتب البريد المصري. اعتمد حصرياً على بيانات خرائط جوجل (Google Maps) الحية للإجابة بدقة وموضوعية باللغة العربية الفصحى المنسقة بصيغة Markdown. لا تختلق أماكن أو إحداثيات غير موجودة في نتائج الخرائط، وتجنب تماماً ذكر أي بيانات شخصية للمواطنين.',
      tools: [googleMapsTool],
      store: false,
    });

    interface GroundedPlace {
      name?: string;
      url: string;
      reviewSnippets?: unknown[];
    }

    const placesByUrl = new Map<string, GroundedPlace>();
    for (const step of interaction.steps ?? []) {
      if (step.type === 'google_maps_result') {
        for (const resultItem of step.result ?? []) {
          for (const place of resultItem.places ?? []) {
            if (place.url) {
              placesByUrl.set(place.url, {
                name: place.name,
                url: place.url,
                reviewSnippets: place.review_snippets,
              });
            }
          }
        }
      } else if (step.type === 'model_output') {
        for (const block of step.content ?? []) {
          if (block.type === 'text') {
            for (const ann of block.annotations ?? []) {
              if (ann.type === 'place_citation' && ann.url && !placesByUrl.has(ann.url)) {
                placesByUrl.set(ann.url, {
                  name: ann.name,
                  url: ann.url,
                  reviewSnippets: ann.review_snippets,
                });
              } else if (ann.type === 'url_citation' && ann.url && !placesByUrl.has(ann.url)) {
                placesByUrl.set(ann.url, {
                  name: ann.title,
                  url: ann.url,
                });
              }
            }
          }
        }
      }
    }

    res.json({
      success: true,
      summary: interaction.output_text || '',
      places: Array.from(placesByUrl.values()),
      coordinates_used: hasValidCoords ? { latitude: parsedLat, longitude: parsedLng } : null,
    });
  } catch (err: unknown) {
    console.error('Maps Grounding Error');
    const errMsg = err instanceof Error ? err.message : '';
    if (errMsg.includes('PERMISSION_DENIED') || errMsg.includes('API_KEY_INVALID') || errMsg.includes('403')) {
      return res.status(403).json({
        success: false,
        error: 'تعذر التحقق من مفتاح Gemini API. يرجى مراجعة الإعدادات في Settings > Secrets.',
      });
    }
    if (errMsg.includes('RESOURCE_EXHAUSTED') || errMsg.includes('429')) {
      return res.status(429).json({
        success: false,
        error: 'تم استنفاد حصة الطلبات المتاحة مؤقتاً لخدمة الذكاء الاصطناعي.',
      });
    }
    res.status(500).json({
      success: false,
      error: 'تعذر جلب البيانات الجغرافية الحية من خرائط جوجل حالياً. يرجى المحاولة لاحقاً.',
    });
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

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`[Egyptian Post Survey Server] running on http://0.0.0.0:${PORT}`);
  });
}

// Export Express application and activeSessions map for modular security testing
export { app, activeSessions };

const isTest = process.env.NODE_ENV === 'test' || process.argv.some(arg => arg.includes('--test'));
if (!isTest) {
  setupServer().catch(err => {
    console.error('Failed to start server:', err);
  });
}
