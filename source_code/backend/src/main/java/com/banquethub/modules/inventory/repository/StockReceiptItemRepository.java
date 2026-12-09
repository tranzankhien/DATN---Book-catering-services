package com.banquethub.modules.inventory.repository;

import com.banquethub.modules.inventory.entity.StockReceiptItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.Collection;
import java.util.List;

public interface StockReceiptItemRepository extends JpaRepository<StockReceiptItem, Long> {

    List<StockReceiptItem> findByReceiptIdOrderByLineNoAsc(Long receiptId);

    boolean existsByIngredientId(Long ingredientId);

    @Query("SELECT sri.ingredient.id, COALESCE(SUM(sri.quantity), 0) " +
           "FROM StockReceiptItem sri " +
           "JOIN sri.receipt r " +
           "WHERE r.status = 'DRAFT' " +
           "AND COALESCE(r.plannedReceiptDate, r.receiptDate) >= :weekStart " +
           "AND COALESCE(r.plannedReceiptDate, r.receiptDate) <= :weekEnd " +
           "AND sri.ingredient.id IN :ingredientIds " +
           "GROUP BY sri.ingredient.id")
    List<Object[]> getPlannedDraftQuantitiesForWeek(
            @Param("ingredientIds") Collection<Long> ingredientIds,
            @Param("weekStart") LocalDate weekStart,
            @Param("weekEnd") LocalDate weekEnd
    );
}

