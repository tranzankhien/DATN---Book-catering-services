package com.banquethub.modules.menus.dto;

import com.banquethub.modules.menus.entity.Menu;
import com.banquethub.modules.menus.entity.MenuStatus;
import com.banquethub.modules.orders.service.TableScalingUtils;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.Collections;
import java.util.List;

public class MenuResponse {

    private Long id;
    private String code;
    private String name;
    private String description;
    private String imageUrl;
    private MenuStatus status;
    private BigDecimal pricePerTable;
    private BigDecimal pricePerTable6;
    private BigDecimal pricePerTable10;
    private BigDecimal table10PortionIncreasePercent;
    private BigDecimal table10PriceIncreasePercent;
    private int itemsCount;
    private List<MenuItemResponse> items;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;

    public MenuResponse() {}

    public static MenuResponse fromEntity(Menu menu) {
        return fromEntity(menu, TableScalingUtils.DEFAULT_INCREASE_PERCENT, TableScalingUtils.DEFAULT_INCREASE_PERCENT);
    }

    public static MenuResponse fromEntity(
            Menu menu,
            BigDecimal portionIncreasePercent,
            BigDecimal priceIncreasePercent
    ) {
        BigDecimal safePortionPct = TableScalingUtils.safePercent(portionIncreasePercent);
        BigDecimal safePricePct = TableScalingUtils.safePercent(priceIncreasePercent);
        MenuResponse resp = new MenuResponse();
        resp.setId(menu.getId());
        resp.setCode(menu.getCode());
        resp.setName(menu.getName());
        resp.setDescription(menu.getDescription());
        resp.setImageUrl(menu.getImageUrl());
        resp.setStatus(menu.getStatus());
        BigDecimal price6 = menu.calculatePricePerTable();
        resp.setPricePerTable(price6);
        resp.setPricePerTable6(price6);
        resp.setTable10PortionIncreasePercent(safePortionPct);
        resp.setTable10PriceIncreasePercent(safePricePct);
        if (menu.getMenuItems() != null) {
            resp.setItemsCount(menu.getMenuItems().size());
            List<MenuItemResponse> itemDtos = menu.getMenuItems().stream()
                    .map(mi -> MenuItemResponse.fromEntity(mi, safePricePct))
                    .toList();
            resp.setItems(itemDtos);
            BigDecimal total10 = itemDtos.stream()
                    .map(mi -> mi.getLineTotalPerTable10() != null ? mi.getLineTotalPerTable10() : BigDecimal.ZERO)
                    .reduce(BigDecimal.ZERO, BigDecimal::add);
            resp.setPricePerTable10(total10);
        } else {
            resp.setItemsCount(0);
            resp.setItems(Collections.emptyList());
            resp.setPricePerTable10(BigDecimal.ZERO);
        }
        resp.setCreatedAt(menu.getCreatedAt());
        resp.setUpdatedAt(menu.getUpdatedAt());
        return resp;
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

    public MenuStatus getStatus() {
        return status;
    }

    public void setStatus(MenuStatus status) {
        this.status = status;
    }

    public BigDecimal getPricePerTable() {
        return pricePerTable;
    }

    public void setPricePerTable(BigDecimal pricePerTable) {
        this.pricePerTable = pricePerTable;
    }

    public BigDecimal getPricePerTable6() {
        return pricePerTable6;
    }

    public void setPricePerTable6(BigDecimal pricePerTable6) {
        this.pricePerTable6 = pricePerTable6;
    }

    public BigDecimal getPricePerTable10() {
        return pricePerTable10;
    }

    public void setPricePerTable10(BigDecimal pricePerTable10) {
        this.pricePerTable10 = pricePerTable10;
    }

    public BigDecimal getTable10PortionIncreasePercent() {
        return table10PortionIncreasePercent;
    }

    public void setTable10PortionIncreasePercent(BigDecimal table10PortionIncreasePercent) {
        this.table10PortionIncreasePercent = table10PortionIncreasePercent;
    }

    public BigDecimal getTable10PriceIncreasePercent() {
        return table10PriceIncreasePercent;
    }

    public void setTable10PriceIncreasePercent(BigDecimal table10PriceIncreasePercent) {
        this.table10PriceIncreasePercent = table10PriceIncreasePercent;
    }

    public int getItemsCount() {
        return itemsCount;
    }

    public void setItemsCount(int itemsCount) {
        this.itemsCount = itemsCount;
    }

    public List<MenuItemResponse> getItems() {
        return items;
    }

    public void setItems(List<MenuItemResponse> items) {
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
