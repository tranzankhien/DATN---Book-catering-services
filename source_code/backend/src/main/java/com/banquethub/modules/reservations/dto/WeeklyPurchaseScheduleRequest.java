package com.banquethub.modules.reservations.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public class WeeklyPurchaseScheduleRequest {

    @NotNull(message = "Vui lòng chọn tuần cần lập lịch nhập")
    private LocalDate weekStart;

    @NotNull(message = "Vui lòng chọn nhà cung cấp")
    private Long supplierId;

    private LocalDate plannedReceiptDate;

    private String note;

    @Valid
    private List<PurchaseItem> items;

    public static class PurchaseItem {
        @NotNull(message = "Thiếu mã nguyên liệu")
        private Long ingredientId;

        @NotNull(message = "Thiếu số lượng cần nhập")
        @DecimalMin(value = "0.001", message = "Số lượng nhập phải lớn hơn 0")
        private BigDecimal quantity;

        @DecimalMin(value = "0.0", inclusive = true, message = "Đơn giá không được âm")
        private BigDecimal unitPrice;

        private String note;

        public Long getIngredientId() { return ingredientId; }
        public void setIngredientId(Long ingredientId) { this.ingredientId = ingredientId; }
        public BigDecimal getQuantity() { return quantity; }
        public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
        public BigDecimal getUnitPrice() { return unitPrice; }
        public void setUnitPrice(BigDecimal unitPrice) { this.unitPrice = unitPrice; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }

    public LocalDate getWeekStart() { return weekStart; }
    public void setWeekStart(LocalDate weekStart) { this.weekStart = weekStart; }
    public Long getSupplierId() { return supplierId; }
    public void setSupplierId(Long supplierId) { this.supplierId = supplierId; }
    public LocalDate getPlannedReceiptDate() { return plannedReceiptDate; }
    public void setPlannedReceiptDate(LocalDate plannedReceiptDate) { this.plannedReceiptDate = plannedReceiptDate; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public List<PurchaseItem> getItems() { return items; }
    public void setItems(List<PurchaseItem> items) { this.items = items; }
}
