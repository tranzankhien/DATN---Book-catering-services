package com.banquethub.modules.reservations.service;

import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.orders.entity.OrderStatus;
import com.banquethub.modules.orders.entity.OrderStatusHistory;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.banquethub.modules.orders.repository.OrderStatusHistoryRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

@Component
public class ReservationExpiryScheduler {

    private static final Logger log = LoggerFactory.getLogger(ReservationExpiryScheduler.class);
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final OrderRepository orderRepository;
    private final OrderStatusHistoryRepository statusHistoryRepository;
    private final StockReservationService reservationService;
    private final com.banquethub.modules.vouchers.service.VoucherService voucherService;
    private final org.springframework.jdbc.core.JdbcTemplate jdbc;
    private final TransactionTemplate transactionTemplate;

    public ReservationExpiryScheduler(
            OrderRepository orderRepository,
            OrderStatusHistoryRepository statusHistoryRepository,
            StockReservationService reservationService,
            com.banquethub.modules.vouchers.service.VoucherService voucherService,
            org.springframework.jdbc.core.JdbcTemplate jdbc,
            PlatformTransactionManager transactionManager
    ) {
        this.orderRepository = orderRepository;
        this.statusHistoryRepository = statusHistoryRepository;
        this.reservationService = reservationService;
        this.voucherService = voucherService;
        this.jdbc = jdbc;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Scheduled(fixedDelay = 60000) // Every 1 minute
    public void cleanupExpiredReservations() {
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        List<Long> expiredOrders = orderRepository.findExpiryCandidateIds(
                OrderStatus.PENDING_PAYMENT, now
        );

        if (expiredOrders.isEmpty()) {
            return;
        }

        log.info("Phát hiện {} đơn hàng quá hạn thanh toán 15 phút. Tiến hành giải phóng giữ kho...", expiredOrders.size());
        for (Long candidate : expiredOrders) {
            try {
                transactionTemplate.executeWithoutResult(status -> {
                    java.util.Optional<Order> lockedOpt = orderRepository.findByIdForUpdate(candidate);
                    if (lockedOpt.isEmpty()) {
                        return;
                    }
                    Order order = lockedOpt.get();
                    if (order.getOrderStatus() != OrderStatus.PENDING_PAYMENT
                            || order.getPaymentStatus() != com.banquethub.modules.orders.entity.PaymentStatus.UNPAID
                            || !order.getPaymentExpiresAt().isBefore(now)) {
                        return;
                    }
                    Boolean hasReviewOrSettledTx = jdbc.queryForObject(
                            "SELECT EXISTS (SELECT 1 FROM payment_transactions WHERE order_id = ? AND status IN ('REVIEW_REQUIRED', 'SUCCESS'))",
                            Boolean.class,
                            order.getId()
                    );
                    if (Boolean.TRUE.equals(hasReviewOrSettledTx)) {
                        return;
                    }

                    // Thứ tự cập nhật an toàn (LK-01): payment_transactions -> order -> stock_reservations -> vouchers
                    jdbc.update("UPDATE payment_transactions SET status='EXPIRED', updated_at=now() WHERE order_id=? AND status='PENDING'", order.getId());

                    order.setOrderStatus(OrderStatus.EXPIRED);
                    orderRepository.save(order);

                    OrderStatusHistory history = new OrderStatusHistory(
                            order,
                            OrderStatus.PENDING_PAYMENT,
                            OrderStatus.EXPIRED,
                            null,
                            "SYSTEM",
                            "Hết hạn thời gian giữ nguyên liệu và thanh toán tiệc (15 phút)"
                    );
                    statusHistoryRepository.save(history);

                    reservationService.expireReservationForOrder(order.getId());
                    voucherService.rollbackVoucherUsage(order);
                    log.info("Đã hủy và giải phóng tồn kho cho đơn hàng {} ({})", order.getOrderCode(), order.getId());
                });
            } catch (Exception ex) {
                log.warn("Lỗi khi giải phóng đơn quá hạn ID {}: {}", candidate, ex.getMessage());
            }
        }
    }
}
