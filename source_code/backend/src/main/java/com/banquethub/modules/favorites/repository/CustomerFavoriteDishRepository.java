package com.banquethub.modules.favorites.repository;

import com.banquethub.modules.favorites.entity.CustomerFavoriteDish;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CustomerFavoriteDishRepository extends JpaRepository<CustomerFavoriteDish, Long> {

    @Query("""
            SELECT f FROM CustomerFavoriteDish f
            JOIN FETCH f.dish d
            JOIN FETCH d.category
            WHERE f.user.id = :userId
            ORDER BY f.createdAt DESC, f.id DESC
            """)
    List<CustomerFavoriteDish> findAllWithDishByUserId(@Param("userId") Long userId);

    @Query("""
            SELECT f.dish.id FROM CustomerFavoriteDish f
            WHERE f.user.id = :userId
            ORDER BY f.createdAt DESC, f.id DESC
            """)
    List<Long> findDishIdsByUserId(@Param("userId") Long userId);

    Optional<CustomerFavoriteDish> findByUserIdAndDishId(Long userId, Long dishId);

    boolean existsByUserIdAndDishId(Long userId, Long dishId);

    long countByUserId(Long userId);

    @Modifying
    @Query("DELETE FROM CustomerFavoriteDish f WHERE f.user.id = :userId AND f.dish.id = :dishId")
    int deleteByUserIdAndDishId(@Param("userId") Long userId, @Param("dishId") Long dishId);
}
