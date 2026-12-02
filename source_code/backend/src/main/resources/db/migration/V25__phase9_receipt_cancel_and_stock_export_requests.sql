-- =====================================================================
-- Phase 9: Hủy phiếu nhập có ảnh minh chứng & Yêu cầu xuất kho nhiều đợt
-- =====================================================================

-- 1. Mở rộng stock_receipts hỗ trợ trạng thái CANCELLED & thông tin hủy kèm ảnh
ALTER TABLE stock_receipts DROP CONSTRAINT IF EXISTS stock_receipts_status_check;
ALTER TABLE stock_receipts ADD CONSTRAINT stock_receipts_status_check
    CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED'));

ALTER TABLE stock_receipts DROP CONSTRAINT IF EXISTS chk_receipt_confirmed_fields;
ALTER TABLE stock_receipts ADD CONSTRAINT chk_receipt_confirmed_fields CHECK (
    (status = 'DRAFT' AND confirmed_at IS NULL)
    OR (status IN ('CONFIRMED', 'CANCELLED') AND confirmed_at IS NOT NULL)
);

ALTER TABLE stock_receipts
    ADD COLUMN IF NOT EXISTS cancel_reason_category VARCHAR(40),
    ADD COLUMN IF NOT EXISTS cancel_reason_detail VARCHAR(1000),
    ADD COLUMN IF NOT EXISTS cancel_evidence_image_url VARCHAR(500),
    ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancelled_by BIGINT REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS cancelled_by_name VARCHAR(120);

-- 2. Mở rộng reference_type trong sổ biến động kho (stock_movements)
ALTER TABLE stock_movements DROP CONSTRAINT IF EXISTS stock_movements_reference_type_check;
ALTER TABLE stock_movements ADD CONSTRAINT stock_movements_reference_type_check CHECK (
    reference_type IN (
        'OPENING_BALANCE',
        'STOCK_RECEIPT',
        'STOCK_RECEIPT_CANCEL',
        'STOCK_ADJUSTMENT',
        'STOCK_EXPORT_REQUEST',
        'ORDER'
    )
);

-- 3. Bảng yêu cầu xuất kho có kiểm soát (xuất cho ai, khi nào, nhiều đợt, xác nhận đủ/thiếu)
CREATE SEQUENCE IF NOT EXISTS stock_export_request_code_seq START WITH 1 INCREMENT BY 1;

CREATE TABLE IF NOT EXISTS stock_export_requests (
    id BIGSERIAL PRIMARY KEY,
    code VARCHAR(30) NOT NULL UNIQUE,
    order_id BIGINT REFERENCES orders(id),
    order_code_snapshot VARCHAR(40),
    recipient_user_id BIGINT REFERENCES users(id),
    recipient_name VARCHAR(150) NOT NULL,
    recipient_role VARCHAR(100),
    purpose VARCHAR(500) NOT NULL,
    needed_at TIMESTAMPTZ NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING'
        CHECK (status IN ('PENDING', 'IN_PROGRESS', 'ISSUED_FULL', 'ISSUED_SHORT', 'CONFIRMED_FULL', 'CONFIRMED_SHORT', 'REJECTED')),
    export_batch_count INTEGER NOT NULL DEFAULT 0 CHECK (export_batch_count >= 0),
    admin_fulfillment_note VARCHAR(1000),
    shortage_reason VARCHAR(1000),
    requested_by BIGINT REFERENCES users(id),
    requested_by_name VARCHAR(150) NOT NULL,
    completed_by BIGINT REFERENCES users(id),
    completed_by_name VARCHAR(150),
    completed_at TIMESTAMPTZ,
    employee_confirmed_status VARCHAR(30)
        CHECK (employee_confirmed_status IS NULL OR employee_confirmed_status IN ('CONFIRMED_FULL', 'CONFIRMED_SHORT')),
    employee_confirm_note VARCHAR(1000),
    employee_confirmed_by BIGINT REFERENCES users(id),
    employee_confirmed_by_name VARCHAR(150),
    employee_confirmed_at TIMESTAMPTZ,
    rejected_reason VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_stock_export_requests_status ON stock_export_requests (status);
CREATE INDEX IF NOT EXISTS idx_stock_export_requests_needed_at ON stock_export_requests (needed_at DESC);
CREATE INDEX IF NOT EXISTS idx_stock_export_requests_order_id ON stock_export_requests (order_id);

CREATE TABLE IF NOT EXISTS stock_export_request_items (
    id BIGSERIAL PRIMARY KEY,
    request_id BIGINT NOT NULL REFERENCES stock_export_requests(id) ON DELETE CASCADE,
    ingredient_id BIGINT NOT NULL REFERENCES ingredients(id),
    unit VARCHAR(30) NOT NULL,
    requested_quantity NUMERIC(12, 3) NOT NULL CHECK (requested_quantity > 0),
    issued_quantity NUMERIC(12, 3) NOT NULL DEFAULT 0 CHECK (issued_quantity >= 0),
    note VARCHAR(300),
    CONSTRAINT uq_export_req_ingredient UNIQUE (request_id, ingredient_id)
);

CREATE TABLE IF NOT EXISTS stock_export_batches (
    id BIGSERIAL PRIMARY KEY,
    request_id BIGINT NOT NULL REFERENCES stock_export_requests(id) ON DELETE CASCADE,
    batch_no INTEGER NOT NULL CHECK (batch_no > 0),
    handed_over_to VARCHAR(150) NOT NULL,
    note VARCHAR(500),
    issued_by BIGINT REFERENCES users(id),
    issued_by_name VARCHAR(150) NOT NULL,
    issued_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_export_batch_no UNIQUE (request_id, batch_no)
);

CREATE TABLE IF NOT EXISTS stock_export_batch_items (
    id BIGSERIAL PRIMARY KEY,
    batch_id BIGINT NOT NULL REFERENCES stock_export_batches(id) ON DELETE CASCADE,
    ingredient_id BIGINT NOT NULL REFERENCES ingredients(id),
    unit VARCHAR(30) NOT NULL,
    quantity NUMERIC(12, 3) NOT NULL CHECK (quantity > 0),
    unit_cost_snapshot NUMERIC(18, 4) NOT NULL DEFAULT 0
);
