package com.banquethub.modules.reservations.repository;

import com.banquethub.modules.reservations.entity.ReservationStatus;
import com.banquethub.modules.reservations.entity.StockReservation;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface StockReservationRepository extends JpaRepository<StockReservation, Long> {

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"items", "items.ingredient"})
    Optional<StockReservation> findByOrderId(Long orderId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM StockReservation r WHERE r.order.id = :orderId")
    Optional<StockReservation> findByOrderIdForUpdate(@Param("orderId") Long orderId);

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths = {"items"})
    @Query("select r from StockReservation r where r.order.id=:id")
    Optional<StockReservation> findSnapshotByOrderId(@Param("id") Long id);

    List<StockReservation> findByStatusAndExpiresAtBefore(ReservationStatus status, OffsetDateTime time);

    @Query("SELECT COALESCE(SUM(sri.reservedQuantity), 0) FROM StockReservationItem sri " +
           "JOIN sri.reservation sr " +
           "WHERE sri.ingredient.id = :ingredientId " +
           "AND sr.status = 'ACTIVE' " +
           "AND sr.expiresAt > :now")
    BigDecimal getActiveReservedQuantity(@Param("ingredientId") Long ingredientId, @Param("now") OffsetDateTime now);

    @Query("SELECT COALESCE(SUM(sri.reservedQuantity), 0) FROM StockReservationItem sri " +
           "JOIN sri.reservation sr " +
           "WHERE sri.ingredient.id = :ingredientId " +
           "AND sr.status = 'ACTIVE' " +
           "AND sr.expiresAt > :now " +
           "AND sr.eventWeekStart <= :currentWeekStart")
    BigDecimal getPhysicalActiveReservedQuantity(
            @Param("ingredientId") Long ingredientId,
            @Param("currentWeekStart") LocalDate currentWeekStart,
            @Param("now") OffsetDateTime now
    );

    @Query(value = "SELECT COALESCE(SUM(GREATEST(sri.reserved_quantity - COALESCE(oic.qty, 0), 0)), 0) " +
                   "FROM stock_reservation_items sri " +
                   "JOIN stock_reservations sr ON sr.id = sri.reservation_id " +
                   "LEFT JOIN ( " +
                   "    SELECT order_id, ingredient_id, COALESCE(SUM(quantity_used), 0) AS qty " +
                   "    FROM order_ingredient_consumptions " +
                   "    WHERE restocked = FALSE " +
                   "    GROUP BY order_id, ingredient_id " +
                   ") oic ON oic.order_id = sr.order_id AND oic.ingredient_id = sri.ingredient_id " +
                   "WHERE sri.ingredient_id = :ingredientId " +
                   "  AND sr.event_week_start <= :currentWeekStart " +
                   "  AND (sr.status = 'WEEKLY_COMMITTED' OR (sr.status = 'ACTIVE' AND sr.expires_at > :now))",
           nativeQuery = true)
    BigDecimal getPhysicalProtectedReservedQuantity(
            @Param("ingredientId") Long ingredientId,
            @Param("currentWeekStart") LocalDate currentWeekStart,
            @Param("now") OffsetDateTime now
    );

    @Query(value = "SELECT sri.ingredient_id, COALESCE(SUM(GREATEST(sri.reserved_quantity - COALESCE(oic.qty, 0), 0)), 0) " +
                   "FROM stock_reservation_items sri " +
                   "JOIN stock_reservations sr ON sr.id = sri.reservation_id " +
                   "LEFT JOIN ( " +
                   "    SELECT order_id, ingredient_id, COALESCE(SUM(quantity_used), 0) AS qty " +
                   "    FROM order_ingredient_consumptions " +
                   "    WHERE restocked = FALSE " +
                   "    GROUP BY order_id, ingredient_id " +
                   ") oic ON oic.order_id = sr.order_id AND oic.ingredient_id = sri.ingredient_id " +
                   "WHERE sri.ingredient_id IN (:ingredientIds) " +
                   "  AND sr.event_week_start <= :currentWeekStart " +
                   "  AND sr.order_id <> :excludeOrderId " +
                   "  AND (sr.status = 'WEEKLY_COMMITTED' OR (sr.status = 'ACTIVE' AND sr.expires_at > :now)) " +
                   "GROUP BY sri.ingredient_id",
           nativeQuery = true)
    List<Object[]> getPhysicalProtectedReservedQuantitiesByIds(
            @Param("ingredientIds") Collection<Long> ingredientIds,
            @Param("currentWeekStart") LocalDate currentWeekStart,
            @Param("now") OffsetDateTime now,
            @Param("excludeOrderId") Long excludeOrderId
    );

    @Query("SELECT sri.ingredient.id, COALESCE(SUM(sri.reservedQuantity), 0) " +
           "FROM StockReservationItem sri " +
           "JOIN sri.reservation sr " +
           "WHERE sr.status = 'ACTIVE' " +
           "AND sr.expiresAt > :now " +
           "AND sri.ingredient.id IN :ingredientIds " +
           "GROUP BY sri.ingredient.id")
    List<Object[]> getActiveReservedQuantitiesByIds(
            @Param("ingredientIds") Collection<Long> ingredientIds,
            @Param("now") OffsetDateTime now
    );

    @Query("SELECT sri.ingredient.id, COALESCE(SUM(sri.reservedQuantity), 0) " +
           "FROM StockReservationItem sri " +
           "JOIN sri.reservation sr " +
           "WHERE sr.status = 'ACTIVE' " +
           "AND sr.expiresAt > :now " +
           "AND sr.eventWeekStart <= :currentWeekStart " +
           "AND sri.ingredient.id IN :ingredientIds " +
           "GROUP BY sri.ingredient.id")
    List<Object[]> getPhysicalActiveReservedQuantitiesByIds(
            @Param("ingredientIds") Collection<Long> ingredientIds,
            @Param("currentWeekStart") LocalDate currentWeekStart,
            @Param("now") OffsetDateTime now
    );

    @Query("SELECT sri.ingredient.id, COALESCE(SUM(sri.reservedQuantity), 0) " +
           "FROM StockReservationItem sri " +
           "JOIN sri.reservation sr " +
           "WHERE (sr.status = 'WEEKLY_COMMITTED' OR (sr.status = 'ACTIVE' AND sr.expiresAt > :now)) " +
           "AND sr.eventWeekStart = :weekStart " +
           "AND sri.ingredient.id IN :ingredientIds " +
           "GROUP BY sri.ingredient.id")
    List<Object[]> getWeekReservedQuantitiesByIds(
            @Param("ingredientIds") Collection<Long> ingredientIds,
            @Param("weekStart") LocalDate weekStart,
            @Param("now") OffsetDateTime now
    );

    @Query("SELECT sri.ingredient.id, COALESCE(SUM(sri.reservedQuantity), 0) " +
           "FROM StockReservationItem sri " +
           "JOIN sri.reservation sr " +
           "WHERE (sr.status = 'WEEKLY_COMMITTED' OR (sr.status = 'ACTIVE' AND sr.expiresAt > :now)) " +
           "AND sr.eventWeekStart > :currentWeekStart " +
           "AND sri.ingredient.id IN :ingredientIds " +
           "GROUP BY sri.ingredient.id")
    List<Object[]> getFutureWeeksReservedQuantitiesByIds(
            @Param("ingredientIds") Collection<Long> ingredientIds,
            @Param("currentWeekStart") LocalDate currentWeekStart,
            @Param("now") OffsetDateTime now
    );

    @Query("SELECT sri.ingredient.id, COALESCE(SUM(sri.reservedQuantity), 0) " +
           "FROM StockReservationItem sri " +
           "JOIN sri.reservation sr " +
           "WHERE sr.status = 'WEEKLY_COMMITTED' " +
           "AND sr.eventWeekStart <= :weekStart " +
           "AND sri.ingredient.id IN :ingredientIds " +
           "GROUP BY sri.ingredient.id")
    List<Object[]> getWeeklyCommittedQuantitiesByIds(
            @Param("ingredientIds") Collection<Long> ingredientIds,
            @Param("weekStart") LocalDate weekStart
    );

    @Query("SELECT sr FROM StockReservation sr " +
           "JOIN sr.order o " +
           "WHERE (:status IS NULL OR sr.status = :status) " +
           "AND (:weekStart IS NULL OR sr.eventWeekStart = :weekStart) " +
           "AND (:keyword IS NULL OR LOWER(o.orderCode) LIKE LOWER(CONCAT('%', :keyword, '%')) " +
           "OR LOWER(o.customerName) LIKE LOWER(CONCAT('%', :keyword, '%'))) " +
           "ORDER BY sr.createdAt DESC")
    Page<StockReservation> searchReservations(
            @Param("keyword") String keyword,
            @Param("status") ReservationStatus status,
            @Param("weekStart") LocalDate weekStart,
            Pageable pageable
    );

    default Page<StockReservation> searchReservations(
            String keyword,
            ReservationStatus status,
            Pageable pageable
    ) {
        return searchReservations(keyword, status, null, pageable);
    }
}
