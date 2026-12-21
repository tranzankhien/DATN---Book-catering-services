// Sinh migration chính thức V34__realistic_northern_wedding_production_data.sql cho dự án:
// - TUYỆT ĐỐI KHÔNG SỬA ĐỔI tài khoản admin@banquethub.vn hiện có (không TRUNCATE users, không UPDATE dòng admin).
// - Loại bỏ hoàn toàn tài khoản/dữ liệu test (user@banquethub.vn, khachvip@banquethub.vn, employee@banquethub.vn, *-DEMO-*, HETHAN2025, sandbox text).
// - Đưa toàn bộ dữ liệu vận hành thực tế (45 nhân sự & khách hàng tên thật, 15 hồ sơ nhân sự + chấm công + bảng lương,
//   9 nhà cung cấp, 124 nguyên liệu tách rõ gia vị, 82 phiếu nhập kho, 5 phiếu kiểm kê/hao hụt kèm ảnh, 72 món ăn kèm ảnh thật,
//   10 thực đơn mẫu cỗ Bắc & Trống Đồng Palace, 6 voucher thực tế, 42 đơn đặt tiệc quá khứ & tương lai, 2 yêu cầu hủy đơn,
//   7 phiếu xuất kho nhiều đợt, 8 khoản chi phí vận hành, món yêu thích & thực đơn lưu) trực tiếp vào Flyway migration của dự án.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUPPLIERS, INGREDIENTS, CATEGORIES, DISHES, MENUS } from './catalog.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const HASH_ADMIN_FALLBACK = '$2a$10$Dn0mjvPiQNP/If3lKudxu.jE2VUfj8qyrdbI5122Iyx/Dovsz28aS'; // Admin@123 (chỉ dùng nếu DB mới tinh chưa có admin)
const HASH_EMPLOYEE = '$2a$10$raTgx9U77i7h7bU8W.D5zudxS1SyslZ1ZsJ4ew5LZsvZJSZuHtgAC';       // Employee@123
const HASH_CUSTOMER = '$2a$10$PhNA.hX8qb4daB0wzH7dfugUUj9KcuPR1/v5ZEYunJV2aFAcdXOkq';       // User@123

let seed = 20261221;
const rnd = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = arr => arr[Math.floor(rnd() * arr.length)];
const q = v => (v === null || v === undefined ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);
const n = v => (v === null || v === undefined ? 'NULL' : String(v));
const ascii = s =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase().replace(/[^a-z0-9]+/g, '');

const VN_OFFSET = '+07:00';
const nowVn = new Date(Date.now() + 7 * 3600e3);
const today = new Date(Date.UTC(nowVn.getUTCFullYear(), nowVn.getUTCMonth(), nowVn.getUTCDate()));
const dayStr = off => new Date(today.getTime() + off * 864e5).toISOString().slice(0, 10);
const ts = (off, hh = 9, mm = 0) =>
  `'${dayStr(off)} ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:00${VN_OFFSET}'`;

function mondayOfDayOffset(off) {
  const d = new Date(today.getTime() + off * 864e5);
  const dow = d.getUTCDay();
  const diffToMon = dow === 0 ? -6 : 1 - dow;
  const mon = new Date(d.getTime() + diffToMon * 864e5);
  const sun = new Date(mon.getTime() + 6 * 864e5);
  return { weekStart: mon.toISOString().slice(0, 10), weekEnd: sun.toISOString().slice(0, 10) };
}

const images = existsSync(new URL('./images.json', import.meta.url))
  ? JSON.parse(readFileSync(new URL('./images.json', import.meta.url), 'utf8'))
  : {};

const sql = [];
const add = s => sql.push(s);

add('-- =====================================================================');
add('-- V34: Bộ dữ liệu vận hành thực tế tiệc cưới miền Bắc & Trống Đồng Palace');
add('-- Bảo toàn nguyên trạng tài khoản admin@banquethub.vn, loại bỏ toàn bộ dữ liệu test/demo.');
add('-- =====================================================================');
add('');
add('-- 0. Làm sạch các bảng nghiệp vụ nhưng KHÔNG đụng tới dòng admin@banquethub.vn trong bảng users');
add(`TRUNCATE TABLE
  employees,
  ingredients,
  suppliers,
  dishes,
  menus,
  vouchers,
  orders,
  stock_receipts,
  stock_adjustments,
  stock_movements,
  stock_export_requests,
  operating_expenses,
  payroll_periods,
  attendances,
  email_outbox,
  payment_notification_logs,
  user_lock_schedules,
  customer_favorite_dishes,
  customer_saved_menus,
  ai_recommendation_usage
RESTART IDENTITY CASCADE;`);

add(`DELETE FROM users WHERE LOWER(email) <> 'admin@banquethub.vn';`);
add(`INSERT INTO users (full_name, email, password_hash, phone, role, active, email_verified)
SELECT 'Quản Trị Viên BanquetHub', 'admin@banquethub.vn', ${q(HASH_ADMIN_FALLBACK)}, '0901000001', 'ROLE_ADMIN', true, true
WHERE NOT EXISTS (SELECT 1 FROM users WHERE LOWER(email) = 'admin@banquethub.vn');`);

add(`UPDATE catering_booking_settings
SET max_orders_per_day = 15,
    max_orders_per_slot = 6,
    min_lead_time_hours = 24,
    max_advance_booking_days = 90,
    table10_portion_increase_percent = 60.00,
    table10_price_increase_percent = 60.00,
    service_slots_json = '[{"code":"MORNING","name":"Ca Sáng","startTime":"07:30","endTime":"10:30","enabled":true},{"code":"LUNCH","name":"Ca Trưa","startTime":"10:30","endTime":"14:30","enabled":true},{"code":"AFTERNOON","name":"Ca Chiều","startTime":"14:30","endTime":"17:30","enabled":true},{"code":"DINNER","name":"Ca Tối","startTime":"17:30","endTime":"21:30","enabled":true}]';`);

// ---------- 1. Nhân sự thực tế (15 nhân viên tên thật) & Khách hàng thực tế (30 khách hàng tên thật) ----------
const SURNAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Vũ', 'Đặng', 'Bùi', 'Đỗ', 'Phan', 'Ngô', 'Dương', 'Lý', 'Trịnh'];
const MALE = ['Minh Tuấn', 'Quốc Bảo', 'Hoàng Nam', 'Thanh Sơn', 'Đức Anh', 'Văn Hùng', 'Gia Huy', 'Anh Khoa', 'Đình Phong', 'Công Thành', 'Trung Kiên', 'Tấn Lộc'];
const FEMALE = ['Thị Hồng Nhung', 'Ngọc Lan Anh', 'Thu Hà', 'Bích Ngọc', 'Phương Thảo', 'Mai Linh', 'Kim Chi', 'Thùy Dung', 'Hương Giang', 'Hải Yến', 'Quỳnh Như', 'Thanh Trúc'];
const usedEmails = new Set(['admin@banquethub.vn']);
const phones = new Set(['0901000001']);
const newPhone = () => {
  let p;
  do {
    p = pick(['090', '091', '093', '097', '098', '035', '083']) + String(Math.floor(rnd() * 9e6) + 1e6);
  } while (phones.has(p));
  phones.add(p);
  return p;
};
const personName = () => `${pick(SURNAMES)} ${pick(rnd() < 0.5 ? MALE : FEMALE)}`;
function uniqueEmail(fullName, domain) {
  const parts = fullName.split(' ');
  const base = ascii(parts[parts.length - 1]) + '.' + ascii(parts.slice(0, -1).join(''));
  let e = `${base}@${domain}`;
  let i = 2;
  while (usedEmails.has(e)) e = `${base}${i++}@${domain}`;
  usedEmails.add(e);
  return e;
}

const STAFF_SPECS = [
  ['Trần Quốc Khánh', 'Bếp trưởng điều hành cỗ Bắc', 19000000, 'Điều phối tổng bếp trung tâm và các ca tiệc cưới'],
  ['Nguyễn Văn Hoàng', 'Thủ kho thực phẩm', 11500000, 'Quản lý nhập xuất nguyên liệu và kiểm soát kho lạnh'],
  ['Bùi Thanh Tùng', 'Tổ trưởng điều phối tiệc lưu động', 12500000, 'Điều phối bàn giao thực địa và nghiệm thu bàn tiệc'],
  ['Lê Thị Hồng Nhung', 'Bếp phó hải sản & cá sông', 14500000, null],
  ['Phạm Đức Thắng', 'Đầu bếp món nướng & quay', 13000000, null],
  ['Hoàng Thị Mai Hương', 'Đầu bếp món nộm & khai vị', 11500000, null],
  ['Vũ Đình Tuấn', 'Phụ bếp sơ chế thực phẩm', 8500000, null],
  ['Đặng Ngọc Lan', 'Quản lý sảnh tiệc Tràng An', 15000000, null],
  ['Ngô Đình Phong', 'Đầu bếp món canh cỗ & xôi', 12000000, null],
  ['Đỗ Thu Hà', 'Nhân viên phục vụ bàn tiệc', 8000000, null],
  ['Phan Văn Hùng', 'Nhân viên phục vụ bàn tiệc', 8000000, null],
  ['Ngô Hải Yến', 'Lễ tân đón khách sự kiện', 8500000, null],
  ['Dương Thị Phương Thảo', 'Kế toán kho & công nợ', 12500000, null],
  ['Lý Minh Khoa', 'Chuyên viên tư vấn thực đơn cưới', 10500000, null],
  ['Trịnh Công Thành', 'Kỹ thuật bàn ghế & dụng cụ tiệc', 9500000, null],
];

