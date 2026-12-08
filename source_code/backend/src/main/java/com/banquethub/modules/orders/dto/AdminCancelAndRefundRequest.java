package com.banquethub.modules.orders.dto;

import com.banquethub.modules.orders.entity.RefundMethod;
import com.banquethub.modules.orders.entity.StockResolution;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;

public class AdminCancelAndRefundRequest {
    @NotBlank(message = "Vui lòng nhập lý do hủy đơn.")
    @Size(min = 5, max = 500, message = "Lý do hủy đơn phải từ 5 đến 500 ký tự.")
    private String reason;

    @Size(max = 500, message = "Ghi chú không vượt quá 500 ký tự.")
    private String decisionNote;

    private StockResolution stockResolution = StockResolution.RESTOCK_INGREDIENTS;

    @DecimalMin(value = "0", message = "Số tiền hoàn không được âm.")
    private BigDecimal refundAmount;

    private boolean refundNow = true;
    private RefundMethod refundMethod = RefundMethod.BANK_TRANSFER;

    @Size(max = 100, message = "Mã tham chiếu hoàn tiền không vượt quá 100 ký tự.")
    private String refundReference;

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public String getDecisionNote() { return decisionNote; }
    public void setDecisionNote(String decisionNote) { this.decisionNote = decisionNote; }
    public StockResolution getStockResolution() { return stockResolution; }
    public void setStockResolution(StockResolution stockResolution) { this.stockResolution = stockResolution; }
    public BigDecimal getRefundAmount() { return refundAmount; }
    public void setRefundAmount(BigDecimal refundAmount) { this.refundAmount = refundAmount; }
    public boolean isRefundNow() { return refundNow; }
    public void setRefundNow(boolean refundNow) { this.refundNow = refundNow; }
    public RefundMethod getRefundMethod() { return refundMethod; }
    public void setRefundMethod(RefundMethod refundMethod) { this.refundMethod = refundMethod; }
    public String getRefundReference() { return refundReference; }
    public void setRefundReference(String refundReference) { this.refundReference = refundReference; }
}
