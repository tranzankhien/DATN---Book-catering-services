package com.banquethub;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.modules.inventory.repository.StockExportRequestRepository;
import com.banquethub.modules.notifications.service.EmailOutboxService;
import com.banquethub.modules.orders.dto.OrderResponse;
import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.orders.entity.OrderStatus;
import com.banquethub.modules.orders.entity.PaymentStatus;
import com.banquethub.modules.orders.repository.OrderCancellationRequestRepository;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.banquethub.modules.orders.service.OrderFulfillmentService;
import com.banquethub.modules.reservations.repository.StockReservationRepository;
import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class OrderFulfillmentServiceDateUnitTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private OrderRepository orderRepository;
    private EmailOutboxService emailOutboxService;
    private OrderCancellationRequestRepository cancellationRequestRepository;
    private StockReservationRepository stockReservationRepository;
    private StockExportRequestRepository stockExportRequestRepository;
    private User adminActor;

    @BeforeEach
    void setUp() {
        orderRepository = mock(OrderRepository.class);
        emailOutboxService = mock(EmailOutboxService.class);
        cancellationRequestRepository = mock(OrderCancellationRequestRepository.class);
        stockReservationRepository = mock(StockReservationRepository.class);
        stockExportRequestRepository = mock(StockExportRequestRepository.class);

        when(cancellationRequestRepository.existsByOrderIdAndStatusIn(anyLong(), anyList())).thenReturn(false);
        when(stockReservationRepository.findByOrderId(anyLong())).thenReturn(Optional.empty());
        when(stockExportRequestRepository.existsByOrderIdAndStatusIn(anyLong(), anyList())).thenReturn(false);
        when(orderRepository.saveAndFlush(any(Order.class))).thenAnswer(inv -> inv.getArgument(0));

        adminActor = new User();
        adminActor.setId(1L);
        adminActor.setFullName("Quản trị viên");
        adminActor.setRole(Role.ROLE_ADMIN);
    }

    private Order buildOrder(OrderStatus status, OffsetDateTime eventDateTime) {
        Order order = new Order();
        order.setId(15L);
        order.setOrderCode("ORD-20261220-0015");
        order.setCustomerName("Trần Văn Khiên");
        order.setCustomerPhone("0912345678");
        order.setCustomerEmail("customer@banquethub.vn");
        order.setEventDateTime(eventDateTime);
        order.setSetupDateTime(eventDateTime.minusHours(3));
        order.setTableCount(10);
        order.setGuestsPerTable(6);
        order.setGuestCount(60);
        order.setTotalAmount(new BigDecimal("18500000"));
        order.setOrderStatus(status);
        order.setPaymentStatus(PaymentStatus.PAID);
        return order;
    }

    @Test
    @DisplayName("Blocks Admin from confirming COMPLETED when current Vietnam date is before banquet service date")
    void rejectsCompletingOrderBeforeServiceDate() {
        // Current time: 2026-12-22 14:45 (+07:00); Service date: 2026-12-23 08:30 (+07:00)
        Clock fixedNow = Clock.fixed(Instant.parse("2026-12-22T07:45:00Z"), VN_ZONE);
        OrderFulfillmentService service = new OrderFulfillmentService(
                orderRepository, emailOutboxService, cancellationRequestRepository,
                stockReservationRepository, stockExportRequestRepository, fixedNow
        );

        Order futureOrder = buildOrder(
                OrderStatus.PREPARING,
                OffsetDateTime.parse("2026-12-23T08:30:00+07:00")
        );
        when(orderRepository.findByIdForUpdate(15L)).thenReturn(Optional.of(futureOrder));

        assertThatThrownBy(() -> service.transition(15L, OrderStatus.COMPLETED, adminActor))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("Chưa thể xác nhận hoàn thành tiệc khi chưa đến ngày phục vụ (23/12/2026)");

        assertThat(futureOrder.getOrderStatus()).isEqualTo(OrderStatus.PREPARING);
        verify(orderRepository, never()).saveAndFlush(any());
        verify(emailOutboxService, never()).enqueue(any(), any());
    }

    @Test
    @DisplayName("Still allows PAID -> PREPARING before service date, and allows PREPARING -> COMPLETED once service date arrives")
    void allowsPreparingBeforeServiceDateAndCompletingOnOrAfterServiceDate() {
        Clock dayBeforeClock = Clock.fixed(Instant.parse("2026-12-22T07:45:00Z"), VN_ZONE);
        OrderFulfillmentService dayBeforeService = new OrderFulfillmentService(
                orderRepository, emailOutboxService, cancellationRequestRepository,
                stockReservationRepository, stockExportRequestRepository, dayBeforeClock
        );

        Order paidFutureOrder = buildOrder(
                OrderStatus.PAID,
                OffsetDateTime.parse("2026-12-23T08:30:00+07:00")
        );
        when(orderRepository.findByIdForUpdate(15L)).thenReturn(Optional.of(paidFutureOrder));

        OrderResponse preparingRes = dayBeforeService.transition(15L, OrderStatus.PREPARING, adminActor);
        assertThat(preparingRes.getOrderStatus()).isEqualTo(OrderStatus.PREPARING);
        verify(emailOutboxService).enqueue(eq(paidFutureOrder), eq("ORDER_PREPARING"));

        // Next day: 2026-12-23 (service date reached in Asia/Ho_Chi_Minh) -> COMPLETED allowed
        Clock serviceDayClock = Clock.fixed(Instant.parse("2026-12-23T02:00:00Z"), VN_ZONE); // 09:00 +07:00
        OrderFulfillmentService serviceDayService = new OrderFulfillmentService(
                orderRepository, emailOutboxService, cancellationRequestRepository,
                stockReservationRepository, stockExportRequestRepository, serviceDayClock
        );

        OrderResponse completedRes = serviceDayService.transition(15L, OrderStatus.COMPLETED, adminActor);
        assertThat(completedRes.getOrderStatus()).isEqualTo(OrderStatus.COMPLETED);
        verify(emailOutboxService).enqueue(eq(paidFutureOrder), eq("ORDER_COMPLETED"));
    }
}
