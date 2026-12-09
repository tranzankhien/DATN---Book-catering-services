package com.banquethub.modules.catalog.dto;

import com.banquethub.modules.catalog.entity.DishPriceHistory;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public class DishPriceHistoryResponse {

    private Long id;
    private Long dishId;
    private BigDecimal oldPrice;
    private BigDecimal newPrice;
    private BigDecimal priceTable10Old;
    private BigDecimal priceTable10New;
    private BigDecimal estimatedCostAtChange;
    private String reason;
    private Long changedById;
    private String changedByName;
    private OffsetDateTime changedAt;

    public static DishPriceHistoryResponse fromEntity(DishPriceHistory entity) {
        DishPriceHistoryResponse dto = new DishPriceHistoryResponse();
        dto.setId(entity.getId());
        dto.setDishId(entity.getDish() != null ? entity.getDish().getId() : null);
        dto.setOldPrice(entity.getOldPrice());
        dto.setNewPrice(entity.getNewPrice());
        dto.setPriceTable10Old(entity.getPriceTable10Old());
        dto.setPriceTable10New(entity.getPriceTable10New());
        dto.setEstimatedCostAtChange(entity.getEstimatedCostAtChange());
        dto.setReason(entity.getReason());
        dto.setChangedById(entity.getChangedById());
        dto.setChangedByName(entity.getChangedByName());
        dto.setChangedAt(entity.getChangedAt());
        return dto;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getDishId() { return dishId; }
    public void setDishId(Long dishId) { this.dishId = dishId; }
    public BigDecimal getOldPrice() { return oldPrice; }
    public void setOldPrice(BigDecimal oldPrice) { this.oldPrice = oldPrice; }
    public BigDecimal getNewPrice() { return newPrice; }
    public void setNewPrice(BigDecimal newPrice) { this.newPrice = newPrice; }
    public BigDecimal getPriceTable10Old() { return priceTable10Old; }
    public void setPriceTable10Old(BigDecimal priceTable10Old) { this.priceTable10Old = priceTable10Old; }
    public BigDecimal getPriceTable10New() { return priceTable10New; }
    public void setPriceTable10New(BigDecimal priceTable10New) { this.priceTable10New = priceTable10New; }
    public BigDecimal getEstimatedCostAtChange() { return estimatedCostAtChange; }
    public void setEstimatedCostAtChange(BigDecimal estimatedCostAtChange) { this.estimatedCostAtChange = estimatedCostAtChange; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public Long getChangedById() { return changedById; }
    public void setChangedById(Long changedById) { this.changedById = changedById; }
    public String getChangedByName() { return changedByName; }
    public void setChangedByName(String changedByName) { this.changedByName = changedByName; }
    public OffsetDateTime getChangedAt() { return changedAt; }
    public void setChangedAt(OffsetDateTime changedAt) { this.changedAt = changedAt; }
}