const newUsers = [];
const allEmployees = [];
STAFF_SPECS.forEach(([name, pos, salary, note], i) => {
  const email = uniqueEmail(name, 'banquethub.vn');
  const phone = newPhone();
  newUsers.push({ name, email, phone, role: 'ROLE_EMPLOYEE', hash: HASH_EMPLOYEE, created: -150 + i * 3, lastLogin: -Math.floor(rnd() * 4) });
  allEmployees.push({ code: `EMP-${String(i + 1).padStart(3, '0')}`, name, email, phone, pos, salary, hire: -(520 - i * 24), note });
});

const NAMED_CUSTOMERS = [
  ['Trần Hoàng Gia Bảo', 'baotran.hn88@gmail.com', '0909888777'],
  ['Nguyễn Thị Thu Hà', 'thuha.nguyen92@gmail.com', '0912456889'],
  ['Lê Minh Tuấn', 'minhtuan.le85@outlook.com', '0983567112'],
  ['Phạm Quốc Anh', 'quocanh.pham@gmail.com', '0904678223'],
];
for (const [name, email, phone] of NAMED_CUSTOMERS) {
  usedEmails.add(email);
  phones.add(phone);
  newUsers.push({ name, email, phone, role: 'ROLE_USER', hash: HASH_CUSTOMER, created: -95, lastLogin: -1 });
}

const CUSTOMER_DOMAINS = ['gmail.com', 'gmail.com', 'gmail.com', 'outlook.com', 'yahoo.com.vn'];
for (let i = 0; i < 26; i++) {
  const name = personName();
  newUsers.push({
    name,
    email: uniqueEmail(name, pick(CUSTOMER_DOMAINS)),
    phone: newPhone(),
    role: 'ROLE_USER',
    hash: HASH_CUSTOMER,
    created: -Math.floor(rnd() * 80) - 3,
    lastLogin: -Math.floor(rnd() * 14),
  });
}
newUsers[newUsers.length - 1].unverified = true;
newUsers[newUsers.length - 2].locked = 'Đặt giữ chỗ bàn tiệc quá hạn thanh toán 3 lần liên tiếp, tạm khóa chờ xác nhận lại.';

add('-- 1. Tài khoản nhân sự & khách hàng thực tế');
add('INSERT INTO users (full_name, email, password_hash, phone, role, active, created_at, updated_at, last_login_at, email_verified, lock_reason, locked_at) VALUES');
add(
  newUsers
    .map(u => {
      const locked = Boolean(u.locked);
      return `(${q(u.name)}, ${q(u.email)}, ${q(u.hash)}, ${q(u.phone)}, ${q(u.role)}, ${locked ? 'false' : 'true'}, ${ts(u.created, 9, 30)}, now(), ${u.lastLogin !== undefined ? ts(u.lastLogin, 8 + Math.floor(rnd() * 12), Math.floor(rnd() * 59)) : 'NULL'}, ${u.unverified ? 'false' : 'true'}, ${locked ? q(u.locked) : 'NULL'}, ${locked ? ts(-4, 15, 0) : 'NULL'})`;
    })
    .join(',\n') + ';'
);
add(`SELECT setval('users_id_seq', (SELECT GREATEST(MAX(id), 1) FROM users));`);

// ---------- 2. Hồ sơ nhân sự, Chấm công & Bảng lương ----------
add('-- 2. Hồ sơ nhân sự');
add('INSERT INTO employees (employee_code, user_id, full_name, phone, email, position, hire_date, base_salary, status, note) VALUES');
add(
  allEmployees
    .map(e => `(${q(e.code)}, (SELECT id FROM users WHERE email=${q(e.email)}), ${q(e.name)}, ${q(e.phone)}, ${q(e.email)}, ${q(e.pos)}, '${dayStr(e.hire)}', ${e.salary}, 'ACTIVE', ${q(e.note)})`)
    .join(',\n') + ';'
);

const curYear = nowVn.getUTCFullYear();
const curMonth = nowVn.getUTCMonth() + 1;
const curDayOfMonth = nowVn.getUTCDate();
const prevMonthDate = new Date(Date.UTC(curYear, curMonth - 2, 1));
const prevYear = prevMonthDate.getUTCFullYear();
const prevMonth = prevMonthDate.getUTCMonth() + 1;
const prevMonthDays = new Date(Date.UTC(prevYear, prevMonth, 0)).getUTCDate();

