package com.banquethub.modules.orders.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class RejectCancellationRequest {
    @NotBlank(message = "Vui lòng nhập lý do từ chối yêu cầu hủy.")
    @Size(min = 3, max = 500, message = "Lý do từ chối phải từ 3 đến 500 ký tự.")
    private String decisionNote;

    public String getDecisionNote() { return decisionNote; }
    public void setDecisionNote(String decisionNote) { this.decisionNote = decisionNote; }
}
