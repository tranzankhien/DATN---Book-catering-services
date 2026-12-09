-- Pha 4 (ISS-22): Hạn mức cung ứng tuần, giữ chỗ ảo theo tuần, lịch nhập dự kiến

ALTER TABLE ingredients
    ADD COLUMN weekly_supply_capacity NUMERIC(12, 3) NULL;

ALTER TABLE ingredients
    DROP CONSTRAINT IF EXISTS chk_ingredients_weekly_supply_capacity;

ALTER TABLE ingredients
    ADD CONSTRAINT chk_ingredients_weekly_supply_capacity
        CHECK (weekly_supply_capacity IS NULL OR weekly_supply_capacity > 0);

ALTER TABLE stock_reservations
    ADD COLUMN event_week_start DATE;

ALTER TABLE stock_reservations
    ADD COLUMN event_week_end DATE;

UPDATE stock_reservations sr
SET event_week_start = DATE_TRUNC('week', o.event_date_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE,
    event_week_end = (DATE_TRUNC('week', o.event_date_time AT TIME ZONE 'Asia/Ho_Chi_Minh')::DATE + 6)
FROM orders o
WHERE sr.order_id = o.id
  AND (sr.event_week_start IS NULL OR sr.event_week_end IS NULL);

ALTER TABLE stock_reservations
    ALTER COLUMN event_week_start SET NOT NULL;

ALTER TABLE stock_reservations
    ALTER COLUMN event_week_end SET NOT NULL;

ALTER TABLE stock_reservations
    DROP CONSTRAINT IF EXISTS stock_reservations_status_check;

ALTER TABLE stock_reservations
    ADD CONSTRAINT stock_reservations_status_check
        CHECK (status IN ('ACTIVE', 'RELEASED', 'CONSUMED', 'WEEKLY_COMMITTED', 'FULFILLED', 'EXPIRED'));

CREATE INDEX IF NOT EXISTS idx_sr_week_status
    ON stock_reservations (event_week_start, status);

ALTER TABLE stock_receipts
    ADD COLUMN planned_receipt_date DATE NULL;

CREATE INDEX IF NOT EXISTS idx_stock_receipts_planned_date
    ON stock_receipts (planned_receipt_date, status);

ALTER TABLE order_ingredient_consumptions
    ADD COLUMN IF NOT EXISTS restocked BOOLEAN NOT NULL DEFAULT FALSE;
