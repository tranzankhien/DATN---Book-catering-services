// Tạo 28 đơn đặt tiệc sắp tới + 7 phiếu xuất kho nhiều đợt qua REST API thực tế
// để giữ chỗ kho theo tuần, trạng thái thanh toán, yêu cầu hủy và xuất kho nhiều đợt hoàn toàn nhất quán.
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const BASE = process.env.API_BASE || 'http://localhost:8080/api/v1';
const customers = JSON.parse(readFileSync(new URL('./customers.json', import.meta.url), 'utf8'));
const CUSTOMER_PASSWORD = process.env.SEED_USER_PASSWORD || 'User@123';
const ADMIN = { email: 'admin@banquethub.vn', password: process.env.SEED_ADMIN_PASSWORD || 'Admin@123' };
const EMP_MAIN = { email: 'employee@banquethub.vn', password: process.env.SEED_EMPLOYEE_PASSWORD || 'Employee@123' };

const psql = sql =>
  execFileSync('docker', ['exec', 'banquet-hub-postgres', 'psql', '-U', 'banquet_user', '-d', 'banquet_hub', '-At', '-F', '|', '-c', sql], {
    encoding: 'utf8',
  })
    .trim()
    .split('\n')
    .filter(Boolean)
    .map(l => l.split('|'));

const menus = psql(
  `SELECT m.id, m.code, string_agg(d.id::text, ',' ORDER BY mi.display_order) FROM menus m JOIN menu_items mi ON mi.menu_id=m.id JOIN dishes d ON d.id=mi.dish_id GROUP BY m.id, m.code ORDER BY m.id`
).map(([id, code, dishes]) => ({ id: +id, code, dishIds: dishes.split(',').map(Number) }));

const allDishIds = psql('SELECT id FROM dishes ORDER BY id').map(r => +r[0]);
const ingByCode = new Map(psql('SELECT code, id FROM ingredients').map(([c, id]) => [c, +id]));

let seed = 882026;
const rnd = () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = a => a[Math.floor(rnd() * a.length)];

