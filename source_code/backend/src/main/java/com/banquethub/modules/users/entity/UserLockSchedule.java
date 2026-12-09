package com.banquethub.modules.users.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "user_lock_schedules")
public class UserLockSchedule {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false)
    private Long userId;

    @Enumerated(EnumType.STRING)
    @Column(name = "action_type", nullable = false, length = 40)
    private UserLockScheduleActionType actionType;

    @Column(name = "scheduled_lock_at")
    private OffsetDateTime scheduledLockAt;

    @Column(name = "scheduled_unlock_at")
    private OffsetDateTime scheduledUnlockAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private UserLockScheduleStatus status = UserLockScheduleStatus.PENDING;

    @Column(name = "reason", length = 500)
    private String reason;

    @Column(name = "created_by_id")
    private Long createdById;

    @Column(name = "created_by_name", length = 120)
    private String createdByName;

    @Column(name = "executed_lock_at")
    private OffsetDateTime executedLockAt;

    @Column(name = "executed_unlock_at")
    private OffsetDateTime executedUnlockAt;

    @Column(name = "cancelled_at")
    private OffsetDateTime cancelledAt;

    @Column(name = "cancelled_by_id")
    private Long cancelledById;

    @Column(name = "cancel_reason", length = 500)
    private String cancelReason;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        if (this.createdAt == null) {
            this.createdAt = now;
        }
        this.updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = OffsetDateTime.now(VN_ZONE);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public Long getUserId() {
        return userId;
    }

    public void setUserId(Long userId) {
        this.userId = userId;
    }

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

    public UserLockScheduleStatus getStatus() {
        return status;
    }

    public void setStatus(UserLockScheduleStatus status) {
        this.status = status;
    }

    public String getReason() {
        return reason;
    }

    public void setReason(String reason) {
        this.reason = reason;
    }

    public Long getCreatedById() {
        return createdById;
    }

    public void setCreatedById(Long createdById) {
        this.createdById = createdById;
    }

    public String getCreatedByName() {
        return createdByName;
    }

    public void setCreatedByName(String createdByName) {
        this.createdByName = createdByName;
    }

    public OffsetDateTime getExecutedLockAt() {
        return executedLockAt;
    }

    public void setExecutedLockAt(OffsetDateTime executedLockAt) {
        this.executedLockAt = executedLockAt;
    }

    public OffsetDateTime getExecutedUnlockAt() {
        return executedUnlockAt;
    }

    public void setExecutedUnlockAt(OffsetDateTime executedUnlockAt) {
        this.executedUnlockAt = executedUnlockAt;
    }

    public OffsetDateTime getCancelledAt() {
        return cancelledAt;
    }

    public void setCancelledAt(OffsetDateTime cancelledAt) {
        this.cancelledAt = cancelledAt;
    }

    public Long getCancelledById() {
        return cancelledById;
    }

    public void setCancelledById(Long cancelledById) {
        this.cancelledById = cancelledById;
    }

    public String getCancelReason() {
        return cancelReason;
    }

    public void setCancelReason(String cancelReason) {
        this.cancelReason = cancelReason;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(OffsetDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
