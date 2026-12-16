import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import http from 'http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Configure test environment variables BEFORE importing server
const TEST_ADMIN_KEY = 'test-secret-audit-key-2026-safe';
process.env.ADMIN_API_KEY = TEST_ADMIN_KEY;
process.env.NODE_ENV = 'test';

// Import Express application and activeSessions map after setting environment
import { app, activeSessions } from '../server';
import { extractCoordinatesFromGoogleMapsUrl } from '../src/utils/coordinates';

let server: http.Server;
let baseUrl = '';

before(async () => {
  await new Promise<void>((resolve) => {
    server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      if (address && typeof address === 'object') {
        baseUrl = `http://127.0.0.1:${address.port}`;
      }
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    if (typeof server.closeAllConnections === 'function') {
      server.closeAllConnections();
    }
    await new Promise<void>((resolve) => {
      server.close(() => resolve());
    });
  }
});

// 1. No credentials → HTTP 401
test('1. Request with no credentials to protected endpoint returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/responses`);
  assert.equal(res.status, 401, 'Unauthenticated request must return 401');
  const data = await res.json();
  assert.equal(data.success, false);
});

// 2. Fake "Sec-Fetch-Site" → HTTP 401
test('2. Request with fake Sec-Fetch-Site: same-origin returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/alerts/dispatch`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
    },
    body: JSON.stringify({
      target_office_codes: ['01001'],
      custom_message: 'spoofed alert attempt',
    }),
  });
  assert.equal(res.status, 401, 'Sec-Fetch-Site header spoofing must NOT authorize request');
  const data = await res.json();
  assert.equal(data.success, false);
});

// 3. Fake "Origin" → HTTP 401
test('3. Request with fake Origin header returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/export/excel`, {
    headers: {
      Origin: 'http://127.0.0.1',
    },
  });
  assert.equal(res.status, 401, 'Origin header spoofing must NOT authorize export');
});

// 4. Fake "Referer" → HTTP 401
test('4. Request with fake Referer and Host headers returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/export/csv`, {
    headers: {
      Referer: 'http://127.0.0.1/dashboard',
      Host: '127.0.0.1',
    },
  });
  assert.equal(res.status, 401, 'Referer/Host header spoofing must NOT authorize export');
});

// 5. Old hardcoded key → HTTP 401
test('5. Request using old hardcoded key eg-post-admin-internal-2026 returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/offices`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-key': 'eg-post-admin-internal-2026',
    },
    body: JSON.stringify({
      office_code: 'TEST-REJECT-99',
      office_name: 'مكتب مرفوض لا يجب إنشاؤه',
    }),
  });
  assert.equal(res.status, 401, 'Old hardcoded key must be strictly rejected with 401');
  const data = await res.json();
  assert.equal(data.success, false);
});

// 6. Query-parameter auth "?auth=valid-key" → HTTP 401
test('6. Request using ?auth= query parameter returns HTTP 401 (Query param auth completely disallowed)', async () => {
  const csvRes = await fetch(`${baseUrl}/api/export/csv?auth=${TEST_ADMIN_KEY}`);
  assert.equal(csvRes.status, 401, 'CSV export via ?auth= query parameter must be rejected');

  const excelRes = await fetch(`${baseUrl}/api/export/excel?auth=${TEST_ADMIN_KEY}`);
  assert.equal(excelRes.status, 401, 'Excel export via ?auth= query parameter must be rejected');

  const responsesRes = await fetch(`${baseUrl}/api/responses?auth=${TEST_ADMIN_KEY}`);
  assert.equal(responsesRes.status, 401, 'Responses API via ?auth= query parameter must be rejected');
});

// 7. Missing ADMIN_API_KEY → HTTP 401 / fails securely
test('7. Missing ADMIN_API_KEY environment variable fails securely (HTTP 401 / 500)', async () => {
  const savedKey = process.env.ADMIN_API_KEY;
  try {
    delete process.env.ADMIN_API_KEY;

    // Direct key authentication must fail when env var is missing
    const authRes = await fetch(`${baseUrl}/api/alerts/history`, {
      headers: { 'x-admin-key': TEST_ADMIN_KEY },
    });
    assert.equal(authRes.status, 401, 'Missing ADMIN_API_KEY must not authorize requests');

    // Admin login must fail securely when env var is missing
    const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ admin_key: TEST_ADMIN_KEY }),
    });
    assert.equal(loginRes.status, 500, 'Login must report unconfigured server state rather than bypassing');
    const loginData = await loginRes.json();
    assert.equal(loginData.success, false);
  } finally {
    process.env.ADMIN_API_KEY = savedKey;
  }
});