async function call(method, path, token, body) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    json = { raw: text };
  }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${(json.message || text).slice(0, 220)}`);
  return json.data ?? json;
}

const login = async (email, password) => (await call('POST', '/auth/login', null, { email, password })).accessToken;

const VENUES = [
  ['Trống Đồng Palace Hàng Cót, 40 Hàng Cót, Hoàn Kiếm, Hà Nội', 21.0381, 105.8467],
  ['Trống Đồng Palace Thành Công, 22 Thành Công, Ba Đình, Hà Nội', 21.0218, 105.8157],
  ['Trống Đồng Palace Hoàng Quốc Việt, Cầu Giấy, Hà Nội', 21.0464, 105.7925],
  ['Tư gia nhà gái, 118 Nguyễn Sơn, Long Biên, Hà Nội', 21.0439, 105.8812],
  ['Tư gia lễ thành hôn, Xã Đông Hội, Đông Anh, Hà Nội', 21.0925, 105.8641],
  ['Trung tâm tiệc cưới Vạn Hoa, 98 Thái Thịnh, Đống Đa, Hà Nội', 21.0085, 105.8192],
  ['Nhà văn hóa phường Mỹ Đình 2, Nam Từ Liêm, Hà Nội', 21.0294, 105.7712],
  ['Khu đô thị Ciputra, Tây Hồ, Hà Nội', 21.0782, 105.7955],
  ['Tư gia lễ ăn hỏi, Phố Đình Bảng, Từ Sơn, Bắc Ninh', 21.1095, 105.9571],
  ['Công ty Cổ phần Công nghệ Thăng Long, Duy Tân, Cầu Giấy, Hà Nội', 21.0308, 105.7834],
];

const NOTES = [
  'Mâm 6 khách truyền thống, dọn súp nóng ngay khi khách ngồi đủ mâm.',
  'Có 2 mâm khách lớn tuổi, nhờ bếp ninh mềm món hầm và giảm cay.',
  'Tiệc cưới nhà trai, đội phục vụ có mặt trước 3 tiếng để trải khăn bàn trắng vàng.',
  'Tách riêng 1 mâm dự phòng cho họ nhà gái đi đón dâu về.',
  null,
  'Chuẩn bị đầy đủ bát đĩa sứ trắng, bếp cồn cho món nóng và tăm trà cuối tiệc.',
  null,
];

const SLOT_HOURS = [
  [8, 30],
  [11, 0],
  [11, 30],
  [15, 0],
  [17, 30],
  [18, 0],
  [18, 30],
];

function eventAt(dayOffset, [h, m]) {
  const d = new Date(Date.now() + 7 * 3600e3 + dayOffset * 864e5);
  const iso = `${d.toISOString().slice(0, 10)}T${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00+07:00`;
  const setupMs = new Date(iso).getTime() - 3 * 3600e3;
  const sd = new Date(setupMs + 7 * 3600e3).toISOString().slice(0, 19) + '+07:00';
  return { event: iso, setup: sd };
}

const adminToken = await login(ADMIN.email, ADMIN.password);
const empToken = await login(EMP_MAIN.email, EMP_MAIN.password);
const chefToken = await login('khanh.tranquoc@banquethub.vn', EMP_MAIN.password);

const FATES = [
  ...Array(14).fill('PAID'),
  ...Array(4).fill('PAID_PREPARING'),
  ...Array(4).fill('PENDING'),
  ...Array(4).fill('CANCEL_UNPAID'),
  ...Array(2).fill('PAID_CANCEL_REQUEST'),
];

const perDay = new Map();
const plan = FATES.map((fate, i) => {
  let day = fate === 'PAID_PREPARING' ? 2 + (i % 3) : 2 + Math.floor(rnd() * 25);
  while ((perDay.get(day) || 0) >= 3) day++;
  perDay.set(day, (perDay.get(day) || 0) + 1);
  return {
    i,
    day,
    fate,
    tables: pick([10, 12, 15, 18, 20, 25, 30, 35, 40]),
    guestsPerTable: i % 3 === 0 ? 10 : 6,
    menuIdx: i % (menus.length + 1),
  };
});

const tokens = new Map();
const stats = {};
const paidUpcomingOrders = [];
let slotCursor = 0;

for (const p of plan) {
  // Đảm bảo user@banquethub.vn và khachvip@banquethub.vn đều có nhiều đơn sắp tới dễ kiểm tra
  const c = p.i < 6 ? customers[p.i % 2] : customers[p.i % customers.length];
  if (!tokens.has(c.email)) tokens.set(c.email, await login(c.email, CUSTOMER_PASSWORD));
  const token = tokens.get(c.email);
  const venue = VENUES[p.i % VENUES.length];
  const when = eventAt(p.day, SLOT_HOURS[slotCursor++ % SLOT_HOURS.length]);
  const menu = p.menuIdx < menus.length ? menus[p.menuIdx] : null;

  const body = {
    customerName: c.name,
    customerPhone: c.phone,
    customerEmail: c.email,
    contactName: p.i % 2 === 0 ? c.name : undefined,
    contactPhone: p.i % 2 === 0 ? c.phone : undefined,
    eventDateTime: when.event,
    setupDateTime: when.setup,
    tableCount: p.tables,
    guestsPerTable: p.guestsPerTable,
    guestCount: p.tables * p.guestsPerTable,
    note: pick(NOTES) || undefined,
    eventLocation: venue[0],
    eventLatitude: venue[1],
    eventLongitude: venue[2],
    idempotencyKey: `realistic-upcoming-${p.i}`,
  };

  if (menu) {
    body.menuId = menu.id;
    body.items = menu.dishIds.map(id => ({ dishId: id, quantityPerTable: 1 }));
  } else {
    const picked = [...allDishIds].sort(() => rnd() - 0.5).slice(0, 9);
    body.items = picked.map(id => ({ dishId: id, quantityPerTable: 1 }));
  }
  if (p.tables >= 25 && p.i % 4 === 0) body.voucherCode = 'BANQUET10';

  try {
    const order = await call('POST', '/orders', token, body);
    const id = order.id;
    let result = 'PENDING_PAYMENT';
    if (p.fate === 'CANCEL_UNPAID') {
      await call('POST', `/orders/${id}/cancel`, token, { reason: 'Gia đình điều chỉnh số lượng mâm và giờ đón dâu, tạo lại đơn mới' });
      result = 'CANCELLED';
    } else if (p.fate !== 'PENDING') {
      await call('POST', '/payments/sepay/create', token, { orderId: id });
      await call('POST', `/payments/orders/${id}/simulate-sandbox-pay`, token);
      result = 'PAID';
      if (p.fate === 'PAID_PREPARING') {
        await call('PATCH', `/admin/orders/${id}/status`, adminToken, { status: 'PREPARING' });
        result = 'PREPARING';
      }
      if (p.fate === 'PAID_CANCEL_REQUEST') {
        await call('POST', `/orders/${id}/cancellation-requests`, token, {
          reason: 'Gia đình xin dời ngày tổ chức tiệc báo hỷ sang tháng sau do lịch công tác đột xuất',
        });
        result = 'PAID_CANCEL_REQ';
      } else {
        paidUpcomingOrders.push(order);
      }
    }
    stats[result] = (stats[result] || 0) + 1;
    console.log(`#${p.i + 1} ${order.orderCode} (${p.tables} mâm ${p.guestsPerTable} khách, +${p.day} ngày) -> ${result}`);
  } catch (e) {
    stats.ERROR = (stats.ERROR || 0) + 1;
    console.log(`#${p.i + 1} LỖI: ${e.message}`);
  }
}

