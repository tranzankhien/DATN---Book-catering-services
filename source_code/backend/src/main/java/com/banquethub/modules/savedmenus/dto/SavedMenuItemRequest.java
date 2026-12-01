package com.banquethub.modules.savedmenus.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

public class SavedMenuItemRequest {

    @NotNull(message = "Món ăn không được để trống")
    private Long dishId;

    @NotNull(message = "Số phần mỗi bàn không được để trống")
    @Min(value = 1, message = "Số phần mỗi bàn phải từ 1 trở lên")
    @Max(value = 100, message = "Số phần mỗi bàn không được vượt quá 100")
    private Integer quantityPerTable = 1;

    private Integer displayOrder;

    public SavedMenuItemRequest() {}

    public SavedMenuItemRequest(Long dishId, Integer quantityPerTable) {
        this.dishId = dishId;
        this.quantityPerTable = quantityPerTable;
    }

    public Long getDishId() {
        return dishId;
    }

    public void setDishId(Long dishId) {
        this.dishId = dishId;
    }

    public Integer getQuantityPerTable() {
        return quantityPerTable;
    }

    public void setQuantityPerTable(Integer quantityPerTable) {
        this.quantityPerTable = quantityPerTable;
    }

    public Integer getDisplayOrder() {
        return displayOrder;
    }

    public void setDisplayOrder(Integer displayOrder) {
        this.displayOrder = displayOrder;
    }
}
