package com.banquethub.modules.users.dto;

import com.banquethub.modules.users.entity.UserLockScheduleActionType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.OffsetDateTime;

public class CreateUserLockScheduleRequest {

    @NotNull(message = "Loại lịch khóa/mở khóa là bắt buộc")
    private UserLockScheduleActionType actionType;

    private OffsetDateTime scheduledLockAt;

    private OffsetDateTime scheduledUnlockAt;

    @Size(max = 500, message = "Lý do không vượt quá 500 ký tự")
    private String reason;

    public UserLockScheduleActionType getActionType() {
        return actionType;
    }

    public void setActionType(UserLockScheduleActionType actionType) {
        this.actionType = actionType;
    }

    public OffsetDateTime getScheduledLockAt() {
        return scheduledLockAt;
    }

    public void setScheduledLockAt(OffsetDateTime scheduledLockAt) {
        this.scheduledLockAt = scheduledLockAt;
    }

    public OffsetDateTime getScheduledUnlockAt() {
        return scheduledUnlockAt;
    }

    public void setScheduledUnlockAt(OffsetDateTime scheduledUnlockAt) {
        this.scheduledUnlockAt = scheduledUnlockAt;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }
}
