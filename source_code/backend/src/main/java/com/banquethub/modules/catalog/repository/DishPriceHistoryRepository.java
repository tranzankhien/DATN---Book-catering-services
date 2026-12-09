package com.banquethub.modules.catalog.repository;

import com.banquethub.modules.catalog.entity.DishPriceHistory;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface DishPriceHistoryRepository extends JpaRepository<DishPriceHistory, Long> {
    List<DishPriceHistory> findByDishIdOrderByChangedAtDescIdDesc(Long dishId);
}
