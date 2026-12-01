package com.banquethub.modules.savedmenus.repository;

import com.banquethub.modules.savedmenus.entity.CustomerSavedMenu;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CustomerSavedMenuRepository extends JpaRepository<CustomerSavedMenu, Long> {

    @EntityGraph(attributePaths = {"items", "items.dish", "items.dish.category"})
    List<CustomerSavedMenu> findByUserIdOrderByUpdatedAtDesc(Long userId);

    @EntityGraph(attributePaths = {"items", "items.dish", "items.dish.category"})
    Optional<CustomerSavedMenu> findWithItemsById(Long id);

    long countByUserId(Long userId);
}
