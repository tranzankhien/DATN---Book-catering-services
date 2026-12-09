package com.banquethub.modules.catalog.dto;

import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.entity.DishStatus;

import java.math.BigDecimal;

public class DishSummaryResponse {

    private Long id;
    private String code;
    private String name;
    private String description;
    private String imageUrl;
    private BigDecimal price;
    private BigDecimal estimatedCost;
    private BigDecimal grossMarginPercent;
    private boolean lowMarginWarning;
    private DishStatus status;
    private Long categoryId;
    private String categoryName;
    private int ingredientCount;

    public DishSummaryResponse() {
    }

    public static DishSummaryResponse fromEntity(Dish entity) {
        DishSummaryResponse dto = new DishSummaryResponse();
        dto.setId(entity.getId());
        dto.setCode(entity.getCode());
        dto.setName(entity.getName());
        dto.setDescription(entity.getDescription());
        dto.setImageUrl(entity.getImageUrl());
        dto.setPrice(entity.getPrice());
        dto.setStatus(entity.getStatus());
        dto.setCategoryId(entity.getCategory().getId());
        dto.setCategoryName(entity.getCategory().getName());
        dto.setIngredientCount(entity.getRecipeItems() != null ? entity.getRecipeItems().size() : 0);
        BigDecimal estCost = BigDecimal.ZERO;
        if (entity.getRecipeItems() != null) {
            for (var item : entity.getRecipeItems()) {
                if (item.getQuantity() != null && item.getIngredient() != null && item.getIngredient().getAvgUnitCost() != null) {
                    estCost = estCost.add(item.getQuantity().multiply(item.getIngredient().getAvgUnitCost()));
                }
            }
        }
        estCost = estCost.setScale(2, java.math.RoundingMode.HALF_UP);
        dto.setEstimatedCost(estCost);
        BigDecimal marginPct = BigDecimal.ZERO;
        if (entity.getPrice() != null && entity.getPrice().compareTo(BigDecimal.ZERO) > 0) {
            marginPct = entity.getPrice().subtract(estCost)
                    .multiply(BigDecimal.valueOf(100))
                    .divide(entity.getPrice(), 2, java.math.RoundingMode.HALF_UP);
        }
        dto.setGrossMarginPercent(marginPct);
        dto.setLowMarginWarning(entity.getPrice() != null
                && entity.getPrice().compareTo(BigDecimal.ZERO) > 0
                && marginPct.compareTo(new BigDecimal("20.00")) < 0);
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

    public String getCategoryName() {
        return categoryName;
    }

    public void setCategoryName(String categoryName) {
        this.categoryName = categoryName;
    }

    public int getIngredientCount() {
        return ingredientCount;
    }

    public void setIngredientCount(int ingredientCount) {
        this.ingredientCount = ingredientCount;
    }

    public BigDecimal getEstimatedCost() { return estimatedCost; }
    public void setEstimatedCost(BigDecimal estimatedCost) { this.estimatedCost = estimatedCost; }
    public BigDecimal getGrossMarginPercent() { return grossMarginPercent; }
    public void setGrossMarginPercent(BigDecimal grossMarginPercent) { this.grossMarginPercent = grossMarginPercent; }
    public boolean isLowMarginWarning() { return lowMarginWarning; }
    public void setLowMarginWarning(boolean lowMarginWarning) { this.lowMarginWarning = lowMarginWarning; }
}
