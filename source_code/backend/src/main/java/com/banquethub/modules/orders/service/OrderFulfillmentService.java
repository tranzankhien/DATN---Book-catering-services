package com.banquethub.modules.orders.service;

import com.banquethub.common.exception.*;
import com.banquethub.modules.orders.dto.OrderResponse;
import com.banquethub.modules.orders.entity.*;
import com.banquethub.modules.orders.repository.OrderCancellationRequestRepository;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.banquethub.modules.notifications.service.EmailOutboxService;
import com.banquethub.modules.inventory.entity.StockExportRequestStatus;
import com.banquethub.modules.inventory.repository.StockExportRequestRepository;
import com.banquethub.modules.reservations.entity.ReservationStatus;
import com.banquethub.modules.reservations.repository.StockReservationRepository;
import com.banquethub.modules.users.entity.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class OrderFulfillmentService {
    private final OrderRepository orders;
    private final EmailOutboxService emails;
    private final OrderCancellationRequestRepository cancellationRequests;
    private final StockReservationRepository stockReservations;
    private final StockExportRequestRepository stockExportRequests;

    public OrderFulfillmentService(OrderRepository orders, EmailOutboxService emails,
                                   OrderCancellationRequestRepository cancellationRequests,
                                   StockReservationRepository stockReservations,
                                   StockExportRequestRepository stockExportRequests) {
        this.orders = orders;
        this.emails = emails;
        this.cancellationRequests = cancellationRequests;
        this.stockReservations = stockReservations;
        this.stockExportRequests = stockExportRequests;
    }

    @Transactional
    public OrderResponse transition(long id, OrderStatus target, User actor) {
        if (actor == null || (actor.getRole() != Role.ROLE_ADMIN && actor.getRole() != Role.ROLE_EMPLOYEE))
            throw new BusinessValidationException("Bạn không có quyền cập nhật tiến độ đơn tiệc.");
        Order order = orders.findByIdForUpdate(id).orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn tiệc."));
        if (cancellationRequests.existsByOrderIdAndStatusIn(order.getId(),
                List.of(CancellationRequestStatus.PENDING_REVIEW, CancellationRequestStatus.APPROVED_REFUND_PENDING))) {
            throw new BusinessValidationException("Đơn tiệc đang có yêu cầu hủy chờ duyệt hoặc chờ hoàn tiền, tạm khóa cập nhật tiến độ.");
        }
        OrderStatus previous = order.getOrderStatus();
        if(order.getPaymentStatus()!=PaymentStatus.PAID ||
                !((previous==OrderStatus.PAID && target==OrderStatus.PREPARING) ||
                  (previous==OrderStatus.PREPARING && target==OrderStatus.COMPLETED)))
            throw new BusinessValidationException("Chỉ được chuyển đơn đã thanh toán từ PAID → PREPARING → COMPLETED.");
        if (target == OrderStatus.PREPARING) {
            stockReservations.findByOrderId(order.getId()).ifPresent(res -> {
                if (res.getStatus() == ReservationStatus.WEEKLY_COMMITTED) {
                    throw new BusinessValidationException(
                            "Đơn tiệc giữ chỗ theo tuần chưa hoàn tất xuất kho nguyên liệu. Vui lòng hoàn thành phiếu xuất kho trước khi chuyển sang Đang chuẩn bị."
                    );
                }
            });
            if (stockExportRequests.existsByOrderIdAndStatusIn(
                    order.getId(),
                    List.of(StockExportRequestStatus.PENDING, StockExportRequestStatus.IN_PROGRESS))) {
                throw new BusinessValidationException(
                        "Đơn tiệc đang có phiếu yêu cầu xuất kho chưa hoàn tất. Vui lòng hoàn thành xuất kho trước khi chuyển sang Đang chuẩn bị."
                );
            }
        }
        order.setOrderStatus(target);
        order.addStatusHistory(new OrderStatusHistory(order,previous,target,actor,actor.getFullName(),
                target==OrderStatus.PREPARING ? "Nhân viên bắt đầu chuẩn bị tiệc" : "Đã hoàn thành phục vụ tiệc"));
        orders.saveAndFlush(order);
        emails.enqueue(order,target==OrderStatus.PREPARING ? "ORDER_PREPARING" : "ORDER_COMPLETED");
        return OrderResponse.fromEntity(order);
    }
}
