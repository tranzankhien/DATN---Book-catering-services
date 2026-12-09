-- Pha 5 (ISS-27, ISS-28): Giới hạn horizon đặt trước tối đa và lịch sử thay đổi giá món ăn

UPDATE catering_booking_settings
SET min_lead_time_hours = 24
WHERE min_lead_time_hours < 24;

ALTER TABLE catering_booking_settings
    DROP CONSTRAINT IF EXISTS chk_catering_min_lead_time;

ALTER TABLE catering_booking_settings
    ADD CONSTRAINT chk_catering_min_lead_time
        CHECK (min_lead_time_hours BETWEEN 24 AND 720);

ALTER TABLE catering_booking_settings
    ADD COLUMN max_advance_booking_days INTEGER NOT NULL DEFAULT 90;

ALTER TABLE catering_booking_settings
    DROP CONSTRAINT IF EXISTS chk_catering_max_advance_days;

ALTER TABLE catering_booking_settings
    ADD CONSTRAINT chk_catering_max_advance_days
        CHECK (max_advance_booking_days BETWEEN 7 AND 365);

CREATE TABLE dish_price_histories (
    id BIGSERIAL PRIMARY KEY,
    dish_id BIGINT NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
    old_price NUMERIC(15, 2) NOT NULL,
    new_price NUMERIC(15, 2) NOT NULL,
    estimated_cost_at_change NUMERIC(15, 2),
    reason VARCHAR(500),
    changed_by_id BIGINT,
    changed_by_name VARCHAR(150) NOT NULL DEFAULT 'ADMIN',
    changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS idx_dph_dish_time
    ON dish_price_histories (dish_id, changed_at DESC);