// 8. Valid configured ADMIN_API_KEY → authorized (HTTP 200)
test('8. Request using valid configured ADMIN_API_KEY is authorized (HTTP 200)', async () => {
  const res = await fetch(`${baseUrl}/api/alerts/history`, {
    headers: {
      'x-admin-key': TEST_ADMIN_KEY,
    },
  });
  assert.equal(res.status, 200, 'Valid configured admin key must be accepted');
  const data = await res.json();
  assert.equal(data.success, true);
  assert.ok(Array.isArray(data.history));
});

// 9. Valid session token → authorized (HTTP 200)
test('9. Valid session token from /api/auth/login is authorized (HTTP 200)', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ admin_key: TEST_ADMIN_KEY }),
  });
  assert.equal(loginRes.status, 200);
  const loginData = await loginRes.json();
  assert.equal(loginData.success, true);
  assert.ok(loginData.token);

  const sessionToken = loginData.token;
  const res = await fetch(`${baseUrl}/api/responses`, {
    headers: { 'x-admin-key': sessionToken },
  });
  assert.equal(res.status, 200, 'Valid session token must authorize requests');
  const data = await res.json();
  assert.equal(data.success, true);
});

// 10. Invalid session token → HTTP 401
test('10. Invalid session token returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/responses`, {
    headers: { 'x-admin-key': 'non-existent-random-token-xyz-123' },
  });
  assert.equal(res.status, 401, 'Invalid session token must return 401');
  const data = await res.json();
  assert.equal(data.success, false);
});

// 11. Expired session → HTTP 401
test('11. Expired session token returns HTTP 401', async () => {
  const expiredToken = 'expired-test-session-token-999';
  activeSessions.set(expiredToken, {
    createdAt: Date.now() - 100000,
    expiresAt: Date.now() - 1000, // expired 1s ago
  });

  const res = await fetch(`${baseUrl}/api/responses`, {
    headers: { 'x-admin-key': expiredToken },
  });
  assert.equal(res.status, 401, 'Expired session token must return 401');
  const data = await res.json();
  assert.equal(data.success, false);

  activeSessions.delete(expiredToken);
});

// 12. /api/responses without auth → HTTP 401
test('12. Protected /api/responses without credentials returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/responses`);
  assert.equal(res.status, 401);
  const data = await res.json();
  assert.equal(data.success, false);
});

// 13. /api/responses/:id without auth → HTTP 401
test('13. Protected /api/responses/:id without credentials returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/responses/resp-0001`);
  assert.equal(res.status, 401);
  const data = await res.json();
  assert.equal(data.success, false);
});

// 14. /api/alerts/history without auth → HTTP 401
test('14. Protected /api/alerts/history without credentials returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/alerts/history`);
  assert.equal(res.status, 401);
  const data = await res.json();
  assert.equal(data.success, false);
});

// 15. /api/alerts/pension-deficit without auth → HTTP 401
test('15. Protected /api/alerts/pension-deficit without credentials returns HTTP 401', async () => {
  const res = await fetch(`${baseUrl}/api/alerts/pension-deficit`);
  assert.equal(res.status, 401);
  const data = await res.json();
  assert.equal(data.success, false);
});

