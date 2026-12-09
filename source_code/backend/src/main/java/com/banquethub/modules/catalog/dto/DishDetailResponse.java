package com.banquethub.modules.catalog.dto;

import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.entity.DishStatus;
import com.banquethub.modules.orders.service.TableScalingUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.util.Comparator;
import java.util.List;

public class DishDetailResponse {

    private Long id;
    private String code;
    private String name;
    private String description;
    private String imageUrl;
    private BigDecimal price;
    private BigDecimal priceTable10;
    private BigDecimal effectivePriceTable10;
    private BigDecimal estimatedCost;
    private BigDecimal grossMarginPercent;
    private boolean lowMarginWarning;
    private BigDecimal estimatedCostTable10;
    private BigDecimal grossMarginPercentTable10;
    private boolean lowMarginWarningTable10;
    private BigDecimal table10PortionIncreasePercent;
    private BigDecimal table10PriceIncreasePercent;
    private DishStatus status;
    private Long categoryId;
    private String categoryCode;
    private String categoryName;
    private List<RecipeItemResponse> recipeItems;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    public DishDetailResponse() {
    }

    public static DishDetailResponse fromEntity(Dish entity) {
        return fromEntity(entity, TableScalingUtils.DEFAULT_INCREASE_PERCENT, TableScalingUtils.DEFAULT_INCREASE_PERCENT);
    }

