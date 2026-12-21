package com.banquethub.modules.favorites.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public class FavoriteDishResponse {

    private Long id;
    private Long dishId;
    private String dishCode;
    private String dishName;
    private String description;
    private String imageUrl;
    private BigDecimal price;
    private BigDecimal priceTable10;
    private BigDecimal effectivePriceTable10;
    private Long categoryId;
    private String categoryName;
    private String dishStatus;
    private boolean categoryActive;
    private boolean available;
    private String warningMessage;
    private OffsetDateTime favoritedAt;

    public FavoriteDishResponse() {
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getDishId() {
        return dishId;
    }

    public void setDishId(Long dishId) {
        this.dishId = dishId;
    }

    public String getDishCode() {
        return dishCode;
    }

    public void setDishCode(String dishCode) {
        this.dishCode = dishCode;
    }

    public String getDishName() {
        return dishName;
    }

    public void setDishName(String dishName) {
        this.dishName = dishName;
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

    public BigDecimal getPriceTable10() {
        return priceTable10;
    }

    public void setPriceTable10(BigDecimal priceTable10) {
        this.priceTable10 = priceTable10;
    }

    public BigDecimal getEffectivePriceTable10() {
        return effectivePriceTable10;
    }

    public void setEffectivePriceTable10(BigDecimal effectivePriceTable10) {
        this.effectivePriceTable10 = effectivePriceTable10;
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

    public String getDishStatus() {
        return dishStatus;
    }

    public void setDishStatus(String dishStatus) {
        this.dishStatus = dishStatus;
    }

    public boolean isCategoryActive() {
        return categoryActive;
    }

    public void setCategoryActive(boolean categoryActive) {
        this.categoryActive = categoryActive;
    }

    public boolean isAvailable() {
        return available;
    }

    public void setAvailable(boolean available) {
        this.available = available;
    }

    public String getWarningMessage() {
        return warningMessage;
    }

    public void setWarningMessage(String warningMessage) {
        this.warningMessage = warningMessage;
    }

    public OffsetDateTime getFavoritedAt() {
        return favoritedAt;
    }

    public void setFavoritedAt(OffsetDateTime favoritedAt) {
        this.favoritedAt = favoritedAt;
    }
}
