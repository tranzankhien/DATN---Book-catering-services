package com.banquethub.modules.vouchers.repository;

import com.banquethub.modules.vouchers.entity.VoucherUsage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface VoucherUsageRepository extends JpaRepository<VoucherUsage, Long> {
    long countByVoucherIdAndUserId(Long voucherId, Long userId);
    java.util.List<VoucherUsage> findByUserIdOrderByUsedAtDesc(Long userId);
    java.util.Optional<VoucherUsage> findByOrderId(Long orderId);
    void deleteByOrderId(Long orderId);
}
