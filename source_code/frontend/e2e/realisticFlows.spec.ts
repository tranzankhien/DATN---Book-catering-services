import { test, expect } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SCREENSHOT_DIR = path.resolve(__dirname, '../e2e-screenshots');
fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });

test.describe('BanquetHub Realistic Dataset & Multi-Portal UI E2E', () => {
  test('1. Real customer login, Northern wedding dishes with real loaded images, menus, orders & saved menus', async ({ page }) => {
    await page.goto('/login');
    await page.locator('#loginEmail').fill('baotran.hn88@gmail.com');
    await page.locator('#loginPassword').fill('User@123');
    await page.getByRole('button', { name: /^Đăng nhập$/i }).click();

    await expect(page).toHaveURL(/\/dishes/);
    await expect(page.getByText('Nộm ngũ sắc').first()).toBeVisible();

    const dishImages = page.locator('img[src*="/uploads/dishes/"]');
    await expect(dishImages.first()).toBeVisible();
    const imgCount = await dishImages.count();
    expect(imgCount).toBeGreaterThan(4);

    for (let i = 0; i < Math.min(imgCount, 8); i++) {
      const img = dishImages.nth(i);
      await expect
        .poll(async () => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0), {
          timeout: 10000,
        })
        .toBe(true);
    }

    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '01-customer-dishes.png'), fullPage: false });

    await page.goto('/menus');
    await expect(page.getByText('Thực đơn Trống Đồng Hỷ Sự 01').first()).toBeVisible();
    await expect(page.getByText('Mâm cỗ cưới Truyền thống Hà Nội').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '02-customer-menus.png'), fullPage: false });

    await page.goto('/my-orders');
    await expect(page.getByText(/ORD-2026/).first()).toBeVisible();

    await page.goto('/my-menus');
    await expect(page.getByText('Mâm cỗ lễ ăn hỏi 15 mâm tại nhà gái').first()).toBeVisible();
  });

  test('2. Preserved admin login, dashboard, separated seasoning ingredients, multi-batch export filters & orders', async ({ page }) => {
    await page.goto('/internal/login');
    await page.locator('#internalEmail').fill('admin@banquethub.vn');
    await page.locator('#internalPassword').fill('Admin@123');
    await page.getByRole('button', { name: /Đăng nhập cổng nội bộ/i }).click();

    await expect(page).toHaveURL(/\/admin/);
    await page.goto('/admin/dashboard');
    await expect(page.locator('main')).toBeVisible();
    await page.waitForTimeout(1000);
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '03-admin-dashboard.png'), fullPage: false });

    await page.goto('/admin/inventory/ingredients');
    const searchInput = page.getByPlaceholder(/Tìm/i).first();
    await searchInput.fill('Gia vị tổng hợp');
    await expect(page.getByText('Gia vị tổng hợp thường').first()).toBeVisible();
    await expect(page.getByText('Gia vị tổng hợp hải sản').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '04-admin-ingredients.png'), fullPage: false });

    await page.goto('/admin/inventory/exports');
    await expect(page.getByText('Quản lý Yêu cầu & Xuất kho theo đợt')).toBeVisible();
    await expect(page.getByText('PXK-000001')).toBeVisible();

    for (const removedLabel of ['Hôm nay', 'Ngày mai', '7 ngày tới', '7 ngày qua', 'Tháng này']) {
      await expect(page.getByRole('button', { name: removedLabel, exact: true })).toHaveCount(0);
    }

    const unifiedSearch = page.getByRole('combobox', { name: /Tìm phiếu, đơn tiệc, người nhận/i });
    await unifiedSearch.click();
    await unifiedSearch.fill('Trần Quốc Khánh');
    await page.getByRole('listbox').getByRole('option', { name: /Trần Quốc Khánh/i }).first().click();
    await expect(page.getByRole('button', { name: 'Xóa bộ lọc' })).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '05-admin-stock-exports.png'), fullPage: false });

    await page.getByRole('button', { name: 'Xóa bộ lọc' }).click();

    await page.goto('/admin/orders');
    await expect(page.getByText(/ORD-2026/).first()).toBeVisible();

    await page.goto('/admin/users');
    await expect(page.getByText('admin@banquethub.vn').first()).toBeVisible();
  });

  test('3. Real head-chef employee login, banquet coordination orders, stock export confirmation & spoilage reports', async ({ page }) => {
    await page.goto('/internal/login');
    await page.locator('#internalEmail').fill('khanh.tranquoc@banquethub.vn');
    await page.locator('#internalPassword').fill('Employee@123');
    await page.getByRole('button', { name: /Đăng nhập cổng nội bộ/i }).click();

    await expect(page).toHaveURL(/\/employee\/orders/);
    await expect(page.getByText(/ORD-2026/).first()).toBeVisible();

    await page.goto('/employee/stock-exports');
    await expect(page.getByText('PXK-000001').first()).toBeVisible();

    await page.goto('/employee/spoilage-reports');
    await expect(page.getByText('DC-000001').first()).toBeVisible();
    await page.screenshot({ path: path.join(SCREENSHOT_DIR, '06-employee-portal.png'), fullPage: false });
  });
});
