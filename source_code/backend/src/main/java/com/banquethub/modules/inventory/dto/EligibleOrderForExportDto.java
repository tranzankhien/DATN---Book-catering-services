package com.banquethub.modules.inventory.dto;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

public class EligibleOrderForExportDto {

    private Long orderId;
    private String orderCode;
    private String customerName;
    private Integer tableCount;
    private String eventLocation;
    private OffsetDateTime eventDateTime;
    private OffsetDateTime setupDateTime;
    private boolean hasActiveExportRequest;
    private List<RemainingIngredientItem> items = new ArrayList<>();

    public static class RemainingIngredientItem {
        private Long ingredientId;
        private String ingredientCode;
        private String ingredientName;
        private String unit;
        private BigDecimal reservedQuantity;
        private BigDecimal consumedQuantity;
        private BigDecimal remainingQuantity;

        public Long getIngredientId() { return ingredientId; }
        public void setIngredientId(Long ingredientId) { this.ingredientId = ingredientId; }

        public String getIngredientCode() { return ingredientCode; }
        public void setIngredientCode(String ingredientCode) { this.ingredientCode = ingredientCode; }

        public String getIngredientName() { return ingredientName; }
        public void setIngredientName(String ingredientName) { this.ingredientName = ingredientName; }

        public String getUnit() { return unit; }
        public void setUnit(String unit) { this.unit = unit; }

        public BigDecimal getReservedQuantity() { return reservedQuantity; }
        public void setReservedQuantity(BigDecimal reservedQuantity) { this.reservedQuantity = reservedQuantity; }

        public BigDecimal getConsumedQuantity() { return consumedQuantity; }
        public void setConsumedQuantity(BigDecimal consumedQuantity) { this.consumedQuantity = consumedQuantity; }

        public BigDecimal getRemainingQuantity() { return remainingQuantity; }
        public void setRemainingQuantity(BigDecimal remainingQuantity) { this.remainingQuantity = remainingQuantity; }
    }

    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }

    public String getOrderCode() { return orderCode; }
    public void setOrderCode(String orderCode) { this.orderCode = orderCode; }

    public String getCustomerName() { return customerName; }
    public void setCustomerName(String customerName) { this.customerName = customerName; }

    public Integer getTableCount() { return tableCount; }
    public void setTableCount(Integer tableCount) { this.tableCount = tableCount; }

    public String getEventLocation() { return eventLocation; }
    public void setEventLocation(String eventLocation) { this.eventLocation = eventLocation; }

    public OffsetDateTime getEventDateTime() { return eventDateTime; }
    public void setEventDateTime(OffsetDateTime eventDateTime) { this.eventDateTime = eventDateTime; }

    public OffsetDateTime getSetupDateTime() { return setupDateTime; }
    public void setSetupDateTime(OffsetDateTime setupDateTime) { this.setupDateTime = setupDateTime; }

    public boolean isHasActiveExportRequest() { return hasActiveExportRequest; }
    public void setHasActiveExportRequest(boolean hasActiveExportRequest) { this.hasActiveExportRequest = hasActiveExportRequest; }

    public List<RemainingIngredientItem> getItems() { return items; }
    public void setItems(List<RemainingIngredientItem> items) { this.items = items; }
}
