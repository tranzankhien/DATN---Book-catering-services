package com.banquethub.modules.users.service;

import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.entity.UserLockSchedule;
import com.banquethub.modules.users.entity.UserLockScheduleActionType;
import com.banquethub.modules.users.entity.UserLockScheduleStatus;
import com.banquethub.modules.users.repository.UserLockScheduleRepository;
import com.banquethub.modules.users.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Component
public class UserLockScheduleScheduler {

    private static final Logger log = LoggerFactory.getLogger(UserLockScheduleScheduler.class);
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final UserLockScheduleRepository scheduleRepository;
    private final UserRepository userRepository;
    private final TransactionTemplate transactionTemplate;

    public UserLockScheduleScheduler(
            UserLockScheduleRepository scheduleRepository,
            UserRepository userRepository,
            PlatformTransactionManager transactionManager
    ) {
        this.scheduleRepository = scheduleRepository;
        this.userRepository = userRepository;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Scheduled(fixedDelayString = "${app.user-lock.poll-delay-ms:30000}")
    public void processDueSchedules() {
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        List<Long> dueIds = scheduleRepository.findDueScheduleIds(now);
        for (Long scheduleId : dueIds) {
            try {
                transactionTemplate.executeWithoutResult(status -> processSingleSchedule(scheduleId, OffsetDateTime.now(VN_ZONE)));
            } catch (Exception ex) {
                log.error("Failed processing user lock schedule id={}: {}", scheduleId, ex.getMessage(), ex);
            }
        }
    }

    private void processSingleSchedule(Long scheduleId, OffsetDateTime now) {
        UserLockSchedule schedule = scheduleRepository.findByIdForUpdate(scheduleId).orElse(null);
        if (schedule == null) {
            return;
        }
        if (schedule.getStatus() != UserLockScheduleStatus.PENDING
                && schedule.getStatus() != UserLockScheduleStatus.LOCKED_WAITING_UNLOCK) {
            return;
        }

        User user = userRepository.findByIdForUpdate(schedule.getUserId()).orElse(null);
        if (user == null) {
            schedule.setStatus(UserLockScheduleStatus.CANCELLED);
            schedule.setCancelledAt(now);
            schedule.setCancelReason("Tài khoản không còn tồn tại");
            scheduleRepository.save(schedule);
            return;
        }

        if (schedule.getStatus() == UserLockScheduleStatus.PENDING
                && schedule.getActionType() == UserLockScheduleActionType.LOCK_AND_OPTIONAL_UNLOCK
                && schedule.getScheduledLockAt() != null
                && !schedule.getScheduledLockAt().isAfter(now)) {

            if (user.getRole() == Role.ROLE_ADMIN && user.isActive()) {
                long activeAdmins = userRepository.countByRoleAndActiveTrue(Role.ROLE_ADMIN);
                if (activeAdmins <= 1) {
                    schedule.setStatus(UserLockScheduleStatus.CANCELLED);
                    schedule.setCancelledAt(now);
                    schedule.setCancelReason("Hủy tự động để bảo vệ quản trị viên cuối cùng");
                    scheduleRepository.save(schedule);
                    log.warn("Auto-cancelled lock schedule id={} because user id={} is the last active admin",
                            scheduleId, user.getId());
                    return;
                }
            }

            user.setActive(false);
            user.setLockReason(schedule.getReason());
            user.setLockedAt(now);
            user.setLockedBy(schedule.getCreatedById());
            userRepository.save(user);

            schedule.setExecutedLockAt(now);
            if (schedule.getScheduledUnlockAt() != null && schedule.getScheduledUnlockAt().isAfter(now)) {
                schedule.setStatus(UserLockScheduleStatus.LOCKED_WAITING_UNLOCK);
                scheduleRepository.save(schedule);
                return;
            }
            if (schedule.getScheduledUnlockAt() == null) {
                schedule.setStatus(UserLockScheduleStatus.EXECUTED);
                scheduleRepository.save(schedule);
                return;
            }
            // If both scheduledLockAt and scheduledUnlockAt are already <= now, fall through to unlock
            schedule.setStatus(UserLockScheduleStatus.LOCKED_WAITING_UNLOCK);
        }

        boolean readyToUnlock = (schedule.getStatus() == UserLockScheduleStatus.LOCKED_WAITING_UNLOCK
                || (schedule.getStatus() == UserLockScheduleStatus.PENDING
                && schedule.getActionType() == UserLockScheduleActionType.UNLOCK_ONLY))
                && schedule.getScheduledUnlockAt() != null
                && !schedule.getScheduledUnlockAt().isAfter(now);

        if (readyToUnlock) {
            user.setActive(true);
            user.setLockReason(null);
            user.setLockedAt(null);
            user.setLockedBy(null);
            userRepository.save(user);

            schedule.setExecutedUnlockAt(now);
            schedule.setStatus(UserLockScheduleStatus.EXECUTED);
            scheduleRepository.save(schedule);
        }
    }
}
