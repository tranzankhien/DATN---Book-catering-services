package com.banquethub.modules.inventory.repository;

import com.banquethub.modules.inventory.entity.StockAdjustment;
import com.banquethub.modules.inventory.entity.StockAdjustmentApprovalStatus;
import com.banquethub.modules.inventory.entity.StockAdjustmentCategory;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface StockAdjustmentRepository extends JpaRepository<StockAdjustment, Long> {

    @Query(value = "SELECT nextval('stock_adjustment_code_seq')", nativeQuery = true)
    Long getNextAdjustmentCodeSeq();

    List<StockAdjustment> findByIngredientIdOrderByCreatedAtDesc(Long ingredientId);

    boolean existsByIngredientId(Long ingredientId);

    long countByApprovalStatus(StockAdjustmentApprovalStatus approvalStatus);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT sa FROM StockAdjustment sa JOIN FETCH sa.ingredient WHERE sa.id = :id")
    Optional<StockAdjustment> findByIdForUpdate(@Param("id") Long id);

    @Query("""
            SELECT sa FROM StockAdjustment sa
            JOIN FETCH sa.ingredient ing
            WHERE (:category IS NULL OR sa.adjustmentCategory = :category)
              AND (:approvalStatus IS NULL OR sa.approvalStatus = :approvalStatus)
              AND (:ingredientId IS NULL OR ing.id = :ingredientId)
            ORDER BY sa.createdAt DESC, sa.id DESC
            """)
    List<StockAdjustment> searchAdjustments(
            @Param("category") StockAdjustmentCategory category,
            @Param("approvalStatus") StockAdjustmentApprovalStatus approvalStatus,
            @Param("ingredientId") Long ingredientId
    );
}
