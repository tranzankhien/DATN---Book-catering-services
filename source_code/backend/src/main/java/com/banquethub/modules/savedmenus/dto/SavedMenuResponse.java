package com.banquethub.modules.savedmenus.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public class SavedMenuResponse {

    private Long id;
    private Long userId;
    private String name;
    private String note;
    private Integer defaultTableCount;
    private Integer defaultGuestCount;
    private Integer defaultGuestsPerTable;
    private String source;
    private BigDecimal activePricePerTable;
    private BigDecimal estimatedTotalAmount;
    private int itemsCount;
    private int activeItemsCount;
    private boolean hasHiddenDishes;
    private List<String> warnings;
    private List<SavedMenuItemResponse> items;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Integer getDefaultTableCount() {
        return defaultTableCount;
    }

    public void setDefaultTableCount(Integer defaultTableCount) {
        this.defaultTableCount = defaultTableCount;
    }

    public Integer getDefaultGuestCount() {
        return defaultGuestCount;
    }

    public void setDefaultGuestCount(Integer defaultGuestCount) {
        this.defaultGuestCount = defaultGuestCount;
    }

    public Integer getDefaultGuestsPerTable() {
        return defaultGuestsPerTable;
    }

    public void setDefaultGuestsPerTable(Integer defaultGuestsPerTable) {
        this.defaultGuestsPerTable = defaultGuestsPerTable;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public BigDecimal getActivePricePerTable() {
        return activePricePerTable;
    }

    public void setActivePricePerTable(BigDecimal activePricePerTable) {
        this.activePricePerTable = activePricePerTable;
    }

    public BigDecimal getEstimatedTotalAmount() {
        return estimatedTotalAmount;
    }

    public void setEstimatedTotalAmount(BigDecimal estimatedTotalAmount) {
        this.estimatedTotalAmount = estimatedTotalAmount;
    }

    public int getItemsCount() {
        return itemsCount;
    }

    public void setItemsCount(int itemsCount) {
        this.itemsCount = itemsCount;
    }

    public int getActiveItemsCount() {
        return activeItemsCount;
    }

    public void setActiveItemsCount(int activeItemsCount) {
        this.activeItemsCount = activeItemsCount;
    }

    public boolean isHasHiddenDishes() {
        return hasHiddenDishes;
    }

    public void setHasHiddenDishes(boolean hasHiddenDishes) {
        this.hasHiddenDishes = hasHiddenDishes;
    }

    public List<String> getWarnings() {
        return warnings;
    }

    public void setWarnings(List<String> warnings) {
        this.warnings = warnings;
    }

    public List<SavedMenuItemResponse> getItems() {
        return items;
    }

    public void setItems(List<SavedMenuItemResponse> items) {
        this.items = items;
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
}
