package com.banquethub.modules.orders.dto;

import jakarta.validation.constraints.Size;

public class CancelOrderRequest {

    @Size(max = 500, message = "Lý do hủy đơn không vượt quá 500 ký tự.")
    private String reason;

    public CancelOrderRequest() {}

    public CancelOrderRequest(String reason) {
        this.reason = reason;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
