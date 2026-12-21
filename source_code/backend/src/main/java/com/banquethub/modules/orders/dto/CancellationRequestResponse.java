package com.banquethub.modules.orders.dto;

import com.banquethub.modules.orders.entity.CancellationRequestStatus;
import com.banquethub.modules.orders.entity.CancellationSource;
import com.banquethub.modules.orders.entity.OrderCancellationRequest;
import com.banquethub.modules.orders.entity.RefundMethod;
import com.banquethub.modules.orders.entity.StockResolution;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public class CancellationRequestResponse {
    private Long id;
    private Long orderId;
    private String orderCode;
    private BigDecimal orderTotalAmount;
    private String customerName;
    private Long requestedById;
    private String requestedByName;
    private Long handledById;
    private String handledByName;
    private CancellationSource source;
    private CancellationRequestStatus status;
    private String reason;
    private String decisionNote;
    private StockResolution stockResolution;
    private BigDecimal refundAmount;
    private RefundMethod refundMethod;
    private String refundRequestId;
    private String refundReference;
    private OffsetDateTime refundRequestedAt;
    private OffsetDateTime refundedAt;
    private OffsetDateTime createdAt;
    private OffsetDateTime updatedAt;
    private boolean hasStockExportRequests;

    public static CancellationRequestResponse fromEntity(OrderCancellationRequest r, boolean hasStockExports) {
        CancellationRequestResponse dto = new CancellationRequestResponse();
        dto.id = r.getId();
        if (r.getOrder() != null) {
            dto.orderId = r.getOrder().getId();
            dto.orderCode = r.getOrder().getOrderCode();
            dto.orderTotalAmount = r.getOrder().getTotalAmount();
            dto.customerName = r.getOrder().getCustomerName();
        }
        if (r.getRequestedBy() != null) {
            dto.requestedById = r.getRequestedBy().getId();
            dto.requestedByName = r.getRequestedBy().getFullName();
        }
        if (r.getHandledBy() != null) {
            dto.handledById = r.getHandledBy().getId();
            dto.handledByName = r.getHandledBy().getFullName();
        }
        dto.source = r.getSource();
        dto.status = r.getStatus();
        dto.reason = r.getReason();
        dto.decisionNote = r.getDecisionNote();
        dto.stockResolution = r.getStockResolution();
        dto.refundAmount = r.getRefundAmount();
        dto.refundMethod = r.getRefundMethod();
        dto.refundRequestId = r.getRefundRequestId();
        dto.refundReference = r.getRefundReference();
        dto.refundRequestedAt = r.getRefundRequestedAt();
        dto.refundedAt = r.getRefundedAt();
        dto.createdAt = r.getCreatedAt();
        dto.updatedAt = r.getUpdatedAt();
        dto.hasStockExportRequests = hasStockExports;
        return dto;
    }

    public static CancellationRequestResponse fromDirectPendingCancel(
            OrderResponse cancelledOrder,
            com.banquethub.modules.users.entity.User admin,
            String reason
    ) {
        CancellationRequestResponse dto = new CancellationRequestResponse();
        if (cancelledOrder != null) {
            dto.orderId = cancelledOrder.getId();
            dto.orderCode = cancelledOrder.getOrderCode();
            dto.orderTotalAmount = cancelledOrder.getTotalAmount();
            dto.customerName = cancelledOrder.getCustomerName();
            dto.createdAt = cancelledOrder.getCancelledAt();
            dto.updatedAt = cancelledOrder.getCancelledAt();
        }
        if (admin != null) {
            dto.requestedById = admin.getId();
            dto.requestedByName = admin.getFullName();
            dto.handledById = admin.getId();
            dto.handledByName = admin.getFullName();
        }
        dto.source = CancellationSource.ADMIN;
        dto.status = CancellationRequestStatus.REFUNDED;
        dto.reason = reason != null ? reason.trim() : null;
        dto.refundAmount = BigDecimal.ZERO;
        dto.hasStockExportRequests = false;
        return dto;
    }

    public Long getId() { return id; }
    public Long getOrderId() { return orderId; }
    public String getOrderCode() { return orderCode; }
    public BigDecimal getOrderTotalAmount() { return orderTotalAmount; }
    public String getCustomerName() { return customerName; }
    public Long getRequestedById() { return requestedById; }
    public String getRequestedByName() { return requestedByName; }
    public Long getHandledById() { return handledById; }
    public String getHandledByName() { return handledByName; }
    public CancellationSource getSource() { return source; }
    public CancellationRequestStatus getStatus() { return status; }
    public String getReason() { return reason; }
    public String getDecisionNote() { return decisionNote; }
    public StockResolution getStockResolution() { return stockResolution; }
    public BigDecimal getRefundAmount() { return refundAmount; }
    public RefundMethod getRefundMethod() { return refundMethod; }
    public String getRefundRequestId() { return refundRequestId; }
    public String getRefundReference() { return refundReference; }
    public OffsetDateTime getRefundRequestedAt() { return refundRequestedAt; }
    public OffsetDateTime getRefundedAt() { return refundedAt; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public boolean isHasStockExportRequests() { return hasStockExportRequests; }
}
