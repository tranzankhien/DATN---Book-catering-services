import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

async function measureRoute(page: import('@playwright/test').Page, route: string, readySelector: string) {
  const t0 = Date.now();
  await page.goto(route, { waitUntil: 'load' });
  await page.locator(readySelector).first().waitFor({ state: 'visible', timeout: 15000 });
  const totalInteractiveMs = Date.now() - t0;

  const nav = await page.evaluate(() => {
    const entry = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
    if (!entry) return { ttfbMs: 0, domContentLoadedMs: 0, loadEventMs: 0 };
    return {
      ttfbMs: Number((entry.responseStart - entry.requestStart).toFixed(2)),
      domContentLoadedMs: Number((entry.domContentLoadedEventEnd - entry.startTime).toFixed(2)),
      loadEventMs: Number((entry.loadEventEnd - entry.startTime).toFixed(2)),
    };
  });

  return { route, ...nav, readyVisibleMs: totalInteractiveMs };
}

test('Measure real Chromium browser navigation and data render latency across public and admin portals', async ({ page }) => {
  const results = [];

  results.push(await measureRoute(page, '/dishes', 'img[src*="/uploads/dishes/"]'));
  results.push(await measureRoute(page, '/menus', 'text=Thực đơn Trống Đồng Hỷ Sự 01'));

  await page.goto('/internal/login');
  await page.locator('#internalEmail').fill('admin@banquethub.vn');
  await page.locator('#internalPassword').fill('Admin@123');
  await page.getByRole('button', { name: /Đăng nhập cổng nội bộ/i }).click();
  await expect(page).toHaveURL(/\/admin/);

  results.push(await measureRoute(page, '/admin/dashboard', 'main'));
  results.push(await measureRoute(page, '/admin/inventory/ingredients', 'text=/ING-/'));
  results.push(await measureRoute(page, '/admin/inventory/exports', 'text=PXK-000001'));
  results.push(await measureRoute(page, '/admin/orders', 'text=/ORD-2026/'));

  const outPath = path.resolve(__dirname, '../../infra/seed/browser-timing.json');
  fs.writeFileSync(outPath, JSON.stringify(results, null, 2), 'utf8');
  console.log('BROWSER_TIMING_JSON=' + JSON.stringify(results));
});