const attRows = [];
const prevUnitsByCode = new Map();
allEmployees.forEach((emp, idx) => {
  let prevUnits = 0;
  for (let d = 1; d <= prevMonthDays; d++) {
    const dateIso = `${prevYear}-${String(prevMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    let st = 'PRESENT';
    let units = 1.0;
    if (d % 14 === (idx % 5) + 1) { st = 'ABSENT'; units = 0.0; }
    else if (d % 11 === (idx % 4) + 2) { st = 'HALF_DAY'; units = 0.5; }
    prevUnits += units;
    attRows.push(`((SELECT id FROM employees WHERE employee_code=${q(emp.code)}), '${dateIso}', '${st}', ${units}, ${q('Chấm công tháng ' + prevMonth + '/' + prevYear)}, 'Dương Thị Phương Thảo')`);
  }
  prevUnitsByCode.set(emp.code, prevUnits);

  for (let d = 1; d <= curDayOfMonth; d++) {
    const dateIso = `${curYear}-${String(curMonth).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const st = d % 10 === (idx % 6) + 1 ? 'HALF_DAY' : 'PRESENT';
    const units = st === 'HALF_DAY' ? 0.5 : 1.0;
    attRows.push(`((SELECT id FROM employees WHERE employee_code=${q(emp.code)}), '${dateIso}', '${st}', ${units}, 'Chấm công ca tiệc thực tế', 'Dương Thị Phương Thảo')`);
  }
});
add('INSERT INTO attendances (employee_id, work_date, attendance_status, work_units, note, created_by) VALUES');
add(attRows.join(',\n') + ';');

const finalizedTs = `'${curYear}-${String(curMonth).padStart(2, '0')}-02 10:00:00${VN_OFFSET}'`;
const salaryPayDate = `${curYear}-${String(curMonth).padStart(2, '0')}-03`;
add(`INSERT INTO payroll_periods (year, month, standard_workdays, status, note, created_by, finalized_by, finalized_at) VALUES (${prevYear}, ${prevMonth}, 26.00, 'FINALIZED', ${q('Bảng lương tháng ' + prevMonth + '/' + prevYear + ' đã chốt sổ')}, 'Dương Thị Phương Thảo', 'Quản Trị Viên BanquetHub', ${finalizedTs});`);
const periodSel = `(SELECT id FROM payroll_periods WHERE year=${prevYear} AND month=${prevMonth})`;
allEmployees.forEach((emp, idx) => {
  const empSel = `(SELECT id FROM employees WHERE employee_code=${q(emp.code)})`;
  const units = prevUnitsByCode.get(emp.code) || 24;
  const allowance = idx < 5 ? 800000 : 500000;
  const deduction = idx % 6 === 4 ? 150000 : 0;
  add(`INSERT INTO payroll_adjustments (employee_id, payroll_period_id, adjustment_type, name, amount, note, created_by) VALUES (${empSel}, ${periodSel}, 'ALLOWANCE', 'Phụ cấp ăn ca & phục vụ tiệc cuối tuần', ${allowance}, 'Theo quy chế lương thưởng', 'Dương Thị Phương Thảo');`);
  if (deduction > 0) {
    add(`INSERT INTO payroll_adjustments (employee_id, payroll_period_id, adjustment_type, name, amount, note, created_by) VALUES (${empSel}, ${periodSel}, 'DEDUCTION', 'Khấu trừ cấp bổ sung đồng phục bếp', ${deduction}, 'Theo biên bản kho', 'Dương Thị Phương Thảo');`);
  }
  const calcSalary = Math.round((emp.salary * units) / 26);
  const netSalary = calcSalary + allowance - deduction;
  const paySt = idx < 13 ? 'PAID' : 'UNPAID';
  add(`INSERT INTO payrolls (employee_id, payroll_period_id, employee_code_snapshot, employee_name_snapshot, base_salary_snapshot, standard_workdays_snapshot, actual_workdays_snapshot, calculated_salary, total_allowances, total_deductions, net_salary, payment_status, finalized_at) VALUES (${empSel}, ${periodSel}, ${q(emp.code)}, ${q(emp.name)}, ${emp.salary}, 26.00, ${units}, ${calcSalary}, ${allowance}, ${deduction}, ${netSalary}, ${q(paySt)}, ${finalizedTs});`);
  if (paySt === 'PAID') {
    add(`INSERT INTO salary_payments (payroll_id, amount, payment_date, payment_method, note, recorded_by, recorded_at) VALUES ((SELECT id FROM payrolls WHERE employee_id=${empSel} AND payroll_period_id=${periodSel}), ${netSalary}, '${salaryPayDate}', 'BANK_TRANSFER', ${q('Ủy nhiệm chi lương tháng ' + prevMonth + '/' + prevYear + ' - ' + emp.name)}, 'Dương Thị Phương Thảo', ${finalizedTs});`);
  }
});

// ---------- 3. Danh mục món, Nhà cung cấp, Nguyên liệu, Đơn tiệc & Sổ kho ----------
add('-- 3. Danh mục món & Nhà cung cấp');
let catOrder = 1;
for (const [code, name] of Object.entries(CATEGORIES)) {
  add(`INSERT INTO dish_categories (code, name, display_order, active) VALUES (${q(code)}, ${q(name)}, ${catOrder++}, true) ON CONFLICT (code) DO UPDATE SET name = EXCLUDED.name, display_order = EXCLUDED.display_order, active = true;`);
}
add('INSERT INTO suppliers (code, name, phone, email, address, note, active) VALUES');
add(SUPPLIERS.map(s => `(${s.map(q).join(', ')}, true)`).join(',\n') + ';');

const ingIndexByCode = new Map(INGREDIENTS.map((g, idx) => [g[0], idx]));
const dishByCode = new Map(DISHES.map(d => [d[0], d]));
const activeCustomers = newUsers.filter(u => u.role === 'ROLE_USER' && !u.unverified && !u.locked);

const VENUES = [
  ['Trống Đồng Palace Hàng Cót, 40 Hàng Cót, Hoàn Kiếm, Hà Nội', 21.0381, 105.8467],
  ['Trống Đồng Palace Cảnh Hồ, 173B Trường Chinh, Thanh Xuân, Hà Nội', 20.9985, 105.8294],
  ['Trống Đồng Palace Thành Công, 22 Thành Công, Ba Đình, Hà Nội', 21.0218, 105.8157],
  ['Trống Đồng Palace Hoàng Quốc Việt, Cầu Giấy, Hà Nội', 21.0464, 105.7925],
  ['Tư gia nhà trai, 42 Nguyễn Văn Cừ, Long Biên, Hà Nội', 21.0453, 105.8752],
  ['Tư gia nhà gái, 118 Nguyễn Sơn, Long Biên, Hà Nội', 21.0439, 105.8812],
  ['Trung tâm tiệc cưới Vạn Hoa, 89 Lê Đức Thọ, Mỹ Đình, Hà Nội', 21.0285, 105.7689],
  ['Nhà văn hóa khu đô thị Văn Quán, Hà Đông, Hà Nội', 20.9768, 105.7874],
  ['Khu biệt thự Vườn Tùng, Ecopark Văn Giang, Hưng Yên', 20.9589, 105.9362],
  ['Tư gia lễ ăn hỏi, Phố Đình Bảng, Từ Sơn, Bắc Ninh', 21.1095, 105.9571],
  ['Hội trường Công ty Minh Phát, KCN Bắc Thăng Long, Đông Anh, Hà Nội', 21.1246, 105.7764],
  ['Khu đô thị Ciputra, Tây Hồ, Hà Nội', 21.0782, 105.7955],
];

const ORDER_NOTES = [
  'Mâm 6 khách truyền thống, dọn súp nóng ngay khi khách ngồi đủ mâm.',
  'Có 2 mâm khách lớn tuổi, nhờ bếp ninh mềm món hầm và giảm cay.',
  'Tiệc cưới nhà trai, đội phục vụ có mặt trước 3 tiếng trải khăn bàn trắng vàng.',
  'Chuẩn bị đầy đủ bát đĩa sứ trắng, bếp cồn cho món nóng và trà cuối tiệc.',
  'Tách riêng 1 mâm dự phòng cho đoàn đón dâu về muộn.',
  null,
];

function buildOrderSpec({ seqNo, cust, evDay, evHour, evMin, createdDay, paidDay, menu, guestsPerTable, tableCount, venue, orderStatus, paymentStatus, cancelReason, wantCancelRequest }) {
  const portionFactor = guestsPerTable === 10 ? 1.6 : 1.0;
  const dIso = dayStr(createdDay).replace(/-/g, '');
  const orderCode = `ORD-${dIso}-${String(seqNo).padStart(4, '0')}`;
  let subtotal = 0;
  const perOrderIng = new Map();
  const items = menu[3].map(dc => {
    const d = dishByCode.get(dc);
    const unitPrice = guestsPerTable === 10 ? d[4] : d[3];
    const lineTotal = unitPrice * tableCount;
    subtotal += lineTotal;
    for (const [ic, baseQty] of d[7]) {
      const qty = Math.round(baseQty * portionFactor * tableCount * 1000) / 1000;
      perOrderIng.set(ic, Math.round(((perOrderIng.get(ic) || 0) + qty) * 1000) / 1000);
    }
    return { dishCode: dc, dishName: d[1], unitPrice, totalQty: tableCount, lineTotal };
  });
  let discount = 0;
  let voucherCode = null;
  if (subtotal >= 25000000 && seqNo % 3 === 0) {
    discount = 1000000;
    voucherCode = 'HYSU1TR';
  } else if (subtotal >= 15000000 && seqNo % 4 === 0) {
    discount = Math.min(1500000, Math.round(subtotal * 0.1));
    voucherCode = 'BANQUET10';
  }
  return {
    seqNo,
    orderCode,
    cust,
    evDay,
    evHour,
    evMin,
    createdDay,
    paidDay,
    menuCode: menu[0],
    menuName: menu[1],
    guestsPerTable,
    portionScale: guestsPerTable === 10 ? 60.0 : 0.0,
    priceScale: guestsPerTable === 10 ? 60.0 : 0.0,
    tableCount,
    guestCount: tableCount * guestsPerTable,
    venue,
    subtotal,
    discount,
    voucherCode,
    total: subtotal - discount,
    orderStatus,
    paymentStatus,
    cancelReason: cancelReason || null,
    wantCancelRequest: Boolean(wantCancelRequest),
    note: ORDER_NOTES[seqNo % ORDER_NOTES.length],
    items,
    perOrderIng,
  };
}

const allOrders = [];
let seqNo = 1;
const curWeekBounds = mondayOfDayOffset(0);

// 14 đơn lịch sử COMPLETED (-27..-2)
[-27, -25, -23, -21, -19, -17, -15, -13, -11, -9, -7, -5, -4, -2].forEach((evDay, idx) => {
  allOrders.push(
    buildOrderSpec({
      seqNo: seqNo++,
      cust: activeCustomers[idx % activeCustomers.length],
      evDay,
      evHour: idx % 2 === 0 ? 11 : 18,
      evMin: 30,
      createdDay: evDay - 4,
      paidDay: evDay - 3,
      menu: MENUS[idx % MENUS.length],
      guestsPerTable: idx % 3 === 0 ? 10 : 6,
      tableCount: pick([12, 15, 18, 20, 25, 30]),
      venue: VENUES[idx % VENUES.length],
      orderStatus: 'COMPLETED',
      paymentStatus: 'PAID',
    })
  );
});

// 28 đơn sắp tới (+2..+26): 14 PAID, 4 PREPARING, 4 PENDING_PAYMENT, 4 CANCELLED, 2 PAID có yêu cầu hủy chờ duyệt
const UPCOMING_SPECS = [
  { day: 2, st: 'PREPARING', pst: 'PAID' },
  { day: 3, st: 'PREPARING', pst: 'PAID' },
  { day: 3, st: 'PREPARING', pst: 'PAID' },
  { day: 4, st: 'PREPARING', pst: 'PAID' },
  { day: 5, st: 'PAID', pst: 'PAID', cancelReq: true },
  { day: 6, st: 'PAID', pst: 'PAID' },
  { day: 7, st: 'PAID', pst: 'PAID' },
  { day: 8, st: 'PAID', pst: 'PAID' },
  { day: 9, st: 'PAID', pst: 'PAID' },
  { day: 10, st: 'PAID', pst: 'PAID' },
  { day: 11, st: 'PAID', pst: 'PAID' },
  { day: 12, st: 'PAID', pst: 'PAID' },
  { day: 14, st: 'PAID', pst: 'PAID' },
  { day: 15, st: 'PAID', pst: 'PAID' },
  { day: 16, st: 'PAID', pst: 'PAID', cancelReq: true },
  { day: 18, st: 'PAID', pst: 'PAID' },
  { day: 20, st: 'PAID', pst: 'PAID' },
  { day: 21, st: 'PAID', pst: 'PAID' },
  { day: 23, st: 'PAID', pst: 'PAID' },
  { day: 25, st: 'PAID', pst: 'PAID' },
  { day: 5, st: 'PENDING_PAYMENT', pst: 'UNPAID' },
  { day: 9, st: 'PENDING_PAYMENT', pst: 'UNPAID' },
  { day: 13, st: 'PENDING_PAYMENT', pst: 'UNPAID' },
  { day: 19, st: 'PENDING_PAYMENT', pst: 'UNPAID' },
  { day: 8, st: 'CANCELLED', pst: 'UNPAID', cancelReason: 'Gia đình điều chỉnh lại số lượng mâm và khung giờ đón dâu, đã đặt sang đơn mới.' },
  { day: 14, st: 'CANCELLED', pst: 'UNPAID', cancelReason: 'Đổi địa điểm tổ chức từ nhà riêng sang sảnh hội nghị trung tâm.' },
  { day: 19, st: 'CANCELLED', pst: 'UNPAID', cancelReason: 'Khách hàng thay đổi ngày tổ chức sang tháng sau.' },
  { day: 24, st: 'CANCELLED', pst: 'UNPAID', cancelReason: 'Gộp chung danh sách khách mời hai bên gia đình vào một buổi tiệc.' },
];

const SLOTS = [[8, 30], [11, 0], [11, 30], [15, 0], [17, 30], [18, 0]];
UPCOMING_SPECS.forEach((sp, idx) => {
  const [eh, em] = SLOTS[idx % SLOTS.length];
  const createdDay = sp.st === 'PENDING_PAYMENT' ? 0 : -1;
  allOrders.push(
    buildOrderSpec({
      seqNo: seqNo++,
      cust: activeCustomers[(idx + 2) % activeCustomers.length],
      evDay: sp.day,
      evHour: eh,
      evMin: em,
      createdDay,
      paidDay: sp.pst === 'PAID' ? createdDay : null,
      menu: MENUS[(idx + 3) % MENUS.length],
      guestsPerTable: idx % 3 === 0 ? 10 : 6,
      tableCount: pick([10, 12, 15, 20, 25, 30, 35]),
      venue: VENUES[(idx + 4) % VENUES.length],
      orderStatus: sp.st,
      paymentStatus: sp.pst,
      cancelReason: sp.cancelReason,
      wantCancelRequest: sp.cancelReq,
    })
  );
});

// Xác định đơn nào đã trừ kho vật lý ngay (COMPLETED + đơn PAID/PREPARING thuộc tuần hiện tại)
// và các đợt xuất kho nhiều đợt cho đơn tuần sau
for (const o of allOrders) {
  const wb = mondayOfDayOffset(o.evDay);
  o.weekStart = wb.weekStart;
  o.weekEnd = wb.weekEnd;
  if (o.orderStatus === 'COMPLETED') {
    o.resStatus = 'FULFILLED';
    o.directConsume = true;
  } else if (o.orderStatus === 'CANCELLED') {
    o.resStatus = 'RELEASED';
    o.directConsume = false;
  } else if (o.orderStatus === 'PENDING_PAYMENT') {
    o.resStatus = 'ACTIVE';
    o.directConsume = false;
  } else {
    const isCurrentWeek = o.weekStart <= curWeekBounds.weekStart;
    o.resStatus = isCurrentWeek ? 'CONSUMED' : 'WEEKLY_COMMITTED';
    o.directConsume = isCurrentWeek;
  }
}

// Chuẩn bị 7 phiếu xuất kho nhiều đợt gắn với các đơn WEEKLY_COMMITTED + xuất lẻ nội bộ
const weeklyOrders = allOrders.filter(o => o.resStatus === 'WEEKLY_COMMITTED' && !o.wantCancelRequest);
const exportPlans = [
  {
    code: 'PXK-000001',
    order: weeklyOrders[0],
    recipient: ['Trần Quốc Khánh', 'Bếp trưởng điều hành cỗ Bắc', 'khanh.tranquoc@banquethub.vn'],
    requester: ['Bùi Thanh Tùng', 'tung.buithanh@banquethub.vn'],
    completer: ['Nguyễn Văn Hoàng', 'hoang.nguyenvan@banquethub.vn'],
    status: 'CONFIRMED_FULL',
    ratio: 0.6,
    maxItems: 3,
    batches: [0.5, 0.5],
    confirmed: true,
    day: -1,
  },
  {
    code: 'PXK-000002',
    order: weeklyOrders[1],
    recipient: ['Lê Thị Hồng Nhung', 'Bếp phó hải sản & cá sông', 'nhung.lethihong@banquethub.vn'],
    requester: ['Trần Quốc Khánh', 'khanh.tranquoc@banquethub.vn'],
    completer: null,
    status: 'IN_PROGRESS',
    ratio: 0.8,
    maxItems: 4,
    batches: [0.5],
    confirmed: false,
    day: -1,
  },
  {
    code: 'PXK-000003',
    order: weeklyOrders[2],
    recipient: ['Phạm Đức Thắng', 'Đầu bếp món nướng & quay', 'thang.phamduc@banquethub.vn'],
    requester: ['Bùi Thanh Tùng', 'tung.buithanh@banquethub.vn'],
    completer: ['Nguyễn Văn Hoàng', 'hoang.nguyenvan@banquethub.vn'],
    status: 'ISSUED_FULL',
    ratio: 0.5,
    maxItems: 3,
    batches: [1.0],
    confirmed: false,
    day: 0,
  },
  {
    code: 'PXK-000004',
    order: weeklyOrders[3],
    recipient: ['Hoàng Thị Mai Hương', 'Đầu bếp món nộm & khai vị', 'huong.hoangthimai@banquethub.vn'],
    requester: ['Trần Quốc Khánh', 'khanh.tranquoc@banquethub.vn'],
    completer: ['Nguyễn Văn Hoàng', 'hoang.nguyenvan@banquethub.vn'],
    status: 'ISSUED_SHORT',
    shortageReason: 'Giữ lại 20% định lượng rau tươi chờ chuyến xe Mê Linh giao đầu giờ chiều',
    ratio: 0.5,
    maxItems: 3,
    batches: [0.8],
    confirmed: false,
    day: 0,
  },
  {
    code: 'PXK-000005',
    order: weeklyOrders[4],
    recipient: ['Trần Quốc Khánh', 'Bếp trưởng điều hành cỗ Bắc', 'khanh.tranquoc@banquethub.vn'],
    requester: ['Bùi Thanh Tùng', 'tung.buithanh@banquethub.vn'],
    completer: null,
    status: 'PENDING',
    ratio: 0.7,
    maxItems: 4,
    batches: [],
    confirmed: false,
    day: 0,
  },
  {
    code: 'PXK-000006',
    order: null,
    purpose: 'Xuất lẻ nấu mâm cỗ mẫu cho gia đình cô dâu chú rể duyệt thực đơn tại sảnh',
    neededDay: 1,
    recipient: ['Trần Quốc Khánh', 'Bếp trưởng điều hành cỗ Bắc', 'khanh.tranquoc@banquethub.vn'],
    requester: ['Lý Minh Khoa', 'khoa.lyminh@banquethub.vn'],
    completer: null,
    status: 'PENDING',
    customItems: [['ING-GA-TA', 1.2], ['ING-TOM-SU', 0.6], ['ING-CA-LANG', 1.0]],
    batches: [],
    confirmed: false,
    day: 0,
  },
  {
    code: 'PXK-000007',
    order: null,
    purpose: 'Đề nghị xuất thêm thịt bò thăn dự phòng ca tối chưa gắn mã hợp đồng',
    neededDay: 1,
    recipient: ['Phạm Đức Thắng', 'Đầu bếp món nướng & quay', 'thang.phamduc@banquethub.vn'],
    requester: ['Phạm Đức Thắng', 'thang.phamduc@banquethub.vn'],
    completer: ['Quản Trị Viên BanquetHub', 'admin@banquethub.vn'],
    status: 'REJECTED',
    rejectedReason: 'Phiếu xuất nguyên liệu thịt bò trên 2 kg cần gắn mã đơn tiệc hoặc xác nhận của bếp trưởng điều hành.',
    customItems: [['ING-BO-THAN', 3.0]],
    batches: [],
    confirmed: false,
    day: 0,
  },
];

for (const ep of exportPlans) {
  if (ep.order) {
    ep.purpose = `Xuất nguyên liệu sơ chế phục vụ đơn tiệc ${ep.order.orderCode}`;
    ep.neededDay = ep.order.evDay;
    ep.items = [...ep.order.perOrderIng.entries()].slice(0, ep.maxItems).map(([ic, rem]) => ({
      ic,
      reqQty: Math.max(0.5, Math.round(rem * ep.ratio * 100) / 100),
      issuedQty: 0,
    }));
  } else {
    ep.items = ep.customItems.map(([ic, reqQty]) => ({ ic, reqQty, issuedQty: 0 }));
  }
  ep.batchRecords = ep.batches.map((bRatio, bIdx) => {
    const bItems = ep.items.map(it => {
      const qIssued =
        bIdx === ep.batches.length - 1 && ep.batches.reduce((a, b) => a + b, 0) === 1.0
          ? Math.round((it.reqQty - it.issuedQty) * 100) / 100
          : Math.max(0.2, Math.round(it.reqQty * bRatio * 100) / 100);
      it.issuedQty = Math.round((it.issuedQty + qIssued) * 100) / 100;
      return { ic: it.ic, qty: qIssued };
    });
    return { batchNo: bIdx + 1, items: bItems };
  });
}

// Tính tổng lượng nguyên liệu đã trừ kho vật lý để tính lượng nhập kho khớp tồn cuối mục tiêu
const totalConsumedByIngIdx = INGREDIENTS.map(() => 0);
for (const o of allOrders) {
  if (o.directConsume) {
    for (const [ic, qty] of o.perOrderIng.entries()) {
      totalConsumedByIngIdx[ingIndexByCode.get(ic)] += qty;
    }
  }
}
for (const ep of exportPlans) {
  for (const br of ep.batchRecords) {
    for (const bi of br.items) {
      totalConsumedByIngIdx[ingIndexByCode.get(bi.ic)] += bi.qty;
    }
  }
}

const SPOILAGE_DEDUCT = new Map([
  ['ING-CAI-CHIP', 3.5],
  ['ING-TRUNG-GA', 35],
]);
const MANUAL_SURPLUS = new Map([['ING-GAO-NEP', 2.0]]);

const lots = [];
INGREDIENTS.forEach((ing, i) => {
  const [code, , , , cost, targetEndStock, , supIdx] = ing;
  const consumedTotal = Math.round((totalConsumedByIngIdx[i] + (SPOILAGE_DEDUCT.get(code) || 0)) * 1000) / 1000;
  const totalNeeded = targetEndStock + consumedTotal - (MANUAL_SURPLUS.get(code) || 0);
  const roundedTotal = Math.max(targetEndStock + consumedTotal, Math.round(totalNeeded * 1000) / 1000);
  const d1 = -(36 - (i % 4));
  const d2 = -(12 - (i % 5));
  const minQ1 = consumedTotal + Math.min(targetEndStock * 0.5, 1.0);
  const q1 = Math.min(roundedTotal - 0.5, Math.max(Math.round(minQ1 * 1000) / 1000, Math.round(roundedTotal * 0.72 * 1000) / 1000));
  const q2 = Math.max(0.5, Math.round((roundedTotal - q1) * 1000) / 1000);
  lots.push({ i, code, sup: supIdx, day: d1, qty: q1, price: Math.round((cost * (0.98 + rnd() * 0.02)) / 100) * 100 });
  lots.push({ i, code, sup: supIdx, day: d2, qty: q2, price: Math.round((cost * (1.0 + rnd() * 0.03)) / 100) * 100 });
});

const receiptGroup = new Map();
for (const lot of lots) {
  const key = `${lot.sup}|${lot.day}`;
  if (!receiptGroup.has(key)) receiptGroup.set(key, { sup: lot.sup, day: lot.day, lines: [] });
  receiptGroup.get(key).lines.push(lot);
}
const receiptList = [...receiptGroup.values()].sort((a, b) => a.day - b.day || a.sup - b.sup);
receiptList.forEach((r, idx) => {
  r.code = `PN-${String(idx + 1).padStart(6, '0')}`;
  r.total = r.lines.reduce((s, l) => s + Math.round(l.qty * l.price), 0);
  const age = -r.day;
  if (age >= 15) r.paid = r.total;
  else if (age >= 10) r.paid = Math.round((r.total * 0.5) / 1000) * 1000;
  else r.paid = 0;
  r.pstatus = r.paid === 0 ? 'UNPAID' : r.paid >= r.total ? 'PAID' : 'PARTIALLY_PAID';
});

const evRau = images._evidence?.['spoilage-rau-hong'] || '/uploads/dishes/DISH-046.jpg';
const evTrung = images._evidence?.['spoilage-trung-vo'] || '/uploads/dishes/DISH-071.jpg';
const evQua = images._evidence?.['spoilage-hoa-qua-dap'] || '/uploads/dishes/DISH-062.jpg';

const adjustments = [
  { code: 'DC-000001', ingCode: 'ING-CAI-CHIP', qty: -3.5, day: -6, cat: 'SPOILAGE', status: 'APPROVED', reason: 'Cải chíp bị dập lá do tủ mát sảnh 2 giảm nhiệt không đều sau ca tiệc cuối tuần', ev: evRau, note: 'Đã kiểm tra ảnh và biên bản hủy tại bếp sơ chế' },
  { code: 'DC-000002', ingCode: 'ING-TRUNG-GA', qty: -35, day: -4, cat: 'SPOILAGE', status: 'APPROVED', reason: 'Trứng gà ta bị nứt vỡ khi bốc xếp lên xe tiệc lưu động Long Biên', ev: evTrung, note: 'Xác nhận hao hụt vận chuyển thực tế' },
  { code: 'DC-000003', ingCode: 'ING-GAO-NEP', qty: 2.0, day: -3, cat: 'MANUAL_CORRECTION', status: 'APPROVED', reason: 'Kiểm kê định kỳ cuối tuần phát hiện chênh lệch dương 2 kg gạo nếp cái hoa vàng', ev: null, note: 'Điều chỉnh khớp tồn thực tế' },
  { code: 'DC-000004', ingCode: 'ING-NHO-XANH', qty: -1.8, day: -1, cat: 'SPOILAGE', status: 'PENDING', reason: 'Chùm nho xanh bị rụng quả và dập nhẹ dưới đáy thùng lạnh, đề nghị duyệt xuất hủy', ev: evQua, note: null },
  { code: 'DC-000005', ingCode: 'ING-DUA-HAU', qty: -4.0, day: -5, cat: 'SPOILAGE', status: 'REJECTED', reason: 'Đề nghị hủy 4 kg dưa hấu vỏ trầy nhẹ', ev: evQua, note: 'Ruột dưa còn tươi nguyên, chuyển sang ép nước nội bộ, không duyệt hủy kho' },
];

// Mô phỏng tuần tự toàn bộ biến động kho (Nhập -> Đơn trừ trực tiếp -> Kiểm kê/Hao hụt -> Xuất kho theo đợt)
const state = INGREDIENTS.map(() => ({ stock: 0, avg: 0 }));
const events = [];
for (const r of receiptList) events.push({ day: r.day, prio: 1, type: 'RECEIPT', r });
for (const o of allOrders) {
  if (o.directConsume) events.push({ day: o.paidDay, prio: 2, type: 'ORDER', o });
}
for (const adj of adjustments) {
  if (adj.status === 'APPROVED') events.push({ day: adj.day, prio: 3, type: 'ADJ', adj });
}
for (const ep of exportPlans) {
  for (const br of ep.batchRecords) {
    events.push({ day: ep.day, prio: 4, type: 'EXP_BATCH', ep, br });
  }
}
events.sort((a, b) => a.day - b.day || a.prio - b.prio);

const adminIdSel = `(SELECT id FROM users WHERE LOWER(email)='admin@banquethub.vn')`;
const keeperEmail = allEmployees[1].email;
const keeperIdSel = `(SELECT id FROM users WHERE email=${q(keeperEmail)})`;
const movementSqlValues = [];
const orderConsumptionsMap = new Map(); // orderCode -> Map(ic -> {qty, unitCost})

function recordConsumption(orderCode, ic, qty, unitCost) {
  if (!orderConsumptionsMap.has(orderCode)) orderConsumptionsMap.set(orderCode, new Map());
  const m = orderConsumptionsMap.get(orderCode);
  const prev = m.get(ic) || { qty: 0, unitCost };
  m.set(ic, { qty: Math.round((prev.qty + qty) * 1000) / 1000, unitCost });
}

for (const ev of events) {
  if (ev.type === 'RECEIPT') {
    const r = ev.r;
    for (const l of r.lines) {
      const st = state[l.i];
      const before = st.stock;
      const avgBefore = st.avg || l.price;
      const after = Math.round((before + l.qty) * 1000) / 1000;
      const avgAfter = Math.round(((before * st.avg + l.qty * l.price) / after) * 10000) / 10000;
      st.stock = after;
      st.avg = avgAfter;
      movementSqlValues.push(
        `((SELECT id FROM ingredients WHERE code=${q(l.code)}), 'IMPORT', ${l.qty}, ${before}, ${after}, ${l.price}, ${avgBefore}, ${avgAfter}, 'STOCK_RECEIPT', (SELECT id FROM stock_receipts WHERE code=${q(r.code)}), ${q(r.code)}, ${q('Nhập kho từ ' + SUPPLIERS[r.sup][1] + ' theo phiếu ' + r.code)}, ${keeperIdSel}, 'Nguyễn Văn Hoàng', ${ts(r.day, 9, 30)})`
      );
    }
  } else if (ev.type === 'ORDER') {
    const o = ev.o;
    for (const [ic, qty] of o.perOrderIng.entries()) {
      const iIdx = ingIndexByCode.get(ic);
      const st = state[iIdx];
      const before = st.stock;
      const after = Math.round((before - qty) * 1000) / 1000;
      if (after < 0) throw new Error(`Tồn âm khi trừ đơn ${o.orderCode} nguyên liệu ${ic}: ${before} - ${qty}`);
      const unitCost = st.avg || INGREDIENTS[iIdx][4];
      st.stock = after;
      recordConsumption(o.orderCode, ic, qty, unitCost);
      movementSqlValues.push(
        `((SELECT id FROM ingredients WHERE code=${q(ic)}), 'EXPORT', ${-qty}, ${before}, ${after}, ${unitCost}, ${unitCost}, ${unitCost}, 'ORDER', (SELECT id FROM orders WHERE order_code=${q(o.orderCode)}), ${q(o.orderCode)}, ${q('Xuất kho phục vụ đơn tiệc ' + o.orderCode)}, ${keeperIdSel}, 'Nguyễn Văn Hoàng', ${ts(o.paidDay, 14, 15)})`
      );
    }
  } else if (ev.type === 'ADJ') {
    const adj = ev.adj;
    const iIdx = ingIndexByCode.get(adj.ingCode);
    const st = state[iIdx];
    const before = st.stock;
    const after = Math.round((before + adj.qty) * 1000) / 1000;
    if (after < 0) throw new Error(`Tồn âm khi điều chỉnh ${adj.code}`);
    const unitCost = st.avg || INGREDIENTS[iIdx][4];
    st.stock = after;
    adj.unitCostSnapshot = unitCost;
    movementSqlValues.push(
      `((SELECT id FROM ingredients WHERE code=${q(adj.ingCode)}), 'ADJUSTMENT', ${adj.qty}, ${before}, ${after}, ${unitCost}, ${unitCost}, ${unitCost}, 'STOCK_ADJUSTMENT', (SELECT id FROM stock_adjustments WHERE code=${q(adj.code)}), ${q(adj.code)}, ${q(adj.reason)}, ${adminIdSel}, 'Quản Trị Viên BanquetHub', ${ts(adj.day, 16, 0)})`
    );
  } else if (ev.type === 'EXP_BATCH') {
    const { ep, br } = ev;
    for (const bi of br.items) {
      const iIdx = ingIndexByCode.get(bi.ic);
      const st = state[iIdx];
      const before = st.stock;
      const after = Math.round((before - bi.qty) * 1000) / 1000;
      if (after < 0) throw new Error(`Tồn âm khi xuất đợt ${ep.code}`);
      const unitCost = st.avg || INGREDIENTS[iIdx][4];
      st.stock = after;
      bi.unitCost = unitCost;
      if (ep.order) recordConsumption(ep.order.orderCode, bi.ic, bi.qty, unitCost);
      movementSqlValues.push(
        `((SELECT id FROM ingredients WHERE code=${q(bi.ic)}), 'EXPORT', ${-bi.qty}, ${before}, ${after}, ${unitCost}, ${unitCost}, ${unitCost}, 'STOCK_EXPORT_REQUEST', (SELECT id FROM stock_export_requests WHERE code=${q(ep.code)}), ${q(ep.code)}, ${q('Xuất kho đợt #' + br.batchNo + ' phiếu ' + ep.code + ' bàn giao cho ' + ep.recipient[0])}, ${keeperIdSel}, 'Nguyễn Văn Hoàng', ${ts(ep.day, 10 + br.batchNo, 15)})`
      );
    }
  }
}

add('-- Nguyên liệu kho (tồn kho và giá vốn khớp 100% sổ biến động)');
add('INSERT INTO ingredients (code, name, unit, min_stock_threshold, current_stock, avg_unit_cost, weekly_supply_capacity, active, version) VALUES');
add(
  INGREDIENTS.map((g, i) => `(${q(g[0])}, ${q(g[1])}, ${q(g[2])}, ${g[3]}, ${state[i].stock}, ${state[i].avg || g[4]}, ${g[6]}, true, 0)`).join(',\n') + ';'
);

add('-- Phiếu nhập kho đã xác nhận & phiếu dự kiến tuần tới');
for (const r of receiptList) {
  const supSel = `(SELECT id FROM suppliers WHERE code=${q(SUPPLIERS[r.sup][0])})`;
  add(`INSERT INTO stock_receipts (code, supplier_id, receipt_date, status, total_amount, amount_paid, payment_status, last_paid_at, note, created_by, created_by_name, confirmed_at, confirmed_by, confirmed_by_name, version, created_at, updated_at) VALUES (${q(r.code)}, ${supSel}, '${dayStr(r.day)}', 'CONFIRMED', ${r.total}, ${r.paid}, ${q(r.pstatus)}, ${r.paid > 0 ? ts(r.day + 2, 15, 0) : 'NULL'}, ${q('Nhập nguyên liệu bếp tiệc từ ' + SUPPLIERS[r.sup][1])}, ${keeperIdSel}, 'Nguyễn Văn Hoàng', ${ts(r.day, 9, 30)}, ${adminIdSel}, 'Quản Trị Viên BanquetHub', 0, ${ts(r.day, 8, 30)}, ${ts(r.day, 9, 30)});`);
  const rid = `(SELECT id FROM stock_receipts WHERE code=${q(r.code)})`;
  add('INSERT INTO stock_receipt_items (receipt_id, ingredient_id, line_no, unit, quantity, unit_price, line_total) VALUES');
  add(
    r.lines
      .map((l, k) => `(${rid}, (SELECT id FROM ingredients WHERE code=${q(l.code)}), ${k + 1}, ${q(INGREDIENTS[l.i][2])}, ${l.qty}, ${l.price}, ${Math.round(l.qty * l.price)})`)
      .join(',\n') + ';'
  );
  if (r.paid > 0) {
    add(`INSERT INTO supplier_payments (stock_receipt_id, supplier_id, amount, payment_date, payment_method, note, created_by, created_at) VALUES (${rid}, ${supSel}, ${r.paid}, '${dayStr(r.day + 2)}', 'BANK_TRANSFER', ${q('Ủy nhiệm chi thanh toán phiếu nhập ' + r.code)}, ${adminIdSel}, ${ts(r.day + 2, 15, 0)});`);
  }
}

const draftPlans = [[0, 2], [2, 3], [3, 3], [4, 4], [5, 5]];
draftPlans.forEach(([sup, planDay], k) => {
  const code = `PN-${String(receiptList.length + k + 1).padStart(6, '0')}`;
  const picks = INGREDIENTS.filter(g => g[7] === sup).slice(0, 4);
  const total = picks.reduce((s, g) => s + Math.round(g[3] * 2.5 * g[4]), 0);
  add(`INSERT INTO stock_receipts (code, supplier_id, receipt_date, status, total_amount, amount_paid, payment_status, note, created_by, created_by_name, version, planned_receipt_date) VALUES (${q(code)}, (SELECT id FROM suppliers WHERE code=${q(SUPPLIERS[sup][0])}), '${dayStr(planDay)}', 'DRAFT', ${total}, 0, 'UNPAID', 'Kế hoạch nhập nguyên liệu tươi sống cho lịch tiệc tuần tới', ${keeperIdSel}, 'Nguyễn Văn Hoàng', 0, '${dayStr(planDay)}');`);
  add('INSERT INTO stock_receipt_items (receipt_id, ingredient_id, line_no, unit, quantity, unit_price, line_total) VALUES');
  add(
    picks
      .map((g, j) => `((SELECT id FROM stock_receipts WHERE code=${q(code)}), (SELECT id FROM ingredients WHERE code=${q(g[0])}), ${j + 1}, ${q(g[2])}, ${Math.round(g[3] * 2.5 * 10) / 10}, ${g[4]}, ${Math.round(g[3] * 2.5 * g[4])})`)
      .join(',\n') + ';'
  );
});

// ---------- 4. Món ăn, Định lượng, Thực đơn, Voucher thực tế ----------
add('-- 4. Món ăn (72 món) & Thực đơn (10 set)');
add('INSERT INTO dishes (code, name, description, image_url, price, price_table_10, status, category_id) VALUES');
add(
  DISHES.map(d => `(${q(d[0])}, ${q(d[1])}, ${q(d[5])}, ${q(images[d[0]]?.url ?? null)}, ${d[3]}, ${d[4]}, 'ACTIVE', (SELECT id FROM dish_categories WHERE code=${q(d[2])}))`).join(',\n') + ';'
);
const recipeRows = [];
for (const d of DISHES) {
  for (const [ic, qty] of d[7]) {
    recipeRows.push(`((SELECT id FROM dishes WHERE code=${q(d[0])}), (SELECT id FROM ingredients WHERE code=${q(ic)}), ${qty})`);
  }
}
add('INSERT INTO recipe_items (dish_id, ingredient_id, quantity) VALUES');
add(recipeRows.join(',\n') + ';');

add('INSERT INTO menus (code, name, description, image_url, status) VALUES');
add(MENUS.map(m => `(${q(m[0])}, ${q(m[1])}, ${q(m[2])}, ${q(images[m[3][2] || m[3][0]]?.url ?? null)}, 'ACTIVE')`).join(',\n') + ';');
const menuRows = [];
for (const m of MENUS) {
  m[3].forEach((dc, k) => menuRows.push(`((SELECT id FROM menus WHERE code=${q(m[0])}), (SELECT id FROM dishes WHERE code=${q(dc)}), 1, ${k + 1})`));
}
add('INSERT INTO menu_items (menu_id, dish_id, quantity_per_table, display_order) VALUES');
add(menuRows.join(',\n') + ';');

add('-- 5. Mã ưu đãi thương mại thực tế');
add('INSERT INTO vouchers (code, name, description, discount_type, discount_value, max_discount_amount, min_order_amount, start_date, end_date, usage_limit, used_count, limit_per_user, is_active) VALUES');
add(
  [
    ['TIECXUAN2027', 'Ưu đãi mùa cưới Xuân', 'Giảm 500.000đ cho hợp đồng tiệc từ 12 triệu', 'FIXED', 500000, null, 12000000, -30, 75, 100, 3, true],
    ['BANQUET10', 'Đặt tiệc sớm giảm 10%', 'Giảm 10% tối đa 1.500.000đ cho đơn từ 15 triệu', 'PERCENTAGE', 10, 1500000, 15000000, -30, 90, 200, 6, true],
    ['HYSU1TR', 'Mừng hỷ sự từ 25 triệu', 'Giảm trực tiếp 1.000.000đ cho tiệc cưới từ 25 triệu', 'FIXED', 1000000, null, 25000000, -35, 90, 80, 5, true],
    ['DAITIEC12', 'Đại tiệc sảnh lớn giảm 12%', 'Áp dụng từ 35 triệu, giảm tối đa 4.000.000đ', 'PERCENTAGE', 12, 4000000, 35000000, -15, 75, 40, 2, true],
    ['CUOITUAN800K', 'Tiệc gia đình cuối tuần', 'Giảm 800.000đ cho đơn từ 18 triệu', 'FIXED', 800000, null, 18000000, -20, 45, 80, 3, true],
    ['THUDONG500K', 'Chương trình mùa cưới Thu Đông', 'Chương trình ưu đãi quý trước đã kết thúc thời hạn áp dụng', 'FIXED', 500000, null, 10000000, -120, -15, 60, 60, false],
  ]
    .map(v => `(${q(v[0])}, ${q(v[1])}, ${q(v[2])}, ${q(v[3])}, ${v[4]}, ${n(v[5])}, ${v[6]}, ${ts(v[7], 0, 0)}, ${ts(v[8], 23, 59)}, ${v[9]}, ${v[10]}, 2, ${v[11]})`)
    .join(',\n') + ';'
);

// ---------- 6. Toàn bộ 42 đơn đặt tiệc, giữ chỗ kho, tiêu hao COGS & yêu cầu hủy ----------
add('-- 6. Đơn đặt tiệc (42 đơn thực tế)');
for (const o of allOrders) {
  const userSel = `(SELECT id FROM users WHERE email=${q(o.cust.email)})`;
  const menuSel = `(SELECT id FROM menus WHERE code=${q(o.menuCode)})`;
  const evTs = ts(o.evDay, o.evHour, o.evMin);
  const setupTs = ts(o.evDay, Math.max(5, o.evHour - 3), o.evMin);
  const crTs = ts(o.createdDay, 10, 0);
  const expTs = o.orderStatus === 'PENDING_PAYMENT' ? `(now() + interval '14 minutes')` : ts(o.createdDay, 10, 15);
  const paidTs = o.paidDay !== null ? ts(o.paidDay, 14, 15) : 'NULL';
  const cancelledTs = o.orderStatus === 'CANCELLED' ? ts(o.createdDay, 10, 10) : 'NULL';

  add(`INSERT INTO orders (order_code, user_id, customer_name, customer_phone, customer_email, contact_name, contact_phone, event_date_time, setup_date_time, table_count, guest_count, guests_per_table, portion_scale_percent, price_scale_percent, event_location, event_latitude, event_longitude, menu_id, menu_name_snapshot, voucher_code, discount_amount, subtotal_amount, total_amount, order_status, payment_status, paid_at, payment_expires_at, cancellation_reason, cancelled_at, cancelled_by, is_custom_items, note, created_at, updated_at) VALUES (${q(o.orderCode)}, ${userSel}, ${q(o.cust.name)}, ${q(o.cust.phone)}, ${q(o.cust.email)}, ${q(o.cust.name)}, ${q(o.cust.phone)}, ${evTs}, ${setupTs}, ${o.tableCount}, ${o.guestCount}, ${o.guestsPerTable}, ${o.portionScale}, ${o.priceScale}, ${q(o.venue[0])}, ${o.venue[1]}, ${o.venue[2]}, ${menuSel}, ${q(o.menuName)}, ${q(o.voucherCode)}, ${o.discount}, ${o.subtotal}, ${o.total}, ${q(o.orderStatus)}, ${q(o.paymentStatus)}, ${paidTs}, ${expTs}, ${q(o.cancelReason)}, ${cancelledTs}, ${o.orderStatus === 'CANCELLED' ? userSel : 'NULL'}, false, ${q(o.note)}, ${crTs}, ${o.orderStatus === 'COMPLETED' ? ts(o.evDay, 15, 30) : crTs});`);

  const oid = `(SELECT id FROM orders WHERE order_code=${q(o.orderCode)})`;
  add('INSERT INTO order_items (order_id, dish_id, dish_name_snapshot, unit_price_snapshot, quantity_per_table, total_quantity, line_total, created_at) VALUES');
  add(
    o.items
      .map(it => `(${oid}, (SELECT id FROM dishes WHERE code=${q(it.dishCode)}), ${q(it.dishName)}, ${it.unitPrice}, 1, ${it.totalQty}, ${it.lineTotal}, ${crTs})`)
      .join(',\n') + ';'
  );

  if (o.paymentStatus === 'PAID') {
    add(`INSERT INTO payment_transactions (order_id, provider, transaction_reference, provider_transaction_no, amount, currency, status, payment_url, created_at, updated_at, paid_at, expires_at, query_count) VALUES (${oid}, 'SEPAY', ${q('SEPAY-' + o.orderCode)}, ${q('FT26' + o.orderCode.replace(/[^0-9]/g, ''))}, ${o.total}, 'VND', 'SUCCESS', 'https://my.sepay.vn/payment/qr', ${ts(o.paidDay, 14, 5)}, ${paidTs}, ${paidTs}, ${ts(o.paidDay, 14, 20)}, 1);`);
  }

  add(`INSERT INTO stock_reservations (order_id, status, expires_at, created_at, released_at, event_week_start, event_week_end) VALUES (${oid}, ${q(o.resStatus)}, ${expTs}, ${crTs}, ${o.resStatus === 'RELEASED' ? cancelledTs : 'NULL'}, '${o.weekStart}', '${o.weekEnd}');`);
  const resId = `(SELECT id FROM stock_reservations WHERE order_id=${oid})`;
  add('INSERT INTO stock_reservation_items (reservation_id, ingredient_id, reserved_quantity, unit, created_at) VALUES');
  add(
    [...o.perOrderIng.entries()]
      .map(([ic, qty]) => `(${resId}, (SELECT id FROM ingredients WHERE code=${q(ic)}), ${qty}, ${q(INGREDIENTS[ingIndexByCode.get(ic)][2])}, ${crTs})`)
      .join(',\n') + ';'
  );

  const cons = orderConsumptionsMap.get(o.orderCode);
  if (cons && cons.size > 0) {
    add('INSERT INTO order_ingredient_consumptions (order_id, ingredient_id, quantity_used, unit_cost_snapshot, total_cost, recorded_at, restocked) VALUES');
    add(
      [...cons.entries()]
        .map(([ic, c]) => `(${oid}, (SELECT id FROM ingredients WHERE code=${q(ic)}), ${c.qty}, ${c.unitCost}, ${Math.round(c.qty * c.unitCost * 100) / 100}, ${paidTs !== 'NULL' ? paidTs : crTs}, false)`)
        .join(',\n') + ';'
    );
  }

  const histories = [];
  if (o.paymentStatus === 'PAID') {
    histories.push(`(${oid}, 'PENDING_PAYMENT', 'PAID', 'Hệ thống thanh toán', 'Đã xác nhận chuyển khoản thanh toán đơn tiệc', ${paidTs})`);
  }
  if (o.orderStatus === 'PREPARING' || o.orderStatus === 'COMPLETED') {
    histories.push(`(${oid}, 'PAID', 'PREPARING', 'Trần Quốc Khánh', 'Bếp trung tâm tiếp nhận thực đơn và lên lịch sơ chế', ${ts(o.evDay - 1, 16, 0)})`);
  }
  if (o.orderStatus === 'COMPLETED') {
    histories.push(`(${oid}, 'PREPARING', 'COMPLETED', 'Bùi Thanh Tùng', 'Hoàn thành phục vụ tiệc và nghiệm thu bàn giao cùng gia chủ', ${ts(o.evDay, 15, 30)})`);
  }
  if (o.orderStatus === 'CANCELLED') {
    histories.push(`(${oid}, 'PENDING_PAYMENT', 'CANCELLED', ${q(o.cust.name)}, ${q(o.cancelReason)}, ${cancelledTs})`);
  }
  if (histories.length > 0) {
    add('INSERT INTO order_status_histories (order_id, from_status, to_status, changed_by_name, reason, created_at) VALUES');
    add(histories.join(',\n') + ';');
  }

  if (o.wantCancelRequest) {
    add(`INSERT INTO order_cancellation_requests (order_id, requested_by, source, status, reason, stock_resolution, refund_amount, created_at, updated_at) VALUES (${oid}, ${userSel}, 'CUSTOMER', 'PENDING_REVIEW', 'Gia đình xin dời lịch tổ chức tiệc báo hỷ sang tháng sau do lịch công tác đột xuất.', 'NONE', ${o.total}, ${ts(0, 8, 45)}, ${ts(0, 8, 45)});`);
  }
}

// ---------- 7. Phiếu yêu cầu & xuất kho nhiều đợt (7 phiếu) ----------
add('-- 7. Phiếu yêu cầu & xuất kho theo đợt');
for (const ep of exportPlans) {
  const oid = ep.order ? `(SELECT id FROM orders WHERE order_code=${q(ep.order.orderCode)})` : 'NULL';
  const oSnap = ep.order ? q(ep.order.orderCode) : 'NULL';
  const recSel = `(SELECT id FROM users WHERE email=${q(ep.recipient[2])})`;
  const reqSel = `(SELECT id FROM users WHERE email=${q(ep.requester[1])})`;
  const compSel = ep.completer ? `(SELECT id FROM users WHERE LOWER(email)=${q(ep.completer[1].toLowerCase())})` : 'NULL';
  const compName = ep.completer ? q(ep.completer[0]) : 'NULL';
  const compTs = ep.completer ? ts(ep.day, 12, 0) : 'NULL';
  const empConfSt = ep.confirmed ? q('CONFIRMED_FULL') : 'NULL';
  const empConfNote = ep.confirmed ? q('Bếp đã kiểm đếm đủ 2 đợt, nguyên liệu tươi đạt chuẩn lên mâm') : 'NULL';
  const empConfBy = ep.confirmed ? recSel : 'NULL';
  const empConfByName = ep.confirmed ? q(ep.recipient[0]) : 'NULL';
  const empConfAt = ep.confirmed ? ts(ep.day, 13, 0) : 'NULL';

  add(`INSERT INTO stock_export_requests (code, order_id, order_code_snapshot, recipient_user_id, recipient_name, recipient_role, purpose, needed_at, status, export_batch_count, shortage_reason, requested_by, requested_by_name, completed_by, completed_by_name, completed_at, employee_confirmed_status, employee_confirm_note, employee_confirmed_by, employee_confirmed_by_name, employee_confirmed_at, rejected_reason, created_at, updated_at) VALUES (${q(ep.code)}, ${oid}, ${oSnap}, ${recSel}, ${q(ep.recipient[0])}, ${q(ep.recipient[1])}, ${q(ep.purpose)}, ${ts(ep.neededDay, 8, 0)}, ${q(ep.status)}, ${ep.batchRecords.length}, ${q(ep.shortageReason || null)}, ${reqSel}, ${q(ep.requester[0])}, ${compSel}, ${compName}, ${compTs}, ${empConfSt}, ${empConfNote}, ${empConfBy}, ${empConfByName}, ${empConfAt}, ${q(ep.rejectedReason || null)}, ${ts(ep.day, 8, 30)}, ${ts(ep.day, 12, 30)});`);

  const reqId = `(SELECT id FROM stock_export_requests WHERE code=${q(ep.code)})`;
  add('INSERT INTO stock_export_request_items (request_id, ingredient_id, unit, requested_quantity, issued_quantity, note) VALUES');
  add(
    ep.items
      .map(it => `(${reqId}, (SELECT id FROM ingredients WHERE code=${q(it.ic)}), ${q(INGREDIENTS[ingIndexByCode.get(it.ic)][2])}, ${it.reqQty}, ${it.issuedQty}, 'Xuất theo định lượng bếp tiệc')`)
      .join(',\n') + ';'
  );

  for (const br of ep.batchRecords) {
    add(`INSERT INTO stock_export_batches (request_id, batch_no, handed_over_to, note, issued_by, issued_by_name, issued_at) VALUES (${reqId}, ${br.batchNo}, ${q(ep.recipient[0])}, ${q('Bàn giao đợt #' + br.batchNo + ' tại cửa kho trung tâm')}, ${keeperIdSel}, 'Nguyễn Văn Hoàng', ${ts(ep.day, 10 + br.batchNo, 15)});`);
    const bId = `(SELECT id FROM stock_export_batches WHERE request_id=${reqId} AND batch_no=${br.batchNo})`;
    add('INSERT INTO stock_export_batch_items (batch_id, ingredient_id, unit, quantity, unit_cost_snapshot) VALUES');
    add(
      br.items
        .map(bi => `(${bId}, (SELECT id FROM ingredients WHERE code=${q(bi.ic)}), ${q(INGREDIENTS[ingIndexByCode.get(bi.ic)][2])}, ${bi.qty}, ${bi.unitCost})`)
        .join(',\n') + ';'
    );
  }
}

// ---------- 8. Kiểm kê & Hao hụt, Sổ biến động kho, Chi phí vận hành, Yêu thích & Thực đơn lưu ----------
add('-- 8. Phiếu kiểm kê & Hao hụt');
for (const adj of adjustments) {
  const iIdx = ingIndexByCode.get(adj.ingCode);
  const snapCost = adj.unitCostSnapshot || state[iIdx].avg || INGREDIENTS[iIdx][4];
  const reviewed = adj.status !== 'PENDING';
  add(`INSERT INTO stock_adjustments (code, ingredient_id, quantity_change, reason, adjustment_category, evidence_image_url, unit_cost_snapshot, approval_status, reviewed_by, reviewed_by_name, reviewed_at, review_note, created_by, created_by_name, created_at) VALUES (${q(adj.code)}, (SELECT id FROM ingredients WHERE code=${q(adj.ingCode)}), ${adj.qty}, ${q(adj.reason)}, ${q(adj.cat)}, ${q(adj.ev)}, ${snapCost}, ${q(adj.status)}, ${reviewed ? adminIdSel : 'NULL'}, ${reviewed ? q('Quản Trị Viên BanquetHub') : 'NULL'}, ${reviewed ? ts(adj.day, 16, 0) : 'NULL'}, ${q(adj.note)}, ${keeperIdSel}, 'Nguyễn Văn Hoàng', ${ts(adj.day, 14, 30)});`);
}

add('-- 9. Sổ biến động kho tổng hợp');
add('INSERT INTO stock_movements (ingredient_id, movement_type, quantity_change, stock_before, stock_after, unit_cost, avg_cost_before, avg_cost_after, reference_type, reference_id, reference_code, note, performed_by, performed_by_name, created_at) VALUES');
add(movementSqlValues.join(',\n') + ';');

add('-- 10. Chi phí vận hành');
const EXPENSES = [
  ['EXP-000001', 'Thuê mặt bằng bếp trung tâm & kho lạnh Long Biên', 'RENT', 22000000, -24, 'PAID'],
  ['EXP-000002', 'Tiền điện 3 pha, nước sạch & gas bếp công nghiệp', 'UTILITIES', 6400000, -18, 'PAID'],
  ['EXP-000003', 'Truyền thông bộ thực đơn cưới miền Bắc trên kênh số', 'MARKETING', 4500000, -15, 'PAID'],
  ['EXP-000004', 'Giặt ủi khăn trải bàn, áo ghế & khử khuẩn bát đĩa sứ', 'CLEANING', 2350000, -11, 'PAID'],
  ['EXP-000005', 'Thuê xe tải lạnh tăng cường chở cỗ cưới cuối tuần', 'OTHER', 3200000, -7, 'PAID'],
  ['EXP-000006', 'Mua bổ sung khay giữ nhiệt inox & bếp cồn phục vụ bàn tiệc', 'OTHER', 3850000, -5, 'PAID'],
  ['EXP-000007', 'Hóa đơn điện nước bổ sung đợt cao điểm cưới cuối tháng', 'UTILITIES', 2900000, -2, 'UNPAID'],
  ['EXP-000008', 'In ấn thực đơn để bàn & phiếu sơ đồ sảnh cưới', 'MARKETING', 1750000, -1, 'UNPAID'],
];
add('INSERT INTO operating_expenses (expense_code, name, category, amount, incurred_date, payment_status, paid_at, note, created_by) VALUES');
add(
  EXPENSES.map(
    e =>
      `(${q(e[0])}, ${q(e[1])}, ${q(e[2])}, ${e[3]}, '${dayStr(e[4])}', ${q(e[5])}, ${e[5] === 'PAID' ? ts(e[4], 16, 0) : 'NULL'}, 'Chi phí vận hành dịch vụ tiệc lưu động & sảnh cưới', ${adminIdSel})`
  ).join(',\n') + ';'
);

add('-- 11. Món yêu thích & Thực đơn đã lưu của khách hàng thực tế');
const favDishes = ['DISH-001', 'DISH-012', 'DISH-016', 'DISH-025', 'DISH-029', 'DISH-031', 'DISH-037', 'DISH-049', 'DISH-054', 'DISH-062'];
add('INSERT INTO customer_favorite_dishes (user_id, dish_id) VALUES');
add(
  [
    ...favDishes.slice(0, 7).map(dc => `((SELECT id FROM users WHERE email='baotran.hn88@gmail.com'), (SELECT id FROM dishes WHERE code=${q(dc)}))`),
    ...favDishes.slice(3).map(dc => `((SELECT id FROM users WHERE email='thuha.nguyen92@gmail.com'), (SELECT id FROM dishes WHERE code=${q(dc)}))`),
  ].join(',\n') + ';'
);

add(`INSERT INTO customer_saved_menus (user_id, name, note, default_table_count, default_guest_count, default_guests_per_table, source) VALUES
  ((SELECT id FROM users WHERE email='baotran.hn88@gmail.com'), 'Mâm cỗ lễ ăn hỏi 15 mâm tại nhà gái', 'Mâm 6 khách truyền thống Hà Nội, không ăn cay', 15, 90, 6, 'MANUAL'),
  ((SELECT id FROM users WHERE email='baotran.hn88@gmail.com'), 'Tiệc cưới sảnh Trống Đồng 35 bàn', 'Bàn 10 khách ngân sách khoảng 2.400.000đ/bàn', 35, 350, 10, 'AI_RECOMMENDATION'),
  ((SELECT id FROM users WHERE email='thuha.nguyen92@gmail.com'), 'Tiệc tất niên công ty 25 bàn', 'Ưu tiên cá lăng sông Đà và lẩu nóng cuối tiệc', 25, 250, 10, 'MANUAL');`);

const savedMenu1 = `(SELECT id FROM customer_saved_menus WHERE name='Mâm cỗ lễ ăn hỏi 15 mâm tại nhà gái' LIMIT 1)`;
const savedMenu2 = `(SELECT id FROM customer_saved_menus WHERE name='Tiệc cưới sảnh Trống Đồng 35 bàn' LIMIT 1)`;
const savedMenu3 = `(SELECT id FROM customer_saved_menus WHERE name='Tiệc tất niên công ty 25 bàn' LIMIT 1)`;
const smItems = [];
['DISH-001', 'DISH-012', 'DISH-029', 'DISH-017', 'DISH-037', 'DISH-048', 'DISH-050', 'DISH-054', 'DISH-062'].forEach((dc, idx) =>
  smItems.push(`(${savedMenu1}, (SELECT id FROM dishes WHERE code=${q(dc)}), 1, ${idx + 1})`)
);
['DISH-013', 'DISH-002', 'DISH-030', 'DISH-016', 'DISH-022', 'DISH-039', 'DISH-046', 'DISH-049', 'DISH-055', 'DISH-069'].forEach((dc, idx) =>
  smItems.push(`(${savedMenu2}, (SELECT id FROM dishes WHERE code=${q(dc)}), 1, ${idx + 1})`)
);
['DISH-005', 'DISH-011', 'DISH-031', 'DISH-025', 'DISH-040', 'DISH-047', 'DISH-060', 'DISH-063'].forEach((dc, idx) =>
  smItems.push(`(${savedMenu3}, (SELECT id FROM dishes WHERE code=${q(dc)}), 1, ${idx + 1})`)
);
add('INSERT INTO customer_saved_menu_items (saved_menu_id, dish_id, quantity_per_table, display_order) VALUES');
add(smItems.join(',\n') + ';');

add('-- 12. Đồng bộ bộ đếm sequence tránh trùng mã khi tạo mới');
add(`SELECT setval('supplier_code_seq', 20);`);
add(`SELECT setval('ingredient_code_seq', 200);`);
add(`SELECT setval('menu_code_seq', 30);`);
add(`SELECT setval('stock_receipt_code_seq', ${receiptList.length + draftPlans.length + 10});`);
add(`SELECT setval('stock_adjustment_code_seq', 20);`);
add(`SELECT setval('operating_expense_code_seq', 20);`);
add(`SELECT setval('order_code_seq', ${allOrders.length + 20});`);
add(`SELECT setval('stock_export_request_code_seq', ${exportPlans.length + 5});`);

const outSql = sql.join('\n') + '\n';
const v34Path = path.resolve(__dirname, '../../backend/src/main/resources/db/migration/V34__realistic_northern_wedding_production_data.sql');
writeFileSync(v34Path, outSql, 'utf8');
writeFileSync(new URL('./realistic-seed.sql', import.meta.url), outSql, 'utf8');

console.log(
  `Đã xuất V34 migration (${Math.round(Buffer.byteLength(outSql, 'utf8') / 1024)}KB): 1 admin giữ nguyên + ${newUsers.length} nhân sự/khách hàng tên thật, ${allEmployees.length} nhân sự, ${INGREDIENTS.length} nguyên liệu, ${DISHES.length} món, ${MENUS.length} thực đơn, ${allOrders.length} đơn tiệc, ${exportPlans.length} phiếu xuất kho.`
);