console.log('Tổng kết 28 đơn sắp tới:', stats);

// ---------- Tạo 7 phiếu yêu cầu & xuất kho theo đợt thực tế qua API ----------
const eligible = await call('GET', '/inventory/export-requests/eligible-orders', adminToken);
console.log(`Số đơn đủ điều kiện xuất kho theo đợt: ${eligible.length}`);

function pickOrderItems(eligOrder, maxItems = 4, ratio = 1.0) {
  return (eligOrder.items || [])
    .filter(it => Number(it.remainingQuantity) > 0)
    .slice(0, maxItems)
    .map(it => ({
      ingredientId: it.ingredientId,
      requestedQuantity: Math.max(0.5, Math.round(Number(it.remainingQuantity) * ratio * 100) / 100),
      note: 'Xuất theo định lượng mâm tiệc',
    }));
}

const RECIPIENTS = [
  ['Trần Quốc Khánh', 'Bếp trưởng cỗ Bắc'],
  ['Lê Thị Hồng Nhung', 'Bếp phó hải sản'],
  ['Phạm Đức Thắng', 'Tổ bếp nướng quay'],
  ['Hoàng Thị Mai Hương', 'Tổ nộm & khai vị'],
];

let expCreated = 0;
try {
  // 1. CONFIRMED_FULL (xuất 2 đợt cho đơn tiệc #0, nhân viên xác nhận nhận đủ)
  if (eligible[0]) {
    const o = eligible[0];
    const items = pickOrderItems(o, 3, 0.6);
    const req = await call('POST', '/inventory/export-requests', empToken, {
      orderId: o.orderId,
      recipientName: RECIPIENTS[0][0],
      recipientRole: RECIPIENTS[0][1],
      purpose: `Xuất nguyên liệu sơ chế tiệc cưới đơn ${o.orderCode}`,
      neededAt: o.setupDateTime || o.eventDateTime,
      items,
    });
    await call('POST', `/admin/inventory/export-requests/${req.id}/batches`, adminToken, {
      handedOverTo: RECIPIENTS[0][0],
      note: 'Đợt 1: Bàn giao trước nhóm thịt gia cầm và đồ khô để ướp',
      finalizeAfterBatch: false,
      items: items.map(it => ({ ingredientId: it.ingredientId, quantity: Math.round(it.requestedQuantity * 0.5 * 100) / 100 })),
    });
    await call('POST', `/admin/inventory/export-requests/${req.id}/batches`, adminToken, {
      handedOverTo: RECIPIENTS[0][0],
      note: 'Đợt 2: Giao nốt phần nguyên liệu tươi trước giờ lên cỗ',
      finalizeAfterBatch: true,
      items: items.map(it => ({
        ingredientId: it.ingredientId,
        quantity: Math.round((it.requestedQuantity - Math.round(it.requestedQuantity * 0.5 * 100) / 100) * 100) / 100,
      })),
    });
    await call('POST', `/inventory/export-requests/${req.id}/confirm-receipt`, chefToken, {
      confirmedStatus: 'CONFIRMED_FULL',
      confirmNote: 'Bếp đã kiểm đếm đủ 2 đợt, nguyên liệu tươi đạt chuẩn lên mâm',
    });
    expCreated++;
  }

  // 2. IN_PROGRESS (đã xuất đợt 1, còn đợt 2 chưa chốt)
  if (eligible[1]) {
    const o = eligible[1];
    const items = pickOrderItems(o, 4, 0.8);
    const req = await call('POST', '/inventory/export-requests', chefToken, {
      orderId: o.orderId,
      recipientName: RECIPIENTS[1][0],
      recipientRole: RECIPIENTS[1][1],
      purpose: `Xuất hải sản & rau gia vị phục vụ đơn ${o.orderCode}`,
      neededAt: o.setupDateTime || o.eventDateTime,
      items,
    });
    await call('POST', `/admin/inventory/export-requests/${req.id}/batches`, adminToken, {
      handedOverTo: RECIPIENTS[1][0],
      note: 'Đợt 1: Xuất 50% định lượng sơ chế ca sáng',
      finalizeAfterBatch: false,
      items: items.slice(0, 2).map(it => ({ ingredientId: it.ingredientId, quantity: Math.round(it.requestedQuantity * 0.5 * 100) / 100 })),
    });
    expCreated++;
  }

  // 3. ISSUED_FULL (đã xuất đủ 1 đợt, chờ bếp xác nhận)
  if (eligible[2]) {
    const o = eligible[2];
    const items = pickOrderItems(o, 3, 0.5);
    const req = await call('POST', '/inventory/export-requests', empToken, {
      orderId: o.orderId,
      recipientName: RECIPIENTS[2][0],
      recipientRole: RECIPIENTS[2][1],
      purpose: `Xuất nguyên liệu món nướng quay đơn ${o.orderCode}`,
      neededAt: o.setupDateTime || o.eventDateTime,
      items,
    });
    await call('POST', `/admin/inventory/export-requests/${req.id}/batches`, adminToken, {
      handedOverTo: RECIPIENTS[2][0],
      note: 'Xuất đủ 1 đợt tại cửa kho trung tâm',
      finalizeAfterBatch: true,
      items: items.map(it => ({ ingredientId: it.ingredientId, quantity: it.requestedQuantity })),
    });
    expCreated++;
  }

  // 4. ISSUED_SHORT (xuất thiếu có ghi nhận lý do)
  if (eligible[3]) {
    const o = eligible[3];
    const items = pickOrderItems(o, 2, 0.5);
    const req = await call('POST', '/inventory/export-requests', chefToken, {
      orderId: o.orderId,
      recipientName: RECIPIENTS[3][0],
      recipientRole: RECIPIENTS[3][1],
      purpose: `Xuất nguyên liệu làm nộm khai vị đơn ${o.orderCode}`,
      neededAt: o.setupDateTime || o.eventDateTime,
      items,
    });
    await call('POST', `/admin/inventory/export-requests/${req.id}/batches`, adminToken, {
      handedOverTo: RECIPIENTS[3][0],
      note: 'Xuất phần hàng đạt độ tươi loại 1 trong kho lạnh',
      finalizeAfterBatch: true,
      shortageReason: 'Giữ lại 20% chờ xe rau Mê Linh giao chuyến chiều bổ sung',
      items: items.map(it => ({ ingredientId: it.ingredientId, quantity: Math.max(0.2, Math.round(it.requestedQuantity * 0.8 * 100) / 100) })),
    });
    expCreated++;
  }

  // 5. PENDING gắn đơn tiệc
  if (eligible[4]) {
    const o = eligible[4];
    const items = pickOrderItems(o, 4, 0.7);
    await call('POST', '/inventory/export-requests', empToken, {
      orderId: o.orderId,
      recipientName: RECIPIENTS[0][0],
      recipientRole: RECIPIENTS[0][1],
      purpose: `Đề nghị xuất nguyên liệu chuẩn bị đơn tiệc ${o.orderCode}`,
      neededAt: o.setupDateTime || o.eventDateTime,
      items,
    });
    expCreated++;
  }

  // 6. Xuất lẻ nội bộ không gắn đơn (PENDING - nấu thử mẫu món cưới mới cho khách nếm thử)
  const sampleTomorrow = eventAt(1, [9, 0]).event;
  await call('POST', '/inventory/export-requests', chefToken, {
    recipientName: 'Trần Quốc Khánh',
    recipientRole: 'Bếp trưởng cỗ Bắc',
    purpose: 'Xuất lẻ nấu 1 mâm thử món cưới cho gia đình cô dâu chú rể duyệt thực đơn',
    neededAt: sampleTomorrow,
    items: [
      { ingredientId: ingByCode.get('ING-GA-TA'), requestedQuantity: 1.2, note: 'Làm gà hấp lá chanh mẫu' },
      { ingredientId: ingByCode.get('ING-TOM-SU'), requestedQuantity: 0.6, note: 'Làm tôm chiên hoàng bào mẫu' },
      { ingredientId: ingByCode.get('ING-CA-LANG'), requestedQuantity: 1.0, note: 'Làm cá lăng nướng dân tộc mẫu' },
    ],
  });
  expCreated++;

  // 7. Xuất lẻ nội bộ đã từ chối (REJECTED)
  const rejReq = await call('POST', '/inventory/export-requests', empToken, {
    recipientName: 'Phạm Đức Thắng',
    recipientRole: 'Tổ bếp nướng quay',
    purpose: 'Xin xuất thêm nguyên liệu quay dự phòng chưa có mã đơn',
    neededAt: sampleTomorrow,
    items: [{ ingredientId: ingByCode.get('ING-BO-THAN'), requestedQuantity: 3.0 }],
  });
  await call('POST', `/admin/inventory/export-requests/${rejReq.id}/reject`, adminToken, {
    rejectReason: 'Yêu cầu xuất dự phòng trên 2kg thịt bò cần gắn mã đơn tiệc cụ thể hoặc phiếu duyệt bếp trưởng',
  });
  expCreated++;
} catch (e) {
  console.log('Cảnh báo khi tạo phiếu xuất kho mẫu:', e.message);
}

console.log(`Đã khởi tạo thành công ${expCreated} phiếu yêu cầu & xuất kho theo đợt.`);
