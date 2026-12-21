package com.banquethub;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.entity.DishCategory;
import com.banquethub.modules.catalog.entity.DishStatus;
import com.banquethub.modules.catalog.entity.Ingredient;
import com.banquethub.modules.catalog.entity.RecipeItem;
import com.banquethub.modules.catalog.repository.DishRepository;
import com.banquethub.modules.menus.repository.MenuRepository;
import com.banquethub.modules.notifications.service.EmailTemplate;
import com.banquethub.modules.orders.dto.CreateOrderItemRequest;
import com.banquethub.modules.orders.dto.CreateOrderRequest;
import com.banquethub.modules.orders.dto.OrderResponse;
import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.banquethub.modules.orders.repository.OrderStatusHistoryRepository;
import com.banquethub.modules.orders.service.OrderService;
import com.banquethub.modules.payments.config.SePayConfig;
import com.banquethub.modules.payments.repository.PaymentTransactionRepository;
import com.banquethub.modules.reservations.service.StockReservationService;
import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.vouchers.service.VoucherService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.transaction.PlatformTransactionManager;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class OrderSetupTimeUnitTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private OrderService buildOrderService(OrderRepository orderRepo, DishRepository dishRepo) {
        OrderStatusHistoryRepository historyRepo = mock(OrderStatusHistoryRepository.class);
        MenuRepository menuRepo = mock(MenuRepository.class);
        StockReservationService reservationService = mock(StockReservationService.class);
        PlatformTransactionManager txManager = mock(PlatformTransactionManager.class);
        SePayConfig sePayConfig = new SePayConfig();
        PaymentTransactionRepository paymentRepo = mock(PaymentTransactionRepository.class);
        VoucherService voucherService = mock(VoucherService.class);

        when(orderRepo.getNextOrderCodeSeq()).thenReturn(1L);
        when(orderRepo.save(any(Order.class))).thenAnswer(inv -> {
            Order o = inv.getArgument(0);
            o.setId(99L);
            return o;
        });

        DishCategory cat = new DishCategory();
        cat.setId(1L);
        cat.setActive(true);

        Ingredient ing = new Ingredient();
        ing.setId(10L);
        ing.setName("Tôm sú");

        Dish dish = new Dish();
        dish.setId(1L);
        dish.setName("Gỏi Ngó Sen");
        dish.setPrice(new BigDecimal("250000"));
        dish.setStatus(DishStatus.ACTIVE);
        dish.setCategory(cat);

        RecipeItem recipe = new RecipeItem();
        recipe.setIngredient(ing);
        recipe.setQuantity(new BigDecimal("0.300"));
        dish.setRecipeItems(List.of(recipe));

        when(dishRepo.findAllById(any())).thenReturn(List.of(dish));

        return new OrderService(
                orderRepo, historyRepo, dishRepo, menuRepo, reservationService,
                txManager, sePayConfig, paymentRepo, voucherService
        );
    }

    private User buildCustomer() {
        User customer = new User();
        customer.setId(1L);
        customer.setFullName("Khách Test");
        customer.setRole(Role.ROLE_USER);
        return customer;
    }

    private CreateOrderRequest buildBaseRequest(OffsetDateTime eventDateTime) {
        CreateOrderRequest req = new CreateOrderRequest();
        req.setCustomerName("Khách Test");
        req.setCustomerPhone("0912345678");
        req.setCustomerEmail("user@banquethub.vn");
        req.setEventLocation("Sảnh Tiệc Hoàng Gia");
        req.setEventDateTime(eventDateTime);
        req.setTableCount(2);
        req.setGuestCount(12);
        req.setGuestsPerTable(6);
        req.setItems(List.of(new CreateOrderItemRequest(1L, 1)));
        return req;
    }

    @Test
    @DisplayName("Setup time defaults to 2h earlier, allows previous-day setup, rejects <30m or past, hashes and renders email")
    void setupDateTimeRulesAreEnforced() {
        OrderRepository orderRepo = mock(OrderRepository.class);
        DishRepository dishRepo = mock(DishRepository.class);
        OrderService orderService = buildOrderService(orderRepo, dishRepo);
        User customer = buildCustomer();

        OffsetDateTime eventDt = OffsetDateTime.now(VN_ZONE).plusDays(3).withHour(8).withMinute(0).withSecond(0).withNano(0);

        // 1. Omitted setupDateTime defaults to eventDt - 2h
        CreateOrderRequest defaultReq = buildBaseRequest(eventDt);
        OrderResponse defaultResp = orderService.createOrder(defaultReq, customer);
        assertThat(defaultResp.getSetupDateTime()).isEqualTo(eventDt.minusHours(2));

        // 2. Explicit cross-day setup (evening before an 08:00 banquet) succeeds
        OffsetDateTime prevEvening = eventDt.minusHours(12);
        CreateOrderRequest crossDayReq = buildBaseRequest(eventDt);
        crossDayReq.setSetupDateTime(prevEvening);
        OrderResponse crossDayResp = orderService.createOrder(crossDayReq, customer);
        assertThat(crossDayResp.getSetupDateTime()).isEqualTo(prevEvening);

        // 3. Too close (< 30m before eventDateTime) throws BusinessValidationException
        CreateOrderRequest tooCloseReq = buildBaseRequest(eventDt);
        tooCloseReq.setSetupDateTime(eventDt.minusMinutes(29));
        assertThatThrownBy(() -> orderService.createOrder(tooCloseReq, customer))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("tối thiểu 30 phút");

        // 4. Past setupDateTime throws BusinessValidationException
        CreateOrderRequest pastReq = buildBaseRequest(eventDt);
        pastReq.setSetupDateTime(OffsetDateTime.now(VN_ZONE).minusMinutes(5));
        assertThatThrownBy(() -> orderService.createOrder(pastReq, customer))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("tương lai");

        // 5. PayloadHash distinguishes setupDateTime changes
        String hashA = orderService.computePayloadHash(defaultReq);
        String hashB = orderService.computePayloadHash(crossDayReq);
        assertThat(hashA).isNotEqualTo(hashB);

        // 6. EmailTemplate renders Giờ vào setup row and OrderResponse falls back to event - 2h for legacy null rows
        Order legacyOrder = new Order();
        legacyOrder.setId(55L);
        legacyOrder.setOrderCode("ORD-LEGACY-55");
        legacyOrder.setCustomerName("Legacy User");
        legacyOrder.setCustomerPhone("0912345678");
        legacyOrder.setEventDateTime(eventDt);
        legacyOrder.setSetupDateTime(null);
        legacyOrder.setTableCount(2);
        legacyOrder.setTotalAmount(new BigDecimal("500000"));
        assertThat(OrderResponse.fromEntity(legacyOrder).getSetupDateTime()).isEqualTo(eventDt.minusHours(2));

        legacyOrder.setSetupDateTime(prevEvening);
        String html = EmailTemplate.render(legacyOrder, "PAYMENT_CONFIRMED", "http://localhost:5173");
        assertThat(html).contains("Giờ vào setup:");
        assertThat(html).contains("20:00");
    }
}
