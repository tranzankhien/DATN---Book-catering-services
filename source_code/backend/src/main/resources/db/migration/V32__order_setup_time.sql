-- Setup arrival time for catering orders (default 2 hours before event_date_time, minimum 30 minutes prior)

ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS setup_date_time TIMESTAMPTZ NULL;

UPDATE orders
SET setup_date_time = event_date_time - INTERVAL '2 hours'
WHERE setup_date_time IS NULL;

ALTER TABLE orders
    DROP CONSTRAINT IF EXISTS chk_orders_setup_before_event;

ALTER TABLE orders
    ADD CONSTRAINT chk_orders_setup_before_event
        CHECK (setup_date_time IS NULL OR setup_date_time <= event_date_time - INTERVAL '30 minutes');

CREATE INDEX IF NOT EXISTS idx_orders_setup_date_time ON orders(setup_date_time);
