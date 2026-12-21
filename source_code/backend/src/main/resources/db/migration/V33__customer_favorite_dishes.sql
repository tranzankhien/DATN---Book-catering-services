-- =====================================================================
-- V33__customer_favorite_dishes.sql
-- Danh sách món ăn yêu thích gắn với tài khoản khách hàng (ROLE_USER)
-- =====================================================================

CREATE TABLE IF NOT EXISTS customer_favorite_dishes (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    dish_id BIGINT NOT NULL REFERENCES dishes(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT uq_customer_favorite_dishes_user_dish UNIQUE (user_id, dish_id)
);

CREATE INDEX IF NOT EXISTS idx_customer_favorite_dishes_user_created
    ON customer_favorite_dishes (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_customer_favorite_dishes_dish_id
    ON customer_favorite_dishes (dish_id);
