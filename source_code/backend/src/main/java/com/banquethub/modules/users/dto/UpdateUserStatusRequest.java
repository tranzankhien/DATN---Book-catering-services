package com.banquethub.modules.users.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;

public class UpdateUserStatusRequest {

    @NotNull(message = "Trạng thái kích hoạt (active) là bắt buộc")
    private Boolean active;

    @Size(max = 500, message = "Lý do không vượt quá 500 ký tự")
    private String reason;

    private OffsetDateTime scheduledUnlockAt;

    public UpdateUserStatusRequest() {
    }

    public UpdateUserStatusRequest(Boolean active, String reason) {
        this.active = active;
        this.reason = reason;
    }

    public Boolean getActive() {
        return active;
    }

    public void setActive(Boolean active) {
        this.active = active;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public OffsetDateTime getScheduledUnlockAt() {
        return scheduledUnlockAt;
    }

    public void setScheduledUnlockAt(OffsetDateTime scheduledUnlockAt) {
        this.scheduledUnlockAt = scheduledUnlockAt;
    }
}
