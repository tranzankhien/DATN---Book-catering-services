package com.banquethub.modules.inventory.dto;

import com.banquethub.modules.inventory.entity.StockExportBatch;
import com.banquethub.modules.inventory.entity.StockExportBatchItem;
import com.banquethub.modules.inventory.entity.StockExportRequest;
import com.banquethub.modules.inventory.entity.StockExportRequestItem;
import com.banquethub.modules.inventory.entity.StockExportRequestStatus;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.ArrayList;
import java.util.List;

public class StockExportRequestResponse {

    private Long id;
    private String code;
    private Long orderId;
    private String orderCodeSnapshot;
    private Long recipientUserId;
    private String recipientName;
    private String recipientRole;
    private String purpose;
    private OffsetDateTime neededAt;
    private StockExportRequestStatus status;
    private Integer exportBatchCount;
    private String adminFulfillmentNote;
    private String shortageReason;
    private String requestedByName;
    private String completedByName;
    private OffsetDateTime completedAt;
    private String employeeConfirmedStatus;
    private String employeeConfirmNote;
    private String employeeConfirmedByName;
    private OffsetDateTime employeeConfirmedAt;
    private String rejectedReason;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
    private List<ItemDto> items = new ArrayList<>();
    private List<BatchDto> batches = new ArrayList<>();

    public static class ItemDto {
        private Long id;
        private Long ingredientId;
        private String ingredientCode;
        private String ingredientName;
        private String unit;
        private BigDecimal requestedQuantity;
        private BigDecimal issuedQuantity;
        private BigDecimal remainingQuantity;
        private BigDecimal currentStock;
        private String note;

