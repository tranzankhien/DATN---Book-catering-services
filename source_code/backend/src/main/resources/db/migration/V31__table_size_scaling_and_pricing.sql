-- Phase 7 (ISS-29): Table 6 vs Table 10 scaling percentages, dual dish pricing, and order table-size snapshots

ALTER TABLE catering_booking_settings
    ADD COLUMN IF NOT EXISTS table10_portion_increase_percent NUMERIC(5,2) NOT NULL DEFAULT 60.00 CHECK (table10_portion_increase_percent BETWEEN 0 AND 200),
    ADD COLUMN IF NOT EXISTS table10_price_increase_percent NUMERIC(5,2) NOT NULL DEFAULT 60.00 CHECK (table10_price_increase_percent BETWEEN 0 AND 200);

ALTER TABLE dishes
    ADD COLUMN IF NOT EXISTS price_table_10 NUMERIC(15,2) NULL CHECK (price_table_10 IS NULL OR price_table_10 >= 1000);

ALTER TABLE dish_price_histories
    ADD COLUMN IF NOT EXISTS price_table_10_old NUMERIC(15,2) NULL,
    ADD COLUMN IF NOT EXISTS price_table_10_new NUMERIC(15,2) NULL;

ALTER TABLE orders
    ADD COLUMN IF NOT EXISTS guests_per_table INT NOT NULL DEFAULT 6 CHECK (guests_per_table IN (6, 10)),
    ADD COLUMN IF NOT EXISTS portion_scale_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00,
    ADD COLUMN IF NOT EXISTS price_scale_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00;

UPDATE orders
SET guests_per_table = 10,
    portion_scale_percent = 0.00,
    price_scale_percent = 0.00;

ALTER TABLE customer_saved_menus
    ADD COLUMN IF NOT EXISTS default_guests_per_table INT NOT NULL DEFAULT 6 CHECK (default_guests_per_table IN (6, 10));
