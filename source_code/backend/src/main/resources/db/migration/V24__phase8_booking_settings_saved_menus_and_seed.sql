-- =====================================================================
-- V24__phase8_booking_settings_saved_menus_and_seed.sql
-- Phase 8 (CR-01):
--   1. Bảng cấu hình tiếp nhận đặt tiệc (ISS-01 & ISS-02)
--   2. Bảng thực đơn cá nhân khách hàng (ISS-03)
--   3. Dữ liệu mẫu mở rộng cho danh mục, nguyên liệu, món ăn, thực đơn, NCC, voucher
-- =====================================================================

-- 1. Bảng cấu hình vận hành nhận tiệc (Singleton Row id = 1)
CREATE TABLE IF NOT EXISTS catering_booking_settings (
    id BIGINT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    daily_limit_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    max_orders_per_day INT NOT NULL DEFAULT 15 CHECK (max_orders_per_day BETWEEN 1 AND 500),
    slot_limit_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    max_orders_per_slot INT NOT NULL DEFAULT 6 CHECK (max_orders_per_slot BETWEEN 1 AND 500),
    counted_statuses VARCHAR(200) NOT NULL DEFAULT 'PENDING_PAYMENT,PAID,PREPARING',
    service_hours_enabled BOOLEAN NOT NULL DEFAULT TRUE,
    service_start_time TIME NOT NULL DEFAULT '07:30:00',
    service_end_time TIME NOT NULL DEFAULT '21:30:00',
    service_slots_json TEXT NOT NULL,
    min_lead_time_hours INT NOT NULL DEFAULT 24 CHECK (min_lead_time_hours BETWEEN 1 AND 720),
    updated_by VARCHAR(120),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

INSERT INTO catering_booking_settings (
    id,
    daily_limit_enabled,
    max_orders_per_day,
    slot_limit_enabled,
    max_orders_per_slot,
    counted_statuses,
    service_hours_enabled,
    service_start_time,
    service_end_time,
    service_slots_json,
    min_lead_time_hours,
    updated_by
)
VALUES (
    1,
    TRUE,
    15,
    TRUE,
    6,
    'PENDING_PAYMENT,PAID,PREPARING',
    TRUE,
    '07:30:00',
    '21:30:00',
    '[{"code":"MORNING","name":"Ca Sáng","startTime":"07:30","endTime":"10:30","enabled":true},{"code":"LUNCH","name":"Ca Trưa","startTime":"10:30","endTime":"14:30","enabled":true},{"code":"AFTERNOON","name":"Ca Chiều","startTime":"14:30","endTime":"17:30","enabled":true},{"code":"DINNER","name":"Ca Tối","startTime":"17:30","endTime":"21:30","enabled":true}]',
    24,
    'System Default'
)
ON CONFLICT (id) DO NOTHING;

-- 2. Bảng thực đơn cá nhân của khách hàng (ISS-03)
CREATE TABLE IF NOT EXISTS customer_saved_menus (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    name VARCHAR(150) NOT NULL,
    note VARCHAR(500),
    default_table_count INT NOT NULL DEFAULT 5 CHECK (default_table_count BETWEEN 1 AND 500),
    default_guest_count INT NOT NULL DEFAULT 50 CHECK (default_guest_count BETWEEN 1 AND 7500),
    source VARCHAR(30) NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'AI_RECOMMENDATION')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_customer_saved_menus_user ON customer_saved_menus(user_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS customer_saved_menu_items (
    id BIGSERIAL PRIMARY KEY,
    saved_menu_id BIGINT NOT NULL REFERENCES customer_saved_menus(id) ON DELETE CASCADE,
    dish_id BIGINT NOT NULL REFERENCES dishes(id) ON DELETE RESTRICT,
    quantity_per_table INT NOT NULL DEFAULT 1 CHECK (quantity_per_table BETWEEN 1 AND 100),
    display_order INT NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_saved_menu_dish UNIQUE (saved_menu_id, dish_id)
);

CREATE INDEX IF NOT EXISTS idx_customer_saved_menu_items_menu ON customer_saved_menu_items(saved_menu_id);
CREATE INDEX IF NOT EXISTS idx_customer_saved_menu_items_dish ON customer_saved_menu_items(dish_id);

-- 3. Nâng cấp tồn kho & bổ sung nguyên liệu, món ăn, thực đơn, NCC, voucher mẫu
UPDATE ingredients
SET current_stock = GREATEST(current_stock, 150.000)
WHERE code LIKE 'ING-%';

INSERT INTO ingredients (code, name, unit, min_stock_threshold, current_stock, avg_unit_cost, active)
VALUES
    ('ING-CUA-BIEN', 'Cua biển Cà Mau gạch son loại 1', 'kg', 10.000, 120.000, 480000.00, TRUE),
    ('ING-VIT-QUAY', 'Vịt cỏ làm sạch nguyên con', 'kg', 12.000, 140.000, 135000.00, TRUE),
    ('ING-BO-CAU', 'Chim bồ câu ra ràng tươi', 'con', 15.000, 12.000, 95000.00, TRUE),
    ('ING-KEM-TUOI', 'Kem tươi Whipping & Trứng gà ta', 'kg', 6.000, 80.000, 140000.00, TRUE)
ON CONFLICT (code) DO NOTHING;

INSERT INTO dishes (code, name, description, image_url, price, status, category_id)
VALUES
    (
        'DISH-011',
        'Chả Giò Hải Sản Hoàng Kim',
        'Chả giò cuốn tôm sú, mực tươi và sốt mayonnaise chiên giòn vàng rụm, dùng kèm rau sống và nước chấm chua ngọt.',
        'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=900&q=80',
        290000.00,
        'ACTIVE',
        (SELECT id FROM dish_categories WHERE code = 'KHAI_VI')
    ),
    (
        'DISH-012',
        'Cua Biển Rang Muối Hồng Kông',
        'Cua biển Cà Mau chắc thịt rang muối ớt tỏi phi theo phong cách Hồng Kông thơm lừng đậm vị.',
        'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=900&q=80',
        680000.00,
        'ACTIVE',
        (SELECT id FROM dish_categories WHERE code = 'HAI_SAN')
    ),
    (
        'DISH-013',
        'Vịt Quay Bắc Kinh Da Giòn Kèm Bánh Bao',
        'Vịt quay da giòn màu cánh gián thơm ngũ vị, phục vụ kèm bánh bao chiên vàng và nước sốt hoisin đặc trưng.',
        'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=900&q=80',
        460000.00,
        'ACTIVE',
        (SELECT id FROM dish_categories WHERE code = 'THIT_GIA_CAM')
    ),
    (
        'DISH-014',
        'Bồ Câu Tiềm Hạt Sen Táo Đỏ',
        'Chim bồ câu non hầm cách thủy cùng hạt sen Huế, nấm đông cô và thảo mộc bổ dưỡng, thơm thanh tao.',
        'https://images.unsplash.com/photo-1547592166-23ac45744acd?auto=format&fit=crop&w=900&q=80',
        410000.00,
        'ACTIVE',
        (SELECT id FROM dish_categories WHERE code = 'THIT_GIA_CAM')
    ),
    (
        'DISH-015',
        'Lẩu Nấm Thiên Nhiên Bò Mỹ Thượng Hạng',
        'Nước dùng xương hầm thanh ngọt kết hợp thăn bò Mỹ thái lát, nấm đông cô, nấm kim châm và mì trứng.',
        'https://images.unsplash.com/photo-1569718212165-3a8278d5f624?auto=format&fit=crop&w=900&q=80',
        560000.00,
        'ACTIVE',
        (SELECT id FROM dish_categories WHERE code = 'LAU_CANH')
    ),
    (
        'DISH-016',
        'Bánh Flan Hoàng Kim & Trái Cây Tươi',
        'Bánh flan kem tươi béo mịn caramel dịu nhẹ bày trí cùng đĩa trái cây nhiệt đới tươi mát cuối tiệc.',
        'https://images.unsplash.com/photo-1490474418585-ba9bad8fd0ea?auto=format&fit=crop&w=900&q=80',
        210000.00,
        'ACTIVE',
        (SELECT id FROM dish_categories WHERE code = 'TRANG_MIENG')
    )
ON CONFLICT (code) DO NOTHING;

-- Công thức định lượng cho 6 món mới
INSERT INTO recipe_items (dish_id, ingredient_id, quantity, note)
VALUES
    ((SELECT id FROM dishes WHERE code = 'DISH-011'), (SELECT id FROM ingredients WHERE code = 'ING-TOM-SU'), 0.250, 'Tôm sú băm nhân chả giò'),
    ((SELECT id FROM dishes WHERE code = 'DISH-011'), (SELECT id FROM ingredients WHERE code = 'ING-MUC-ONG'), 0.200, 'Mực ống giòn nhân'),
    ((SELECT id FROM dishes WHERE code = 'DISH-012'), (SELECT id FROM ingredients WHERE code = 'ING-CUA-BIEN'), 1.100, 'Cua biển tươi nguyên con'),
    ((SELECT id FROM dishes WHERE code = 'DISH-012'), (SELECT id FROM ingredients WHERE code = 'ING-RAU-CU-LAU'), 0.200, 'Gia vị tỏi ớt hành lá'),
    ((SELECT id FROM dishes WHERE code = 'DISH-013'), (SELECT id FROM ingredients WHERE code = 'ING-VIT-QUAY'), 1.600, 'Vịt quay nguyên con'),
    ((SELECT id FROM dishes WHERE code = 'DISH-014'), (SELECT id FROM ingredients WHERE code = 'ING-BO-CAU'), 2.000, '2 con bồ câu non/bàn'),
    ((SELECT id FROM dishes WHERE code = 'DISH-014'), (SELECT id FROM ingredients WHERE code = 'ING-HAT-SEN'), 0.250, 'Hạt sen tươi Huế'),
    ((SELECT id FROM dishes WHERE code = 'DISH-014'), (SELECT id FROM ingredients WHERE code = 'ING-NAM-DONG-CO'), 0.150, 'Nấm đông cô tiềm'),
    ((SELECT id FROM dishes WHERE code = 'DISH-015'), (SELECT id FROM ingredients WHERE code = 'ING-BO-MY'), 0.800, 'Thăn bò Mỹ nhúng lẩu'),
    ((SELECT id FROM dishes WHERE code = 'DISH-015'), (SELECT id FROM ingredients WHERE code = 'ING-NAM-DONG-CO'), 0.450, 'Nấm lẩu tổng hợp'),
    ((SELECT id FROM dishes WHERE code = 'DISH-015'), (SELECT id FROM ingredients WHERE code = 'ING-BUN-TUOI'), 0.700, 'Mì trứng & bún tươi'),
    ((SELECT id FROM dishes WHERE code = 'DISH-016'), (SELECT id FROM ingredients WHERE code = 'ING-KEM-TUOI'), 0.400, 'Kem tươi làm bánh flan'),
    ((SELECT id FROM dishes WHERE code = 'DISH-016'), (SELECT id FROM ingredients WHERE code = 'ING-TRAI-CAY'), 0.700, 'Trái cây tươi trang trí')
ON CONFLICT (dish_id, ingredient_id) DO NOTHING;

-- Thêm 2 thực đơn mẫu cao cấp
INSERT INTO menus (code, name, description, image_url, status)
VALUES
    (
        'MN-004',
        'Thực Đơn Đại Tiệc Hải Sản Thượng Hạng',
        'Thực đơn 6 món chuyên hải sản tươi sống với Cua biển rang muối Hồng Kông, Tôm sú hấp dừa và Lẩu hải sản chua cay.',
        'https://images.unsplash.com/photo-1565680018434-b513d5e5fd47?auto=format&fit=crop&w=900&q=80',
        'ACTIVE'
    ),
    (
        'MN-005',
        'Thực Đơn Tiệc Cưới Kim Cương',
        'Thực đơn 7 món yến tiệc cao cấp kết hợp Vịt quay Bắc Kinh, Bồ câu tiềm hạt sen, Bò hầm tiêu xanh và Lẩu nấm bò Mỹ.',
        'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=900&q=80',
        'ACTIVE'
    )
ON CONFLICT (code) DO NOTHING;

INSERT INTO menu_items (menu_id, dish_id, quantity_per_table, display_order)
SELECT m.id, d.id, 1, v.ord
FROM (VALUES
    ('MN-004', 'DISH-011', 1),
    ('MN-004', 'DISH-002', 2),
    ('MN-004', 'DISH-003', 3),
    ('MN-004', 'DISH-012', 4),
    ('MN-004', 'DISH-009', 5),
    ('MN-004', 'DISH-016', 6),
    ('MN-005', 'DISH-001', 1),
    ('MN-005', 'DISH-011', 2),
    ('MN-005', 'DISH-013', 3),
    ('MN-005', 'DISH-014', 4),
    ('MN-005', 'DISH-006', 5),
    ('MN-005', 'DISH-015', 6),
    ('MN-005', 'DISH-016', 7)
) AS v(mcode, dcode, ord)
JOIN menus m ON m.code = v.mcode
JOIN dishes d ON d.code = v.dcode
ON CONFLICT (menu_id, dish_id) DO NOTHING;

SELECT setval('menu_code_seq', GREATEST((SELECT COALESCE(MAX(id), 5) FROM menus), 5));

-- Thêm 2 nhà cung cấp mẫu
INSERT INTO suppliers (code, name, phone, email, address, note, active)
VALUES
    ('NCC-0004', 'Hải Sản Cà Mau Phương Nam', '0908334455', 'baogia@haisancamau.vn',
     '72 Nguyễn Văn Linh, Quận 7, TP. Hồ Chí Minh', 'Chuyên cua biển gạch son, tôm sú loại 1 giao trong ngày.', TRUE),
    ('NCC-0005', 'Tổng Kho Gia Vị & Nguyên Liệu Á Âu', '0283888999', 'sales@giaviaau.vn',
     '190 Cộng Hòa, Quận Tân Bình, TP. Hồ Chí Minh', 'Cung cấp kem tươi, gia vị lẩu, nguyên liệu tráng miệng.', TRUE)
ON CONFLICT (code) DO NOTHING;

SELECT setval('supplier_code_seq', GREATEST((SELECT COALESCE(MAX(id), 5) FROM suppliers), 5));

-- Thêm 2 voucher khuyến mãi
INSERT INTO vouchers (code, name, description, discount_type, discount_value, max_discount_amount, min_order_amount, start_date, end_date, usage_limit, used_count, limit_per_user, is_active)
VALUES
    ('CUOITUAN800K', 'Ưu đãi Đặt Tiệc Cuối Tuần 800K', 'Giảm ngay 800.000 ₫ cho đơn đặt tiệc có tổng giá trị từ 10.000.000 ₫', 'FIXED', 800000, NULL, 10000000, CURRENT_TIMESTAMP - INTERVAL '5 days', CURRENT_TIMESTAMP + INTERVAL '365 days', 150, 0, 2, TRUE),
    ('DAITIEC12', 'Chiết khấu Đại Tiệc 12%', 'Giảm 12% giá trị thực đơn (tối đa 2.500.000 ₫) cho đơn từ 18.000.000 ₫', 'PERCENTAGE', 12, 2500000, 18000000, CURRENT_TIMESTAMP - INTERVAL '5 days', CURRENT_TIMESTAMP + INTERVAL '365 days', 80, 0, 1, TRUE)
ON CONFLICT (code) DO NOTHING;

-- Đảm bảo EMP-001 có hire_date đủ sâu để hỗ trợ chấm công các kỳ lịch sử
UPDATE employees SET hire_date = '2020-01-15' WHERE employee_code = 'EMP-001' AND hire_date > '2020-01-15';
