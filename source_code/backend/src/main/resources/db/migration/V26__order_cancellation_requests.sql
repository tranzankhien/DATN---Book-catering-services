-- Phase 2 (V26): Hủy đơn trước thanh toán & Yêu cầu hủy / Hoàn tiền đơn đã thanh toán (ISS-17, ISS-18, ISS-19)

-- 1. Bổ sung thông tin hủy lên bảng orders
ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS cancelled_by BIGINT REFERENCES users(id);

-- 2. Bảng order_cancellation_requests
CREATE TABLE IF NOT EXISTS order_cancellation_requests (
    id BIGSERIAL PRIMARY KEY,
    order_id BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    requested_by BIGINT NOT NULL REFERENCES users(id),
    handled_by BIGINT REFERENCES users(id),
    source VARCHAR(20) NOT NULL DEFAULT 'CUSTOMER'
        CHECK (source IN ('CUSTOMER', 'ADMIN')),
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING_REVIEW'
        CHECK (status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING', 'REFUNDED', 'REJECTED')),
    reason VARCHAR(500) NOT NULL CHECK (LENGTH(TRIM(reason)) > 0),
    decision_note VARCHAR(500),
    stock_resolution VARCHAR(30) NOT NULL DEFAULT 'NONE'
        CHECK (stock_resolution IN ('NONE', 'RESTOCK_INGREDIENTS', 'ABSORB_COST')),
    refund_amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (refund_amount >= 0),
    refund_method VARCHAR(30)
        CHECK (refund_method IS NULL OR refund_method IN ('BANK_TRANSFER', 'CASH', 'SEPAY_MANUAL')),
    refund_request_id VARCHAR(64) UNIQUE,
    refund_reference VARCHAR(100),
    refund_requested_at TIMESTAMPTZ,
    refunded_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_open_cancellation_request_per_order
    ON order_cancellation_requests (order_id)
    WHERE status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING');

CREATE INDEX IF NOT EXISTS idx_ocr_status_created
    ON order_cancellation_requests (status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_ocr_refunded_at
    ON order_cancellation_requests (refunded_at)
    WHERE status = 'REFUNDED';

-- 3. Mở rộng stock_movements.reference_type thêm ORDER_CANCELLATION
ALTER TABLE stock_movements DROP CONSTRAINT IF EXISTS stock_movements_reference_type_check;
ALTER TABLE stock_movements ADD CONSTRAINT stock_movements_reference_type_check CHECK (
    reference_type IN (
        'OPENING_BALANCE',
        'STOCK_RECEIPT',
        'STOCK_RECEIPT_CANCEL',
        'STOCK_ADJUSTMENT',
        'STOCK_EXPORT_REQUEST',
        'ORDER',
        'ORDER_CANCELLATION'
    )
);

-- 4. Cột restocked trên order_ingredient_consumptions (giữ vết kiểm toán khi hoàn kho)
ALTER TABLE order_ingredient_consumptions
    ADD COLUMN IF NOT EXISTS restocked BOOLEAN NOT NULL DEFAULT FALSE;

-- 5. Mở rộng stock_export_requests.status thêm CANCELLED
ALTER TABLE stock_export_requests DROP CONSTRAINT IF EXISTS stock_export_requests_status_check;
ALTER TABLE stock_export_requests ADD CONSTRAINT stock_export_requests_status_check CHECK (
    status IN ('PENDING', 'IN_PROGRESS', 'ISSUED_FULL', 'ISSUED_SHORT', 'CONFIRMED_FULL', 'CONFIRMED_SHORT', 'REJECTED', 'CANCELLED')
);

-- 6. Mở rộng email_outbox cho hủy đơn, từ chối hủy và xác nhận hoàn tiền
ALTER TABLE email_outbox
    ADD COLUMN IF NOT EXISTS cancellation_request_id BIGINT NULL REFERENCES order_cancellation_requests(id) ON DELETE SET NULL;

ALTER TABLE email_outbox DROP CONSTRAINT IF EXISTS email_outbox_event_type_check;
ALTER TABLE email_outbox ADD CONSTRAINT email_outbox_event_type_check CHECK (
    event_type IN (
        'PAYMENT_CONFIRMED',
        'ORDER_PREPARING',
        'ORDER_COMPLETED',
        'ORDER_CANCELLED',
        'CANCELLATION_REJECTED',
        'REFUND_CONFIRMED'
    )
);

ALTER TABLE email_outbox DROP CONSTRAINT IF EXISTS email_outbox_order_id_event_type_key;
CREATE UNIQUE INDEX IF NOT EXISTS uq_email_outbox_order_event
    ON email_outbox (order_id, event_type)
    WHERE cancellation_request_id IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_email_outbox_cancel_req_event
    ON email_outbox (cancellation_request_id, event_type)
    WHERE cancellation_request_id IS NOT NULL;
