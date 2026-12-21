package com.banquethub.modules.orders.repository;

import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.orders.entity.OrderStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.Lock;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long>, JpaSpecificationExecutor<Order> {

    Optional<Order> findByOrderCodeIgnoreCase(String orderCode);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT o FROM Order o WHERE o.id = :id")
    Optional<Order> findByIdForUpdate(@Param("id") Long id);

    boolean existsByOrderCodeIgnoreCase(String orderCode);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"items", "items.dish"})
    Optional<Order> findByIdempotencyKey(String idempotencyKey);

    @Query(value = "SELECT nextval('order_code_seq')", nativeQuery = true)
    Long getNextOrderCodeSeq();

    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);

    List<Order> findTop5ByUserIdOrderByCreatedAtDesc(Long userId);

    boolean existsByUserId(Long userId);

    long countByUserId(Long userId);

    List<Order> findByOrderStatusAndPaymentExpiresAtBefore(OrderStatus status, OffsetDateTime time);

    @Query("select o.id from Order o where o.orderStatus=:status and o.paymentStatus=com.banquethub.modules.orders.entity.PaymentStatus.UNPAID and o.paymentExpiresAt<:time order by o.id")
    List<Long> findExpiryCandidateIds(@Param("status") OrderStatus status, @Param("time") OffsetDateTime time);

    @Query("SELECT o FROM Order o WHERE " +
           "(:userId IS NULL OR o.user.id = :userId) " +
           "AND (:status IS NULL OR o.orderStatus = :status) " +
           "ORDER BY o.createdAt DESC")
    Page<Order> findUserOrders(
            @Param("userId") Long userId,
            @Param("status") OrderStatus status,
            Pageable pageable
    );

    @Query("SELECT COUNT(o) FROM Order o WHERE " +
           "o.eventDateTime >= :start AND o.eventDateTime < :end " +
           "AND o.orderStatus IN :statuses " +
           "AND (o.orderStatus <> com.banquethub.modules.orders.entity.OrderStatus.PENDING_PAYMENT OR o.paymentExpiresAt > :now)")
    long countActiveOrdersInWindow(
            @Param("start") OffsetDateTime start,
            @Param("end") OffsetDateTime end,
            @Param("statuses") Collection<OrderStatus> statuses,
            @Param("now") OffsetDateTime now
    );
}
