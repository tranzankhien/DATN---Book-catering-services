package com.banquethub.modules.inventory.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.List;

public class CreateStockExportRequestDto {

    private Long orderId;

    private Long recipientUserId;

    @NotBlank(message = "Vui lòng nhập tên người/bộ phận nhận xuất kho")
    @Size(max = 150, message = "Tên người nhận không được vượt quá 150 ký tự")
    private String recipientName;

    @Size(max = 100, message = "Bộ phận/Vai trò không được vượt quá 100 ký tự")
    private String recipientRole;

    @NotBlank(message = "Vui lòng nhập mục đích xuất kho")
    @Size(max = 500, message = "Mục đích xuất kho không được vượt quá 500 ký tự")
    private String purpose;

    @NotNull(message = "Vui lòng chọn thời điểm cần xuất kho")
    private OffsetDateTime neededAt;

    @Valid
    @NotEmpty(message = "Phiếu yêu cầu xuất kho phải có ít nhất 1 nguyên liệu")
    private List<ItemRequest> items;

    public static class ItemRequest {
        @NotNull(message = "Nguyên liệu không được để trống")
        private Long ingredientId;

        @NotNull(message = "Số lượng yêu cầu không được để trống")
        @DecimalMin(value = "0.001", message = "Số lượng yêu cầu phải lớn hơn 0")
        private BigDecimal requestedQuantity;

        @Size(max = 300)
        private String note;

        public Long getIngredientId() { return ingredientId; }
        public void setIngredientId(Long ingredientId) { this.ingredientId = ingredientId; }

        public BigDecimal getRequestedQuantity() { return requestedQuantity; }
        public void setRequestedQuantity(BigDecimal requestedQuantity) { this.requestedQuantity = requestedQuantity; }

        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }

    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }

    public Long getRecipientUserId() { return recipientUserId; }
    public void setRecipientUserId(Long recipientUserId) { this.recipientUserId = recipientUserId; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getRecipientRole() { return recipientRole; }
    public void setRecipientRole(String recipientRole) { this.recipientRole = recipientRole; }

    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }

    public OffsetDateTime getNeededAt() { return neededAt; }
    public void setNeededAt(OffsetDateTime neededAt) { this.neededAt = neededAt; }

    public List<ItemRequest> getItems() { return items; }
    public void setItems(List<ItemRequest> items) { this.items = items; }
}
