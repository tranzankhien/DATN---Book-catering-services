package com.banquethub.modules.orders.dto;

import com.banquethub.modules.orders.entity.RefundMethod;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public class MarkRefundedRequest {
    @NotNull(message = "Vui lòng chọn hình thức hoàn tiền.")
    private RefundMethod refundMethod = RefundMethod.BANK_TRANSFER;

    @Size(max = 100, message = "Mã tham chiếu hoàn tiền không vượt quá 100 ký tự.")
    private String refundReference;

    @Size(max = 500, message = "Ghi chú không vượt quá 500 ký tự.")
    private String decisionNote;

    public RefundMethod getRefundMethod() { return refundMethod; }
    public void setRefundMethod(RefundMethod refundMethod) { this.refundMethod = refundMethod; }
    public String getRefundReference() { return refundReference; }
    public void setRefundReference(String refundReference) { this.refundReference = refundReference; }
    public String getDecisionNote() { return decisionNote; }
    public void setDecisionNote(String decisionNote) { this.decisionNote = decisionNote; }
}
