package com.banquethub.modules.inventory.dto;

import com.banquethub.modules.inventory.entity.StockAdjustment;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;

public class StockAdjustmentResponse {

    private Long id;
    private String code;
    private Long ingredientId;
    private String ingredientCode;
    private String ingredientName;
    private String unit;
    private BigDecimal quantityChange;
    private String reason;
    private String adjustmentCategory;
    private String evidenceImageUrl;
    private BigDecimal unitCostSnapshot;
    private BigDecimal estimatedLossAmount;
    private BigDecimal currentIngredientStock;
    private String approvalStatus;
    private Long createdById;
    private String createdByName;
    private Long reviewedById;
    private String reviewedByName;
    private OffsetDateTime reviewedAt;
    private String reviewNote;
    private OffsetDateTime createdAt;

    public StockAdjustmentResponse() {
    }

    public static StockAdjustmentResponse fromEntity(StockAdjustment adj) {
        StockAdjustmentResponse dto = new StockAdjustmentResponse();
        dto.setId(adj.getId());
        dto.setCode(adj.getCode());
        dto.setQuantityChange(adj.getQuantityChange());
        dto.setReason(adj.getReason());
        dto.setAdjustmentCategory(adj.getAdjustmentCategory() != null ? adj.getAdjustmentCategory().name() : null);
        dto.setEvidenceImageUrl(adj.getEvidenceImageUrl());
        dto.setUnitCostSnapshot(adj.getUnitCostSnapshot());
        dto.setApprovalStatus(adj.getApprovalStatus() != null ? adj.getApprovalStatus().name() : null);
        dto.setCreatedById(adj.getCreatedBy() != null ? adj.getCreatedBy().getId() : null);
        dto.setCreatedByName(adj.getCreatedByName());
        dto.setReviewedById(adj.getReviewedBy() != null ? adj.getReviewedBy().getId() : null);
        dto.setReviewedByName(adj.getReviewedByName());
        dto.setReviewedAt(adj.getReviewedAt());
        dto.setReviewNote(adj.getReviewNote());
        dto.setCreatedAt(adj.getCreatedAt());
        BigDecimal unitCostForEstimate = adj.getUnitCostSnapshot();
        if (adj.getIngredient() != null) {
            dto.setIngredientId(adj.getIngredient().getId());
            dto.setIngredientCode(adj.getIngredient().getCode());
            dto.setIngredientName(adj.getIngredient().getName());
            dto.setUnit(adj.getIngredient().getUnit());
            dto.setCurrentIngredientStock(adj.getIngredient().getCurrentStock());
            if (unitCostForEstimate == null) {
                unitCostForEstimate = adj.getIngredient().getAvgUnitCost();
            }
        }
        if (adj.getQuantityChange() != null && adj.getQuantityChange().compareTo(BigDecimal.ZERO) < 0 && unitCostForEstimate != null) {
            dto.setEstimatedLossAmount(
                    adj.getQuantityChange().abs().multiply(unitCostForEstimate).setScale(2, RoundingMode.HALF_UP)
            );
        } else {
            dto.setEstimatedLossAmount(BigDecimal.ZERO);
        }
        return dto;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public Long getIngredientId() {
        return ingredientId;
    }

    public void setIngredientId(Long ingredientId) {
        this.ingredientId = ingredientId;
    }

    public String getIngredientCode() {
        return ingredientCode;
    }

    public void setIngredientCode(String ingredientCode) {
        this.ingredientCode = ingredientCode;
    }

    public String getIngredientName() {
        return ingredientName;
    }

    public void setIngredientName(String ingredientName) {
        this.ingredientName = ingredientName;
    }

    public String getUnit() {
        return unit;
    }

    public void setUnit(String unit) {
        this.unit = unit;
    }

    public BigDecimal getQuantityChange() {
        return quantityChange;
    }

    public void setQuantityChange(BigDecimal quantityChange) {
        this.quantityChange = quantityChange;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public String getAdjustmentCategory() {
        return adjustmentCategory;
    }

    public void setAdjustmentCategory(String adjustmentCategory) {
        this.adjustmentCategory = adjustmentCategory;
    }

    public String getEvidenceImageUrl() {
        return evidenceImageUrl;
    }

    public void setEvidenceImageUrl(String evidenceImageUrl) {
        this.evidenceImageUrl = evidenceImageUrl;
    }

    public BigDecimal getUnitCostSnapshot() {
        return unitCostSnapshot;
    }

    public void setUnitCostSnapshot(BigDecimal unitCostSnapshot) {
        this.unitCostSnapshot = unitCostSnapshot;
    }

    public BigDecimal getEstimatedLossAmount() {
        return estimatedLossAmount;
    }

    public void setEstimatedLossAmount(BigDecimal estimatedLossAmount) {
        this.estimatedLossAmount = estimatedLossAmount;
    }

    public BigDecimal getCurrentIngredientStock() {
        return currentIngredientStock;
    }

    public void setCurrentIngredientStock(BigDecimal currentIngredientStock) {
        this.currentIngredientStock = currentIngredientStock;
    }

    public String getApprovalStatus() {
        return approvalStatus;
    }

    public void setApprovalStatus(String approvalStatus) {
        this.approvalStatus = approvalStatus;
    }

    public Long getCreatedById() {
        return createdById;
    }

    public void setCreatedById(Long createdById) {
        this.createdById = createdById;
    }

    public String getCreatedByName() {
        return createdByName;
    }

    public void setCreatedByName(String createdByName) {
        this.createdByName = createdByName;
    }

    public Long getReviewedById() {
        return reviewedById;
    }

    public void setReviewedById(Long reviewedById) {
        this.reviewedById = reviewedById;
    }

    public String getReviewedByName() {
        return reviewedByName;
    }

    public void setReviewedByName(String reviewedByName) {
        this.reviewedByName = reviewedByName;
    }

    public OffsetDateTime getReviewedAt() {
        return reviewedAt;
    }

    public void setReviewedAt(OffsetDateTime reviewedAt) {
        this.reviewedAt = reviewedAt;
    }

    public String getReviewNote() {
        return reviewNote;
    }

    public void setReviewNote(String reviewNote) {
        this.reviewNote = reviewNote;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }
}

