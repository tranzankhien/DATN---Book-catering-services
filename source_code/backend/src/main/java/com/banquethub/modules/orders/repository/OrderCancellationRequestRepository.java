package com.banquethub.modules.orders.repository;

import com.banquethub.modules.orders.entity.CancellationRequestStatus;
import com.banquethub.modules.orders.entity.OrderCancellationRequest;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderCancellationRequestRepository extends JpaRepository<OrderCancellationRequest, Long> {

    @Query("SELECT r FROM OrderCancellationRequest r LEFT JOIN FETCH r.requestedBy LEFT JOIN FETCH r.handledBy WHERE r.order.id = :orderId ORDER BY r.createdAt DESC, r.id DESC")
    List<OrderCancellationRequest> findByOrderIdOrderByCreatedAtDesc(@Param("orderId") Long orderId);

    boolean existsByOrderIdAndStatusIn(Long orderId, Collection<CancellationRequestStatus> statuses);

    Optional<OrderCancellationRequest> findFirstByOrderIdAndStatusOrderByCreatedAtDesc(Long orderId, CancellationRequestStatus status);

    @Query("SELECT r FROM OrderCancellationRequest r WHERE r.order.id IN :orderIds AND r.status IN :statuses ORDER BY r.createdAt DESC, r.id DESC")
    List<OrderCancellationRequest> findByOrderIdInAndStatusIn(
            @Param("orderIds") Collection<Long> orderIds,
            @Param("statuses") Collection<CancellationRequestStatus> statuses
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM OrderCancellationRequest r WHERE r.id = :id")
    Optional<OrderCancellationRequest> findByIdForUpdate(@Param("id") Long id);

    @Query(value = """
            SELECT r FROM OrderCancellationRequest r
            JOIN FETCH r.order o
            LEFT JOIN FETCH r.requestedBy
            LEFT JOIN FETCH r.handledBy
            WHERE (:status IS NULL OR r.status = :status)
            ORDER BY CASE r.status
                WHEN com.banquethub.modules.orders.entity.CancellationRequestStatus.PENDING_REVIEW THEN 0
                WHEN com.banquethub.modules.orders.entity.CancellationRequestStatus.APPROVED_REFUND_PENDING THEN 1
                ELSE 2 END, r.createdAt DESC, r.id DESC
            """,
            countQuery = """
            SELECT COUNT(r) FROM OrderCancellationRequest r
            WHERE (:status IS NULL OR r.status = :status)
            """)
    Page<OrderCancellationRequest> searchAdmin(@Param("status") CancellationRequestStatus status, Pageable pageable);
}