    public static DishDetailResponse fromEntity(
            Dish entity,
            BigDecimal portionIncreasePercent,
            BigDecimal priceIncreasePercent
    ) {
        BigDecimal safePortionPct = TableScalingUtils.safePercent(portionIncreasePercent);
        BigDecimal safePricePct = TableScalingUtils.safePercent(priceIncreasePercent);
        DishDetailResponse dto = new DishDetailResponse();
        dto.setId(entity.getId());
        dto.setCode(entity.getCode());
        dto.setName(entity.getName());
        dto.setDescription(entity.getDescription());
        dto.setImageUrl(entity.getImageUrl());
        dto.setPrice(entity.getPrice());
        dto.setPriceTable10(entity.getPriceTable10());
        BigDecimal eff10 = TableScalingUtils.effectivePrice(entity.getPrice(), entity.getPriceTable10(), 10, safePricePct);
        dto.setEffectivePriceTable10(eff10);
        dto.setTable10PortionIncreasePercent(safePortionPct);
        dto.setTable10PriceIncreasePercent(safePricePct);
        dto.setStatus(entity.getStatus());
        dto.setCategoryId(entity.getCategory().getId());
        dto.setCategoryCode(entity.getCategory().getCode());
        dto.setCategoryName(entity.getCategory().getName());
        List<RecipeItemResponse> items = entity.getRecipeItems() == null
                ? List.of()
                : entity.getRecipeItems().stream()
                        .map(RecipeItemResponse::fromEntity)
                        .sorted(Comparator.comparing(RecipeItemResponse::getIngredientName))
                        .toList();
        dto.setRecipeItems(items);
        BigDecimal estCost = BigDecimal.ZERO;
        if (entity.getRecipeItems() != null) {
            for (var item : entity.getRecipeItems()) {
                if (item.getQuantity() != null && item.getIngredient() != null && item.getIngredient().getAvgUnitCost() != null) {
                    estCost = estCost.add(item.getQuantity().multiply(item.getIngredient().getAvgUnitCost()));
                }
            }
        }
        estCost = estCost.setScale(2, RoundingMode.HALF_UP);
        dto.setEstimatedCost(estCost);
        BigDecimal marginPct = BigDecimal.ZERO;
        if (entity.getPrice() != null && entity.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            marginPct = entity.getPrice().subtract(estCost)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(entity.getPrice(), 2, RoundingMode.HALF_UP);
        }
        dto.setGrossMarginPercent(marginPct);
        dto.setLowMarginWarning(entity.getPrice() != null
                && entity.getPrice().compareTo(BigDecimal.ZERO) > 0
                && marginPct.compareTo(new BigDecimal("20.00")) < 0);

        BigDecimal mult10 = TableScalingUtils.portionMultiplier(10, safePortionPct);
        BigDecimal estCost10 = estCost.multiply(mult10).setScale(2, RoundingMode.HALF_UP);
        dto.setEstimatedCostTable10(estCost10);
        BigDecimal margin10 = BigDecimal.ZERO;
        if (eff10 != null && eff10.compareTo(BigDecimal.ZERO) > 0) {
            margin10 = eff10.subtract(estCost10)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(eff10, 2, RoundingMode.HALF_UP);
        }
        dto.setGrossMarginPercentTable10(margin10);
        dto.setLowMarginWarningTable10(eff10 != null
                && eff10.compareTo(BigDecimal.ZERO) > 0
                && margin10.compareTo(new BigDecimal("20.00")) < 0);

        dto.setCreatedAt(entity.getCreatedAt());
        dto.setUpdatedAt(entity.getUpdatedAt());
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

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public BigDecimal getPrice() {
        return price;
    }

    public void setPrice(BigDecimal price) {
        this.price = price;
    }

    public DishStatus getStatus() {
        return status;
    }

    public void setStatus(DishStatus status) {
        this.status = status;
    }

    public Long getCategoryId() {
        return categoryId;
    }

    public void setCategoryId(Long categoryId) {
        this.categoryId = categoryId;
    }

    public String getCategoryCode() {
        return categoryCode;
    }

    public void setCategoryCode(String categoryCode) {
        this.categoryCode = categoryCode;
    }

    public String getCategoryName() {
        return categoryName;
    }

    public void setCategoryName(String categoryName) {
        this.categoryName = categoryName;
    }

    public List<RecipeItemResponse> getRecipeItems() {
        return recipeItems;
    }

    public void setRecipeItems(List<RecipeItemResponse> recipeItems) {
        this.recipeItems = recipeItems;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(OffsetDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public BigDecimal getEstimatedCost() { return estimatedCost; }
    public void setEstimatedCost(BigDecimal estimatedCost) { this.estimatedCost = estimatedCost; }
    public BigDecimal getGrossMarginPercent() { return grossMarginPercent; }
    public void setGrossMarginPercent(BigDecimal grossMarginPercent) { this.grossMarginPercent = grossMarginPercent; }
    public boolean isLowMarginWarning() { return lowMarginWarning; }
    public void setLowMarginWarning(boolean lowMarginWarning) { this.lowMarginWarning = lowMarginWarning; }
    public BigDecimal getPriceTable10() { return priceTable10; }
    public void setPriceTable10(BigDecimal priceTable10) { this.priceTable10 = priceTable10; }
    public BigDecimal getEffectivePriceTable10() { return effectivePriceTable10; }
    public void setEffectivePriceTable10(BigDecimal effectivePriceTable10) { this.effectivePriceTable10 = effectivePriceTable10; }
    public BigDecimal getEstimatedCostTable10() { return estimatedCostTable10; }
    public void setEstimatedCostTable10(BigDecimal estimatedCostTable10) { this.estimatedCostTable10 = estimatedCostTable10; }
    public BigDecimal getGrossMarginPercentTable10() { return grossMarginPercentTable10; }
    public void setGrossMarginPercentTable10(BigDecimal grossMarginPercentTable10) { this.grossMarginPercentTable10 = grossMarginPercentTable10; }
    public boolean isLowMarginWarningTable10() { return lowMarginWarningTable10; }
    public void setLowMarginWarningTable10(boolean lowMarginWarningTable10) { this.lowMarginWarningTable10 = lowMarginWarningTable10; }
    public BigDecimal getTable10PortionIncreasePercent() { return table10PortionIncreasePercent; }
    public void setTable10PortionIncreasePercent(BigDecimal table10PortionIncreasePercent) { this.table10PortionIncreasePercent = table10PortionIncreasePercent; }
    public BigDecimal getTable10PriceIncreasePercent() { return table10PriceIncreasePercent; }
    public void setTable10PriceIncreasePercent(BigDecimal table10PriceIncreasePercent) { this.table10PriceIncreasePercent = table10PriceIncreasePercent; }
}
