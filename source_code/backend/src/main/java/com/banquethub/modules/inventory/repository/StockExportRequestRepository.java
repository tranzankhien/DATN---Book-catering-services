package com.banquethub.modules.inventory.repository;

import com.banquethub.modules.inventory.entity.StockExportRequest;
import com.banquethub.modules.inventory.entity.StockExportRequestStatus;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface StockExportRequestRepository extends JpaRepository<StockExportRequest, Long> {

    @Query(value = "SELECT nextval('stock_export_request_code_seq')", nativeQuery = true)
    long getNextCodeSeq();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT r FROM StockExportRequest r WHERE r.id = :id")
    Optional<StockExportRequest> findByIdForUpdate(@Param("id") Long id);

    @Query("SELECT r.order.id FROM StockExportRequest r WHERE r.id = :id")
    Optional<Long> findOrderIdById(@Param("id") Long id);

    @Query("SELECT DISTINCT r FROM StockExportRequest r " +
           "LEFT JOIN FETCH r.items i " +
           "LEFT JOIN FETCH i.ingredient " +
           "WHERE (:status IS NULL OR r.status = :status) " +
           "ORDER BY r.createdAt DESC")
    List<StockExportRequest> findAllWithItems(@Param("status") StockExportRequestStatus status);

    @Query("SELECT r FROM StockExportRequest r " +
           "LEFT JOIN FETCH r.items i " +
           "LEFT JOIN FETCH i.ingredient " +
           "WHERE r.id = :id")
    Optional<StockExportRequest> findDetailById(@Param("id") Long id);

    List<StockExportRequest> findByOrderId(Long orderId);

    boolean existsByOrderIdAndStatusIn(Long orderId, Collection<StockExportRequestStatus> statuses);
}
