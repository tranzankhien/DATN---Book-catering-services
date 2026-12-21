// Đo tốc độ phản hồi thực tế của hệ thống BanquetHub (Frontend Nginx :5173 + Backend Spring Boot :8080 + PostgreSQL 17)
// Bao gồm: Warmup 2 vòng -> 15 vòng tuần tự cho từng endpoint -> Tải đồng thời 20 request song song (burst concurrency).
import { performance } from 'node:perf_hooks';
import { writeFileSync } from 'node:fs';

const FRONTEND = 'http://localhost:5173';
const BACKEND = 'http://localhost:8080';
const WARMUP = 2;
const ITERATIONS = 15;

function percentile(sorted, p) {
  if (sorted.length === 0) return 0;
  const idx = Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1);
  return sorted[Math.max(0, idx)];
}

async function timedFetch(url, options = {}) {
  const t0 = performance.now();
  const res = await fetch(url, options);
  const buf = await res.arrayBuffer();
  const elapsed = performance.now() - t0;
  return { status: res.status, bytes: buf.byteLength, ms: elapsed };
}

async function login(path, email, password) {
  const t0 = performance.now();
  const res = await fetch(`${BACKEND}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const json = await res.json();
  const ms = performance.now() - t0;
  if (!res.ok || !json?.data?.accessToken) {
    throw new Error(`Đăng nhập thất bại ${email}: HTTP ${res.status}`);
  }
  return { token: json.data.accessToken, loginMs: ms };
}

async function measureEndpoint({ group, label, url, method = 'GET', headers = {}, body = undefined, iterations = ITERATIONS }) {
  for (let w = 0; w < WARMUP; w++) {
    await timedFetch(url, { method, headers, body });
  }
  const samples = [];
  let status = 0;
  let bytes = 0;
  for (let i = 0; i < iterations; i++) {
    const r = await timedFetch(url, { method, headers, body });
    status = r.status;
    bytes = r.bytes;
    samples.push(r.ms);
  }
  const sorted = [...samples].sort((a, b) => a - b);
  const avg = samples.reduce((s, x) => s + x, 0) / samples.length;
  return {
    group,
    label,
    method,
    url: url.replace(FRONTEND, ':5173').replace(BACKEND, ':8080'),
    status,
    kb: Number((bytes / 1024).toFixed(1)),
    minMs: Number(sorted[0].toFixed(2)),
    p50Ms: Number(percentile(sorted, 50).toFixed(2)),
    avgMs: Number(avg.toFixed(2)),
    p95Ms: Number(percentile(sorted, 95).toFixed(2)),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2)),
  };
}

async function measureConcurrentBurst({ label, url, headers = {}, concurrency = 20 }) {
  await timedFetch(url, { headers });
  const wallStart = performance.now();
  const results = await Promise.all(
    Array.from({ length: concurrency }, () => timedFetch(url, { headers }))
  );
  const totalWallMs = performance.now() - wallStart;
  const latencies = results.map(r => r.ms).sort((a, b) => a - b);
  const okCount = results.filter(r => r.status === 200).length;
  const avg = latencies.reduce((s, x) => s + x, 0) / latencies.length;
  return {
    label,
    concurrency,
    okCount,
    totalWallMs: Number(totalWallMs.toFixed(2)),
    rps: Number(((concurrency / totalWallMs) * 1000).toFixed(1)),
    minMs: Number(latencies[0].toFixed(2)),
    p50Ms: Number(percentile(latencies, 50).toFixed(2)),
    avgMs: Number(avg.toFixed(2)),
    p95Ms: Number(percentile(latencies, 95).toFixed(2)),
    maxMs: Number(latencies[latencies.length - 1].toFixed(2)),
  };
}

async function main() {
  const cust = await login('/api/v1/auth/customer/login', 'baotran.hn88@gmail.com', 'User@123');
  const emp = await login('/api/v1/auth/internal/login', 'khanh.tranquoc@banquethub.vn', 'Employee@123');
  const admin = await login('/api/v1/auth/internal/login', 'admin@banquethub.vn', 'Admin@123');

  const custHeaders = { Authorization: `Bearer ${cust.token}` };
  const empHeaders = { Authorization: `Bearer ${emp.token}` };
  const adminHeaders = { Authorization: `Bearer ${admin.token}` };

  // Tìm đường dẫn JS bundle chính trong index.html của Nginx :5173
  const indexHtml = await (await fetch(`${FRONTEND}/`)).text();
  const jsMatch = indexHtml.match(/src="(\/assets\/index-[^"]+\.js)"/);
  const mainJsPath = jsMatch ? jsMatch[1] : '/';

  const targets = [
    // 1. Tĩnh & hình ảnh qua Nginx (:5173)
    { group: 'Static & Media (Nginx :5173)', label: 'Trang chủ SPA (index.html)', url: `${FRONTEND}/` },
    { group: 'Static & Media (Nginx :5173)', label: `Gói JS chính (${mainJsPath})`, url: `${FRONTEND}${mainJsPath}` },
    { group: 'Static & Media (Nginx :5173)', label: 'Ảnh món ăn (/uploads/dishes/DISH-001.jpg)', url: `${FRONTEND}/uploads/dishes/DISH-001.jpg` },

    // 2. Xác thực BCrypt + JWT (5 vòng để đo chi phí băm BCrypt thực tế)
    {
      group: 'Auth (BCrypt + JWT)',
      label: 'POST /api/v1/auth/customer/login',
      url: `${BACKEND}/api/v1/auth/customer/login`,
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'baotran.hn88@gmail.com', password: 'User@123' }),
      iterations: 5,
    },

    // 3. API công khai
    { group: 'Public API', label: 'GET /actuator/health', url: `${BACKEND}/actuator/health` },
    { group: 'Public API', label: 'GET /api/v1/catalog/categories', url: `${BACKEND}/api/v1/catalog/categories` },
    { group: 'Public API', label: 'GET /api/v1/catalog/dishes (72 món)', url: `${BACKEND}/api/v1/catalog/dishes?size=100` },
    { group: 'Public API', label: 'GET /api/v1/menus (10 thực đơn)', url: `${BACKEND}/api/v1/menus` },
    { group: 'Public API', label: 'GET /api/v1/orders/booking-settings', url: `${BACKEND}/api/v1/orders/booking-settings` },
    { group: 'Public API (via Nginx Proxy)', label: 'GET :5173/api/v1/catalog/dishes', url: `${FRONTEND}/api/v1/catalog/dishes?size=100` },

    // 4. API khách hàng
    { group: 'Customer API', label: 'GET /api/v1/orders/my', url: `${BACKEND}/api/v1/orders/my`, headers: custHeaders },
    { group: 'Customer API', label: 'GET /api/v1/customer/favorites', url: `${BACKEND}/api/v1/customer/favorites`, headers: custHeaders },
    { group: 'Customer API', label: 'GET /api/v1/customer/saved-menus', url: `${BACKEND}/api/v1/customer/saved-menus`, headers: custHeaders },
    { group: 'Customer API', label: 'GET /api/v1/vouchers/available', url: `${BACKEND}/api/v1/vouchers/available`, headers: custHeaders },

    // 5. API nhân viên vận hành
    { group: 'Employee API', label: 'GET /api/v1/employee/orders', url: `${BACKEND}/api/v1/employee/orders`, headers: empHeaders },
    { group: 'Employee API', label: 'GET /api/v1/inventory/export-requests', url: `${BACKEND}/api/v1/inventory/export-requests`, headers: empHeaders },
    { group: 'Employee API', label: 'GET /api/v1/employee/inventory/spoilage-reports', url: `${BACKEND}/api/v1/employee/inventory/spoilage-reports`, headers: empHeaders },

    // 6. API quản trị & báo cáo tổng hợp
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/dashboard/overview', url: `${BACKEND}/api/v1/admin/dashboard/overview`, headers: adminHeaders },
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/reports/profit', url: `${BACKEND}/api/v1/admin/reports/profit`, headers: adminHeaders },
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/reports/cash-flow', url: `${BACKEND}/api/v1/admin/reports/cash-flow`, headers: adminHeaders },
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/reports/inventory/valuation', url: `${BACKEND}/api/v1/admin/reports/inventory/valuation?page=0&size=20`, headers: adminHeaders },
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/inventory/ingredients (124 mã)', url: `${BACKEND}/api/v1/admin/inventory/ingredients?size=150`, headers: adminHeaders },
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/stock-receipts (82 phiếu)', url: `${BACKEND}/api/v1/admin/stock-receipts?size=50`, headers: adminHeaders },
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/inventory/movements', url: `${BACKEND}/api/v1/admin/inventory/movements?size=50`, headers: adminHeaders },
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/orders (42 đơn)', url: `${BACKEND}/api/v1/admin/orders?size=50`, headers: adminHeaders },
    { group: 'Admin & Report API', label: 'GET /api/v1/admin/users (46 tài khoản)', url: `${BACKEND}/api/v1/admin/users?size=50`, headers: adminHeaders },
  ];

  const rows = [];
  for (const t of targets) {
    rows.push(await measureEndpoint(t));
  }

  const bursts = [
    await measureConcurrentBurst({
      label: '20 request song song: GET :5173/api/v1/catalog/dishes',
      url: `${FRONTEND}/api/v1/catalog/dishes?size=100`,
      concurrency: 20,
    }),
    await measureConcurrentBurst({
      label: '20 request song song: GET :5173/api/v1/admin/dashboard/overview',
      url: `${FRONTEND}/api/v1/admin/dashboard/overview`,
      headers: adminHeaders,
      concurrency: 20,
    }),
    await measureConcurrentBurst({
      label: '20 request song song: GET :5173/api/v1/inventory/export-requests',
      url: `${FRONTEND}/api/v1/inventory/export-requests`,
      headers: adminHeaders,
      concurrency: 20,
    }),
  ];

  const output = { measuredAt: new Date().toISOString(), warmup: WARMUP, iterations: ITERATIONS, endpoints: rows, bursts };
  writeFileSync(new URL('./benchmark-results.json', import.meta.url), JSON.stringify(output, null, 2), 'utf8');

  console.table(rows);
  console.table(bursts);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
