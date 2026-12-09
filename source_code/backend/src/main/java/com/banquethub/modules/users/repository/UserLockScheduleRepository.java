package com.banquethub.modules.users.repository;

import com.banquethub.modules.users.entity.UserLockSchedule;
import com.banquethub.modules.users.entity.UserLockScheduleStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface UserLockScheduleRepository extends JpaRepository<UserLockSchedule, Long> {

    List<UserLockSchedule> findByUserIdOrderByCreatedAtDesc(Long userId);

    Optional<UserLockSchedule> findFirstByUserIdAndStatusInOrderByCreatedAtDesc(
            Long userId,
            Collection<UserLockScheduleStatus> statuses
    );

    List<UserLockSchedule> findByUserIdInAndStatusIn(
            Collection<Long> userIds,
            Collection<UserLockScheduleStatus> statuses
    );

    @Query("""
            SELECT s.id FROM UserLockSchedule s
            WHERE (s.status = com.banquethub.modules.users.entity.UserLockScheduleStatus.PENDING
                   AND ((s.actionType = com.banquethub.modules.users.entity.UserLockScheduleActionType.LOCK_AND_OPTIONAL_UNLOCK AND s.scheduledLockAt <= :now)
                        OR (s.actionType = com.banquethub.modules.users.entity.UserLockScheduleActionType.UNLOCK_ONLY AND s.scheduledUnlockAt <= :now)))
               OR (s.status = com.banquethub.modules.users.entity.UserLockScheduleStatus.LOCKED_WAITING_UNLOCK
                   AND s.scheduledUnlockAt IS NOT NULL AND s.scheduledUnlockAt <= :now)
            ORDER BY s.id ASC
            """)
    List<Long> findDueScheduleIds(@Param("now") OffsetDateTime now);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM UserLockSchedule s WHERE s.id = :id")
    Optional<UserLockSchedule> findByIdForUpdate(@Param("id") Long id);
}