// 16. Public field submission still works (HTTP 200)
test('16. Public field survey submission still works without credentials (HTTP 200)', async () => {
  const testOfficeCode = `FIELD-PUB-${Date.now()}`;
  const res = await fetch(`${baseUrl}/api/responses/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      answers: {
        office_code: testOfficeCode,
        office_name: 'مكتب التحقق الميداني العام',
        governorate_district: 'القاهرة',
        postal_sector: 'قطاع بريد القاهرة',
        postal_area: 'منطقة بريد وسط القاهرة',
        monthly_tx_pensions: 2200,
      },
      office: {
        office_code: testOfficeCode,
        office_name: 'مكتب التحقق الميداني العام',
      },
    }),
  });
  assert.equal(res.status, 200, 'Field submission must succeed publicly without admin credentials');
  const data = await res.json();
  assert.equal(data.success, true);
  assert.ok(data.response_id);
});

// 17. Public draft still works (HTTP 200)
test('17. Public survey draft still works without credentials (HTTP 200)', async () => {
  const testDraftCode = `DRAFT-PUB-${Date.now()}`;
  const res = await fetch(`${baseUrl}/api/responses/draft`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      answers: {
        office_code: testDraftCode,
        office_name: 'مسودة مكتب عامة',
      },
    }),
  });
  assert.equal(res.status, 200, 'Saving survey draft must succeed publicly without admin credentials');
  const data = await res.json();
  assert.equal(data.success, true);
});

// 18. Export works with authenticated session
test('18. Export works with authenticated session token (HTTP 200)', async () => {
  // Login to get session token
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ admin_key: TEST_ADMIN_KEY }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();
  assert.ok(token);

  // Authenticated CSV export
  const csvRes = await fetch(`${baseUrl}/api/export/csv`, {
    headers: { 'x-admin-key': token },
  });
  assert.equal(csvRes.status, 200, 'CSV export with valid session must return HTTP 200');
  const csvText = await csvRes.text();
  assert.ok(csvText.includes('كود المكتب'), 'CSV content must contain expected Arabic headers');

  // Authenticated Excel export
  const excelRes = await fetch(`${baseUrl}/api/export/excel`, {
    headers: { 'x-admin-key': token },
  });
  assert.equal(excelRes.status, 200, 'Excel export with valid session must return HTTP 200');
  const excelBuffer = await excelRes.arrayBuffer();
  assert.ok(excelBuffer.byteLength > 0, 'Excel file buffer must not be empty');
});

// 19. Export fails without authentication (HTTP 401)
test('19. Export fails without authentication (HTTP 401)', async () => {
  const csvRes = await fetch(`${baseUrl}/api/export/csv`);
  assert.equal(csvRes.status, 401, 'CSV export without auth must return 401');

  const excelRes = await fetch(`${baseUrl}/api/export/excel`);
  assert.equal(excelRes.status, 401, 'Excel export without auth must return 401');
});

// 20. No ADMIN_API_KEY appears anywhere in "src/" or production "dist/"
test('20. No ADMIN_API_KEY or permanent secret appears anywhere in src/ or production dist/', () => {
  const rootDir = path.resolve(__dirname, '..');
  const srcDir = path.join(rootDir, 'src');
  const distDir = path.join(rootDir, 'dist');

  function checkDirForSecrets(dir: string) {
    if (!fs.existsSync(dir)) return;
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        checkDirForSecrets(fullPath);
      } else if (entry.isFile() && /\.(js|css|html|ts|tsx|json)$/.test(entry.name)) {
        const content = fs.readFileSync(fullPath, 'utf8');
        assert.ok(
          !content.includes('eg-post-admin-internal-2026'),
          `Old hardcoded key found in ${fullPath}`
        );
        if (dir.includes('dist') || !fullPath.endsWith('.d.ts')) {
          assert.ok(
            !content.includes(TEST_ADMIN_KEY),
            `Test admin key leaked into ${fullPath}`
          );
        }
      }
    }
  }

  checkDirForSecrets(srcDir);
  checkDirForSecrets(distDir);
});

// 21. Protected /api/ai/maps-grounding rejects unauthenticated and spoofed requests (HTTP 401)
test('21. Protected /api/ai/maps-grounding without credentials or with spoofed headers returns HTTP 401', async () => {
  const noAuthRes = await fetch(`${baseUrl}/api/ai/maps-grounding`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ office_name: 'مكتب القاهرة الرئيسي', governorate: 'القاهرة' }),
  });
  assert.equal(noAuthRes.status, 401, 'Unauthenticated Maps Grounding request must return 401');

  const spoofedRes = await fetch(`${baseUrl}/api/ai/maps-grounding`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
      Origin: 'http://127.0.0.1',
    },
    body: JSON.stringify({ office_name: 'مكتب القاهرة الرئيسي', governorate: 'القاهرة' }),
  });
  assert.equal(spoofedRes.status, 401, 'Spoofed Origin/Sec-Fetch-Site must not authorize Maps Grounding');
});

// 22. Authenticated /api/ai/maps-grounding validates empty input cleanly (HTTP 400 or 500 if key absent)
test('22. Authenticated /api/ai/maps-grounding passes auth and validates required context', async () => {
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ admin_key: TEST_ADMIN_KEY }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  const savedGeminiKey = process.env.GEMINI_API_KEY;
  process.env.GEMINI_API_KEY = 'dummy-test-key-validation-only';
  try {
    const emptyRes = await fetch(`${baseUrl}/api/ai/maps-grounding`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-key': token,
      },
      body: JSON.stringify({}),
    });
    assert.equal(emptyRes.status, 400, 'Empty location/query payload must return 400');
    const data = await emptyRes.json();
    assert.equal(data.success, false);
  } finally {
    if (savedGeminiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = savedGeminiKey;
    }
  }
});
// 23. Coordinate extraction prioritizes exact !3dLAT!4dLNG pin, query coords, raw pairs, and rejects out-of-Egypt coords
test('23. extractCoordinatesFromGoogleMapsUrl parses Google Maps pins accurately and rejects out-of-Egypt coords', () => {
  // Place pin !3d...!4d... must win over @viewport coords
  const placePin = extractCoordinatesFromGoogleMapsUrl(
    'https://www.google.com/maps/place/Ataba+Post+Office/@30.0600,31.2200,15z/data=!4m6!3m5!1s0x145840!8m2!3d30.050991!4d31.249974',
    'القاهرة',
    '11100-001'
  );
  assert.equal(placePin.isExact, true);
  assert.ok(Math.abs(placePin.lat - 30.050991) < 1e-6);
  assert.ok(Math.abs(placePin.lng - 31.249974) < 1e-6);

  // Raw "lat, lng" pair
  const rawPair = extractCoordinatesFromGoogleMapsUrl('30.00944, 31.20861', 'الجيزة', '12101-002');
  assert.equal(rawPair.isExact, true);
  assert.ok(Math.abs(rawPair.lat - 30.00944) < 1e-6);
  assert.ok(Math.abs(rawPair.lng - 31.20861) < 1e-6);

  // Out-of-Egypt coordinates (e.g., Europe) fall back safely to Egypt centroid with isExact=false
  const outOfEgypt = extractCoordinatesFromGoogleMapsUrl('https://maps.google.com/?q=48.8566,2.3522', 'القاهرة', '99999');
  assert.equal(outOfEgypt.isExact, false);
  assert.ok(outOfEgypt.lat > 29 && outOfEgypt.lat < 31);
});

// 24. /api/utils/resolve-maps-url blocks SSRF/non-Google URLs and extracts valid Google Maps URLs
test('24. /api/utils/resolve-maps-url enforces SSRF allowlist and extracts valid Google Maps coordinates', async () => {
  const ssrfLocal = await fetch(`${baseUrl}/api/utils/resolve-maps-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'http://127.0.0.1:3000/api/health' }),
  });
  assert.equal(ssrfLocal.status, 400, 'Localhost SSRF attempt must be rejected with 400');

  const ssrfEvil = await fetch(`${baseUrl}/api/utils/resolve-maps-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'https://evil.example.com/?q=30.05,31.24' }),
  });
  assert.equal(ssrfEvil.status, 400, 'Non-Google domain must be rejected with 400');

  const validRes = await fetch(`${baseUrl}/api/utils/resolve-maps-url`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url: 'https://www.google.com/maps?q=30.050991,31.249974' }),
  });
  assert.equal(validRes.status, 200);
  const validData = await validRes.json();
  assert.equal(validData.success, true);
  assert.equal(validData.isExact, true);
  assert.ok(Math.abs(validData.coordinates.lat - 30.050991) < 1e-6);
  assert.ok(Math.abs(validData.coordinates.lng - 31.249974) < 1e-6);
});

// 25. PATCH /api/offices/:code/location requires admin auth, validates Egypt bounds, and persists updates
test('25. PATCH /api/offices/:code/location enforces auth, validates coordinates, and updates office + response', async () => {
  const targetCode = `LOC-TEST-${Date.now()}`;

  // Submit a test survey record first so both office and response exist
  const submitRes = await fetch(`${baseUrl}/api/responses/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      answers: {
        office_code: targetCode,
        office_name: 'مكتب اختبار الموقع الجغرافي',
        governorate_district: 'القاهرة',
        postal_sector: 'قطاع بريد القاهرة',
        postal_area: 'منطقة بريد وسط القاهرة',
        google_maps_url: 'https://www.google.com/maps?q=30.0444,31.2357',
      },
      office: {
        office_code: targetCode,
        office_name: 'مكتب اختبار الموقع الجغرافي',
      },
    }),
  });
  assert.equal(submitRes.status, 200);

  // Unauthenticated PATCH must return 401
  const noAuthPatch = await fetch(`${baseUrl}/api/offices/${encodeURIComponent(targetCode)}/location`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Origin: 'http://127.0.0.1' },
    body: JSON.stringify({ google_maps_url: '30.050991, 31.249974' }),
  });
  assert.equal(noAuthPatch.status, 401);

  // Authenticate
  const loginRes = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ admin_key: TEST_ADMIN_KEY }),
  });
  assert.equal(loginRes.status, 200);
  const { token } = await loginRes.json();

  // Out-of-Egypt coords must be rejected with 400
  const invalidPatch = await fetch(`${baseUrl}/api/offices/${encodeURIComponent(targetCode)}/location`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-admin-key': token },
    body: JSON.stringify({ google_maps_url: '40.7128, -74.0060' }),
  });
  assert.equal(invalidPatch.status, 400);

  // Valid Egypt coords must succeed and persist
  const validPatch = await fetch(`${baseUrl}/api/offices/${encodeURIComponent(targetCode)}/location`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', 'x-admin-key': token },
    body: JSON.stringify({ google_maps_url: '30.05281, 31.24752' }),
  });
  assert.equal(validPatch.status, 200);
  const patchData = await validPatch.json();
  assert.equal(patchData.success, true);
  assert.equal(patchData.google_maps_url, 'https://www.google.com/maps?q=30.05281,31.24752');
  assert.equal(patchData.response?.answers?.google_maps_url, 'https://www.google.com/maps?q=30.05281,31.24752');
  assert.equal(patchData.office?.google_maps_url, 'https://www.google.com/maps?q=30.05281,31.24752');
});
