package com.banquethub.modules.users.dto;

import com.banquethub.modules.users.entity.UserLockSchedule;
import com.banquethub.modules.users.entity.UserLockScheduleActionType;
import com.banquethub.modules.users.entity.UserLockScheduleStatus;

import java.time.OffsetDateTime;

public record UserLockScheduleResponse(
        Long id,
        Long userId,
        UserLockScheduleActionType actionType,
        OffsetDateTime scheduledLockAt,
        OffsetDateTime scheduledUnlockAt,
        UserLockScheduleStatus status,
        String reason,
        Long createdById,
        String createdByName,
        OffsetDateTime executedLockAt,
        OffsetDateTime executedUnlockAt,
        OffsetDateTime cancelledAt,
        Long cancelledById,
        String cancelReason,
        OffsetDateTime createdAt,
        OffsetDateTime updatedAt
) {
    public static UserLockScheduleResponse fromEntity(UserLockSchedule s) {
        return new UserLockScheduleResponse(
                s.getId(),
                s.getUserId(),
                s.getActionType(),
                s.getScheduledLockAt(),
                s.getScheduledUnlockAt(),
                s.getStatus(),
                s.getReason(),
                s.getCreatedById(),
                s.getCreatedByName(),
                s.getExecutedLockAt(),
                s.getExecutedUnlockAt(),
                s.getCancelledAt(),
                s.getCancelledById(),
                s.getCancelReason(),
                s.getCreatedAt(),
                s.getUpdatedAt()
        );
    }
}
