-- Phase 3 (V27): Báo hỏng nguyên liệu kèm ảnh minh chứng & Snapshot giá vốn (ISS-21)

ALTER TABLE stock_adjustments
    ADD COLUMN IF NOT EXISTS adjustment_category VARCHAR(30) NOT NULL DEFAULT 'MANUAL_CORRECTION',
    ADD COLUMN IF NOT EXISTS evidence_image_url VARCHAR(500) NULL,
    ADD COLUMN IF NOT EXISTS unit_cost_snapshot NUMERIC(18, 4) NULL,
    ADD COLUMN IF NOT EXISTS approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED',
    ADD COLUMN IF NOT EXISTS reviewed_by BIGINT NULL REFERENCES users(id),
    ADD COLUMN IF NOT EXISTS reviewed_by_name VARCHAR(120) NULL,
    ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMPTZ NULL,
    ADD COLUMN IF NOT EXISTS review_note VARCHAR(500) NULL;

ALTER TABLE stock_adjustments DROP CONSTRAINT IF EXISTS chk_sa_adjustment_category;
ALTER TABLE stock_adjustments ADD CONSTRAINT chk_sa_adjustment_category
    CHECK (adjustment_category IN ('MANUAL_CORRECTION', 'SPOILAGE', 'RECEIPT_CANCEL_LOSS'));

ALTER TABLE stock_adjustments DROP CONSTRAINT IF EXISTS chk_sa_approval_status;
ALTER TABLE stock_adjustments ADD CONSTRAINT chk_sa_approval_status
    CHECK (approval_status IN ('PENDING', 'APPROVED', 'REJECTED'));

ALTER TABLE stock_adjustments DROP CONSTRAINT IF EXISTS chk_sa_spoilage_evidence;
ALTER TABLE stock_adjustments ADD CONSTRAINT chk_sa_spoilage_evidence
    CHECK (
        adjustment_category <> 'SPOILAGE'
        OR (evidence_image_url IS NOT NULL AND LENGTH(TRIM(evidence_image_url)) > 0 AND quantity_change < 0)
    );

ALTER TABLE stock_adjustments DROP CONSTRAINT IF EXISTS chk_sa_rejected_review_note;
ALTER TABLE stock_adjustments ADD CONSTRAINT chk_sa_rejected_review_note
    CHECK (
        approval_status <> 'REJECTED'
        OR (review_note IS NOT NULL AND LENGTH(TRIM(review_note)) > 0)
    );

-- Phân loại lại các dòng hao hụt phát sinh từ hủy phiếu nhập đã thanh toán
UPDATE stock_adjustments
SET adjustment_category = 'RECEIPT_CANCEL_LOSS'
WHERE code LIKE 'ADJ-HPN-%'
  AND adjustment_category = 'MANUAL_CORRECTION';

-- Backfill unit_cost_snapshot cho dữ liệu cũ đã duyệt từ sổ biến động hoặc giá vốn hiện hành
UPDATE stock_adjustments sa
SET unit_cost_snapshot = COALESCE(
        (
            SELECT COALESCE(sm.avg_cost_before, sm.unit_cost)
            FROM stock_movements sm
            WHERE sm.reference_type = 'STOCK_ADJUSTMENT'
              AND sm.reference_id = sa.id
            ORDER BY sm.id DESC
            LIMIT 1
        ),
        (
            SELECT i.avg_unit_cost
            FROM ingredients i
            WHERE i.id = sa.ingredient_id
        )
)
WHERE sa.unit_cost_snapshot IS NULL
  AND sa.approval_status = 'APPROVED';

CREATE INDEX IF NOT EXISTS idx_stock_adjustments_approval_created
    ON stock_adjustments (approval_status, created_at DESC, id DESC);

CREATE INDEX IF NOT EXISTS idx_stock_adjustments_category_created
    ON stock_adjustments (adjustment_category, created_at DESC, id DESC);
