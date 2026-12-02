package com.banquethub.modules.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public class IssueStockExportBatchDto {

    @NotBlank(message = "Vui lòng nhập tên người nhận bàn giao trong đợt xuất này")
    @Size(max = 150)
    private String handedOverTo;

    @Size(max = 500)
    private String note;

    private Boolean finalizeAfterBatch = false;

    @Size(max = 1000)
    private String shortageReason;

    @Valid
    @NotEmpty(message = "Đợt xuất kho phải có ít nhất 1 nguyên liệu")
    private List<BatchItemRequest> items;

    public static class BatchItemRequest {
        @NotNull(message = "Nguyên liệu không được để trống")
        private Long ingredientId;

        @NotNull(message = "Số lượng xuất không được để trống")
        @DecimalMin(value = "0.001", message = "Số lượng xuất đợt phải lớn hơn 0")
        private BigDecimal quantity;

        public Long getIngredientId() { return ingredientId; }
        public void setIngredientId(Long ingredientId) { this.ingredientId = ingredientId; }

        public BigDecimal getQuantity() { return quantity; }
        public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
    }

    public String getHandedOverTo() { return handedOverTo; }
    public void setHandedOverTo(String handedOverTo) { this.handedOverTo = handedOverTo; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public Boolean getFinalizeAfterBatch() { return finalizeAfterBatch; }
    public void setFinalizeAfterBatch(Boolean finalizeAfterBatch) { this.finalizeAfterBatch = finalizeAfterBatch; }

    public String getShortageReason() { return shortageReason; }
    public void setShortageReason(String shortageReason) { this.shortageReason = shortageReason; }

    public List<BatchItemRequest> getItems() { return items; }
    public void setItems(List<BatchItemRequest> items) { this.items = items; }
}
