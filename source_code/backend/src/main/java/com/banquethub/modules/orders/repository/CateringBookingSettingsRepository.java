package com.banquethub.modules.orders.repository;

import com.banquethub.modules.orders.entity.CateringBookingSettings;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;

import java.util.Optional;

public interface CateringBookingSettingsRepository extends JpaRepository<CateringBookingSettings, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT s FROM CateringBookingSettings s WHERE s.id = 1")
    Optional<CateringBookingSettings> findSingletonForUpdate();
}
