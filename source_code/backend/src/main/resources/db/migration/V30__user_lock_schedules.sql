-- Phase 6 (ISS-12): Account lock metadata on users & scheduled user lock/unlock table

ALTER TABLE users
    ADD COLUMN IF NOT EXISTS lock_reason VARCHAR(500),
    ADD COLUMN IF NOT EXISTS locked_at TIMESTAMPTZ,
    ADD COLUMN IF NOT EXISTS locked_by BIGINT REFERENCES users(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS user_lock_schedules (
    id BIGSERIAL PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    action_type VARCHAR(40) NOT NULL CHECK (action_type IN ('LOCK_AND_OPTIONAL_UNLOCK', 'UNLOCK_ONLY')),
    scheduled_lock_at TIMESTAMPTZ NULL,
    scheduled_unlock_at TIMESTAMPTZ NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'LOCKED_WAITING_UNLOCK', 'EXECUTED', 'CANCELLED')),
    reason VARCHAR(500),
    created_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    created_by_name VARCHAR(120),
    executed_lock_at TIMESTAMPTZ NULL,
    executed_unlock_at TIMESTAMPTZ NULL,
    cancelled_at TIMESTAMPTZ NULL,
    cancelled_by_id BIGINT REFERENCES users(id) ON DELETE SET NULL,
    cancel_reason VARCHAR(500),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT chk_user_lock_schedule_times CHECK (
        (action_type = 'UNLOCK_ONLY' AND scheduled_lock_at IS NULL AND scheduled_unlock_at IS NOT NULL)
        OR
        (action_type = 'LOCK_AND_OPTIONAL_UNLOCK' AND scheduled_lock_at IS NOT NULL AND (scheduled_unlock_at IS NULL OR scheduled_unlock_at > scheduled_lock_at))
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_user_lock_schedule_open
    ON user_lock_schedules (user_id)
    WHERE status IN ('PENDING', 'LOCKED_WAITING_UNLOCK');

CREATE INDEX IF NOT EXISTS idx_user_lock_schedules_due
    ON user_lock_schedules (status, scheduled_lock_at, scheduled_unlock_at);