        public static ItemDto fromEntity(StockExportRequestItem entity) {
            ItemDto d = new ItemDto();
            d.setId(entity.getId());
            if (entity.getIngredient() != null) {
                d.setIngredientId(entity.getIngredient().getId());
                d.setIngredientCode(entity.getIngredient().getCode());
                d.setIngredientName(entity.getIngredient().getName());
                d.setCurrentStock(entity.getIngredient().getCurrentStock());
            }
            d.setUnit(entity.getUnit());
            d.setRequestedQuantity(entity.getRequestedQuantity());
            d.setIssuedQuantity(entity.getIssuedQuantity());
            BigDecimal rem = entity.getRequestedQuantity().subtract(entity.getIssuedQuantity()).max(BigDecimal.ZERO);
            d.setRemainingQuantity(rem);
            d.setNote(entity.getNote());
            return d;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Long getIngredientId() { return ingredientId; }
        public void setIngredientId(Long ingredientId) { this.ingredientId = ingredientId; }
        public String getIngredientCode() { return ingredientCode; }
        public void setIngredientCode(String ingredientCode) { this.ingredientCode = ingredientCode; }
        public String getIngredientName() { return ingredientName; }
        public void setIngredientName(String ingredientName) { this.ingredientName = ingredientName; }
        public String getUnit() { return unit; }
        public void setUnit(String unit) { this.unit = unit; }
        public BigDecimal getRequestedQuantity() { return requestedQuantity; }
        public void setRequestedQuantity(BigDecimal requestedQuantity) { this.requestedQuantity = requestedQuantity; }
        public BigDecimal getIssuedQuantity() { return issuedQuantity; }
        public void setIssuedQuantity(BigDecimal issuedQuantity) { this.issuedQuantity = issuedQuantity; }
        public BigDecimal getRemainingQuantity() { return remainingQuantity; }
        public void setRemainingQuantity(BigDecimal remainingQuantity) { this.remainingQuantity = remainingQuantity; }
        public BigDecimal getCurrentStock() { return currentStock; }
        public void setCurrentStock(BigDecimal currentStock) { this.currentStock = currentStock; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
    }

    public static class BatchDto {
        private Long id;
        private Integer batchNo;
        private String handedOverTo;
        private String note;
        private String issuedByName;
        private OffsetDateTime issuedAt;
        private List<BatchItemDto> items = new ArrayList<>();

        public static BatchDto fromEntity(StockExportBatch b) {
            BatchDto dto = new BatchDto();
            dto.setId(b.getId());
            dto.setBatchNo(b.getBatchNo());
            dto.setHandedOverTo(b.getHandedOverTo());
            dto.setNote(b.getNote());
            dto.setIssuedByName(b.getIssuedByName());
            dto.setIssuedAt(b.getIssuedAt());
            if (b.getItems() != null) {
                dto.setItems(b.getItems().stream().map(BatchItemDto::fromEntity).toList());
            }
            return dto;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Integer getBatchNo() { return batchNo; }
        public void setBatchNo(Integer batchNo) { this.batchNo = batchNo; }
        public String getHandedOverTo() { return handedOverTo; }
        public void setHandedOverTo(String handedOverTo) { this.handedOverTo = handedOverTo; }
        public String getNote() { return note; }
        public void setNote(String note) { this.note = note; }
        public String getIssuedByName() { return issuedByName; }
        public void setIssuedByName(String issuedByName) { this.issuedByName = issuedByName; }
        public OffsetDateTime getIssuedAt() { return issuedAt; }
        public void setIssuedAt(OffsetDateTime issuedAt) { this.issuedAt = issuedAt; }
        public List<BatchItemDto> getItems() { return items; }
        public void setItems(List<BatchItemDto> items) { this.items = items; }
    }

    public static class BatchItemDto {
        private Long id;
        private Long ingredientId;
        private String ingredientCode;
        private String ingredientName;
        private String unit;
        private BigDecimal quantity;
        private BigDecimal unitCostSnapshot;

        public static BatchItemDto fromEntity(StockExportBatchItem bi) {
            BatchItemDto dto = new BatchItemDto();
            dto.setId(bi.getId());
            if (bi.getIngredient() != null) {
                dto.setIngredientId(bi.getIngredient().getId());
                dto.setIngredientCode(bi.getIngredient().getCode());
                dto.setIngredientName(bi.getIngredient().getName());
            }
            dto.setUnit(bi.getUnit());
            dto.setQuantity(bi.getQuantity());
            dto.setUnitCostSnapshot(bi.getUnitCostSnapshot());
            return dto;
        }

        public Long getId() { return id; }
        public void setId(Long id) { this.id = id; }
        public Long getIngredientId() { return ingredientId; }
        public void setIngredientId(Long ingredientId) { this.ingredientId = ingredientId; }
        public String getIngredientCode() { return ingredientCode; }
        public void setIngredientCode(String ingredientCode) { this.ingredientCode = ingredientCode; }
        public String getIngredientName() { return ingredientName; }
        public void setIngredientName(String ingredientName) { this.ingredientName = ingredientName; }
        public String getUnit() { return unit; }
        public void setUnit(String unit) { this.unit = unit; }
        public BigDecimal getQuantity() { return quantity; }
        public void setQuantity(BigDecimal quantity) { this.quantity = quantity; }
        public BigDecimal getUnitCostSnapshot() { return unitCostSnapshot; }
        public void setUnitCostSnapshot(BigDecimal unitCostSnapshot) { this.unitCostSnapshot = unitCostSnapshot; }
    }

    public static StockExportRequestResponse fromEntity(StockExportRequest r, boolean includeBatches) {
        StockExportRequestResponse res = new StockExportRequestResponse();
        res.setId(r.getId());
        res.setCode(r.getCode());
        if (r.getOrder() != null) {
            res.setOrderId(r.getOrder().getId());
        }
        res.setOrderCodeSnapshot(r.getOrderCodeSnapshot());
        if (r.getRecipientUser() != null) {
            res.setRecipientUserId(r.getRecipientUser().getId());
        }
        res.setRecipientName(r.getRecipientName());
        res.setRecipientRole(r.getRecipientRole());
        res.setPurpose(r.getPurpose());
        res.setNeededAt(r.getNeededAt());
        res.setStatus(r.getStatus());
        res.setExportBatchCount(r.getExportBatchCount());
        res.setAdminFulfillmentNote(r.getAdminFulfillmentNote());
        res.setShortageReason(r.getShortageReason());
        res.setRequestedByName(r.getRequestedByName());
        res.setCompletedByName(r.getCompletedByName());
        res.setCompletedAt(r.getCompletedAt());
        res.setEmployeeConfirmedStatus(r.getEmployeeConfirmedStatus());
        res.setEmployeeConfirmNote(r.getEmployeeConfirmNote());
        res.setEmployeeConfirmedByName(r.getEmployeeConfirmedByName());
        res.setEmployeeConfirmedAt(r.getEmployeeConfirmedAt());
        res.setRejectedReason(r.getRejectedReason());
        res.setCreatedAt(r.getCreatedAt());
        res.setUpdatedAt(r.getUpdatedAt());
        if (r.getItems() != null) {
            res.setItems(r.getItems().stream().map(ItemDto::fromEntity).toList());
        }
        if (includeBatches && r.getBatches() != null) {
            res.setBatches(r.getBatches().stream().map(BatchDto::fromEntity).toList());
        }
        return res;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }
    public Long getOrderId() { return orderId; }
    public void setOrderId(Long orderId) { this.orderId = orderId; }
    public String getOrderCodeSnapshot() { return orderCodeSnapshot; }
    public void setOrderCodeSnapshot(String orderCodeSnapshot) { this.orderCodeSnapshot = orderCodeSnapshot; }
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
    public StockExportRequestStatus getStatus() { return status; }
    public void setStatus(StockExportRequestStatus status) { this.status = status; }
    public Integer getExportBatchCount() { return exportBatchCount; }
    public void setExportBatchCount(Integer exportBatchCount) { this.exportBatchCount = exportBatchCount; }
    public String getAdminFulfillmentNote() { return adminFulfillmentNote; }
    public void setAdminFulfillmentNote(String adminFulfillmentNote) { this.adminFulfillmentNote = adminFulfillmentNote; }
    public String getShortageReason() { return shortageReason; }
    public void setShortageReason(String shortageReason) { this.shortageReason = shortageReason; }
    public String getRequestedByName() { return requestedByName; }
    public void setRequestedByName(String requestedByName) { this.requestedByName = requestedByName; }
    public String getCompletedByName() { return completedByName; }
    public void setCompletedByName(String completedByName) { this.completedByName = completedByName; }
    public OffsetDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(OffsetDateTime completedAt) { this.completedAt = completedAt; }
    public String getEmployeeConfirmedStatus() { return employeeConfirmedStatus; }
    public void setEmployeeConfirmedStatus(String employeeConfirmedStatus) { this.employeeConfirmedStatus = employeeConfirmedStatus; }
    public String getEmployeeConfirmNote() { return employeeConfirmNote; }
    public void setEmployeeConfirmNote(String employeeConfirmNote) { this.employeeConfirmNote = employeeConfirmNote; }
    public String getEmployeeConfirmedByName() { return employeeConfirmedByName; }
    public void setEmployeeConfirmedByName(String employeeConfirmedByName) { this.employeeConfirmedByName = employeeConfirmedByName; }
    public OffsetDateTime getEmployeeConfirmedAt() { return employeeConfirmedAt; }
    public void setEmployeeConfirmedAt(OffsetDateTime employeeConfirmedAt) { this.employeeConfirmedAt = employeeConfirmedAt; }
    public String getRejectedReason() { return rejectedReason; }
    public void setRejectedReason(String rejectedReason) { this.rejectedReason = rejectedReason; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
    public List<ItemDto> getItems() { return items; }
    public void setItems(List<ItemDto> items) { this.items = items; }
    public List<BatchDto> getBatches() { return batches; }
    public void setBatches(List<BatchDto> batches) { this.batches = batches; }
}
