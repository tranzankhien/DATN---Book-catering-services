package com.banquethub.modules.orders.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CreateCancellationRequest {
    @NotBlank(message = "Vui lòng nhập lý do hủy đơn.")
    @Size(min = 5, max = 500, message = "Lý do hủy đơn phải từ 5 đến 500 ký tự.")
    private String reason;

    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
}
