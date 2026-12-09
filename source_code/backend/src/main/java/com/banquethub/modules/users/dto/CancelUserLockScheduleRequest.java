package com.banquethub.modules.users.dto;

import jakarta.validation.constraints.Size;

public class CancelUserLockScheduleRequest {

    @Size(max = 500, message = "Lý do hủy lịch không vượt quá 500 ký tự")
    private String cancelReason;

    public String getCancelReason() {
        return cancelReason;
    }

    public void setCancelReason(String cancelReason) {
        this.cancelReason = cancelReason;
    }
}
