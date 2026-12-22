package com.banquethub;

import com.banquethub.modules.notifications.service.EmailTemplate;
import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class ConcreteOrderAndWorkflowScenariosTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter SEPAY_DATE = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private OrderRepository orderRepository;

    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdVoucherIds = new ArrayList<>();
    private final List<Long> createdExportRequestIds = new ArrayList<>();
    private final List<Long> createdDishIds = new ArrayList<>();
    private final List<Long> createdIngredientIds = new ArrayList<>();
    private final List<Long> createdEmployeeIds = new ArrayList<>();
    private final List<Long> createdPeriodIds = new ArrayList<>();

    @AfterEach
    void cleanup() {
        for (Long reqId : createdExportRequestIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type = 'STOCK_EXPORT_REQUEST' AND reference_id = ?", reqId);
            jdbcTemplate.update("DELETE FROM stock_export_batch_items WHERE batch_id IN (SELECT id FROM stock_export_batches WHERE request_id = ?)", reqId);
            jdbcTemplate.update("DELETE FROM stock_export_batches WHERE request_id = ?", reqId);
            jdbcTemplate.update("DELETE FROM stock_export_request_items WHERE request_id = ?", reqId);
            jdbcTemplate.update("DELETE FROM stock_export_requests WHERE id = ?", reqId);
        }
        createdExportRequestIds.clear();

        for (Long orderId : createdOrderIds) {
            jdbcTemplate.update("DELETE FROM email_outbox WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_cancellation_requests WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM voucher_usages WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM payment_transactions WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type = 'ORDER' AND reference_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_ingredient_consumptions WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id = ?)", orderId);
            jdbcTemplate.update("DELETE FROM stock_reservations WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_status_histories WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_items WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM orders WHERE id = ?", orderId);
        }
        createdOrderIds.clear();

        for (Long vId : createdVoucherIds) {
            jdbcTemplate.update("DELETE FROM voucher_usages WHERE voucher_id = ?", vId);
            jdbcTemplate.update("DELETE FROM vouchers WHERE id = ?", vId);
        }
        createdVoucherIds.clear();

        for (Long dId : createdDishIds) {
            jdbcTemplate.update("DELETE FROM recipe_items WHERE dish_id = ?", dId);
            jdbcTemplate.update("DELETE FROM dish_price_histories WHERE dish_id = ?", dId);
            jdbcTemplate.update("DELETE FROM dishes WHERE id = ?", dId);
        }
        createdDishIds.clear();

        for (Long ingId : createdIngredientIds) {
            jdbcTemplate.update("DELETE FROM ingredients WHERE id = ?", ingId);
        }
        createdIngredientIds.clear();

        for (Long periodId : createdPeriodIds) {
            jdbcTemplate.update("DELETE FROM salary_payments WHERE payroll_id IN (SELECT id FROM payrolls WHERE payroll_period_id = ?)", periodId);
            jdbcTemplate.update("DELETE FROM payrolls WHERE payroll_period_id = ?", periodId);
            jdbcTemplate.update("DELETE FROM payroll_adjustment_audits WHERE payroll_period_id = ?", periodId);
            jdbcTemplate.update("DELETE FROM payroll_adjustments WHERE payroll_period_id = ?", periodId);
            jdbcTemplate.update("DELETE FROM payroll_periods WHERE id = ?", periodId);
        }
        createdPeriodIds.clear();

        for (Long empId : createdEmployeeIds) {
            jdbcTemplate.update("DELETE FROM attendances WHERE employee_id = ?", empId);
            jdbcTemplate.update("DELETE FROM employees WHERE id = ?", empId);
        }
        createdEmployeeIds.clear();
    }

    private String loginCustomer() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"user@banquethub.vn\",\"password\":\"User@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private String loginAdmin() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/internal/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@banquethub.vn\",\"password\":\"Admin@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private OffsetDateTime emptyFutureWeekSlot(int weeksAhead, int hour, int minute) {
        LocalDate targetMonday = LocalDate.now(VN_ZONE)
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                .plusWeeks(weeksAhead);
        for (int d = 0; d <= 6; d++) {
            LocalDate candDate = targetMonday.plusDays(d);
            OffsetDateTime cand = candDate.atTime(hour, minute).atZone(VN_ZONE).toOffsetDateTime();
            if (!cand.isAfter(OffsetDateTime.now(VN_ZONE).plusHours(25))) {
                continue;
            }
            Long cnt = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM orders WHERE DATE(event_date_time AT TIME ZONE 'Asia/Ho_Chi_Minh') = ? " +
                            "AND order_status IN ('PENDING_PAYMENT','PAID','PREPARING','COMPLETED')",
                    Long.class, candDate
            );
            if (cnt == null || cnt == 0) {
                return cand;
            }
        }
        return targetMonday.plusDays(2).atTime(hour, minute).atZone(VN_ZONE).toOffsetDateTime();
    }

    private record DishFixture(long dishId, long ingredientId) {}

    private DishFixture createActiveDishWithStock(BigDecimal currentStock, BigDecimal dishPrice) {
        String code = "CONC-" + UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        long ingId = jdbcTemplate.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost, weekly_supply_capacity) " +
                        "VALUES (?, ?, 'kg', ?, 80000, 500.000) RETURNING id",
                Long.class, code, "Nguyên liệu " + code, currentStock
        );
        createdIngredientIds.add(ingId);

        long catId = jdbcTemplate.queryForObject("SELECT id FROM dish_categories WHERE active = true ORDER BY id LIMIT 1", Long.class);
        long dishId = jdbcTemplate.queryForObject(
                "INSERT INTO dishes(category_id, code, name, price, status) VALUES (?, ?, ?, ?, 'ACTIVE') RETURNING id",
                Long.class, catId, code, "Món thử " + code, dishPrice
        );
        createdDishIds.add(dishId);

        jdbcTemplate.update("INSERT INTO recipe_items(dish_id, ingredient_id, quantity) VALUES (?, ?, 0.500)", dishId, ingId);
        return new DishFixture(dishId, ingId);
    }

    private void settleOrderViaSepayIpn(long orderId, String userToken, BigDecimal amount) throws Exception {
        MvcResult createTxRes = mockMvc.perform(post("/api/v1/payments/sepay/create")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"orderId\":" + orderId + "}"))
                .andExpect(status().isOk())
                .andReturn();
        String txRef = objectMapper.readTree(createTxRes.getResponse().getContentAsString())
                .path("data").path("transactionReference").asText();

        ObjectNode payload = objectMapper.createObjectNode().put("notification_type", "ORDER_PAID");
        payload.putObject("order")
                .put("order_invoice_number", txRef)
                .put("order_amount", amount.toPlainString())
                .put("order_currency", "VND")
                .put("order_status", "CAPTURED");
        payload.putObject("transaction")
                .put("id", "tx-conc-" + orderId + "-" + UUID.randomUUID().toString().substring(0, 6))
                .put("transaction_id", Long.toString(orderId))
                .put("transaction_type", "PAYMENT")
                .put("transaction_status", "APPROVED")
                .put("transaction_amount", amount.toPlainString())
                .put("transaction_currency", "VND")
                .put("transaction_date", SEPAY_DATE.format(OffsetDateTime.now(VN_ZONE)));

        mockMvc.perform(post("/api/v1/payments/sepay/ipn")
                        .header("X-Secret-Key", "ipn-test-secret")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(payload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    @DisplayName("E2E 1: Đặt 5 bàn 10 khách lúc 19:15 + Setup 16:15 + Voucher 10% -> SePay IPN -> Xuất kho WEEKLY_COMMITTED -> Hoàn thành")
    void endToEndTable10EventWithCustomSetupVoucherExportAndCompletion() throws Exception {
        String userToken = loginCustomer();
        String adminToken = loginAdmin();
        DishFixture fixture = createActiveDishWithStock(new BigDecimal("100.000"), new BigDecimal("250000"));

        // 1. Preview 5 bàn (bàn 10 khách) để lấy báo giá chính xác từ server
        MvcResult previewRes = mockMvc.perform(post("/api/v1/menus/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "tableCount", 5,
                                "guestsPerTable", 10,
                                "items", List.of(Map.of("dishId", fixture.dishId(), "quantityPerTable", 1))
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        BigDecimal subtotal = objectMapper.readTree(previewRes.getResponse().getContentAsString())
                .path("data").path("totalAmount").decimalValue();
        // 250,000 * (1 + 60%) = 400,000/bàn * 5 bàn = 2,000,000đ
        assertThat(subtotal).isEqualByComparingTo("2000000");

        // 2. Tạo voucher giảm 10% (200,000đ) -> tổng phải trả = 1,800,000đ
        String voucherCode = "CONC10_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult vRes = mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", voucherCode,
                                "name", "Giảm 10% tiệc tối",
                                "discountType", "PERCENTAGE",
                                "discountValue", new BigDecimal("10"),
                                "minOrderAmount", new BigDecimal("500000"),
                                "usageLimit", 5,
                                "limitPerUser", 2,
                                "isActive", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdVoucherIds.add(objectMapper.readTree(vRes.getResponse().getContentAsString()).path("data").path("id").asLong());

        // 3. Đặt tiệc tuần sau lúc 19:15 (mốc 5 phút), giờ vào setup 16:15 (trước 3 giờ), 52 khách cho 5 bàn 10 người
        OffsetDateTime eventDt = emptyFutureWeekSlot(1, 19, 15);
        OffsetDateTime setupDt = eventDt.minusHours(3);
        BigDecimal expectedFinalTotal = new BigDecimal("1800000");

        String e2eIdemKey = "conc-e2e1-" + UUID.randomUUID();
        Map<String, Object> orderReq = new HashMap<>();
        orderReq.put("customerName", "Trần Gia Bảo");
        orderReq.put("customerPhone", "0909888777");
        orderReq.put("customerEmail", "user@banquethub.vn");
        orderReq.put("eventDateTime", eventDt.toString());
        orderReq.put("setupDateTime", setupDt.toString());
        orderReq.put("tableCount", 5);
        orderReq.put("guestCount", 52);
        orderReq.put("guestsPerTable", 10);
        orderReq.put("eventLocation", "Trung tâm Diamond Palace");
        orderReq.put("voucherCode", voucherCode);
        orderReq.put("expectedTotalAmount", expectedFinalTotal);
        orderReq.put("idempotencyKey", e2eIdemKey);
        orderReq.put("items", List.of(Map.of("dishId", fixture.dishId(), "quantityPerTable", 1)));

        MvcResult ordRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(orderReq)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode ordData = objectMapper.readTree(ordRes.getResponse().getContentAsString()).path("data");
        long orderId = ordData.path("id").asLong();
        createdOrderIds.add(orderId);

        assertThat(ordData.path("totalAmount").decimalValue()).isEqualByComparingTo(expectedFinalTotal);
        assertThat(OffsetDateTime.parse(ordData.path("setupDateTime").asText()).toInstant()).isEqualTo(setupDt.toInstant());

        // 4. Thanh toán qua SePay IPN -> chuyển PAID và giữ chỗ sang WEEKLY_COMMITTED
        settleOrderViaSepayIpn(orderId, userToken, expectedFinalTotal);

        Order persisted = orderRepository.findByIdempotencyKey(e2eIdemKey).orElseThrow();
        String emailHtml = EmailTemplate.render(persisted, "PAYMENT_CONFIRMED", "http://localhost:5173");
        assertThat(emailHtml).contains("Giờ vào setup:").contains("16:15");

        // 5. Khi WEEKLY_COMMITTED chưa xuất kho -> không cho chuyển PAID -> PREPARING (400)
        mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isBadRequest());

        // 6. Lập phiếu xuất kho cho đơn (5 bàn * 0.5kg * 1.6 = 4.000 kg), xuất kho & hoàn tất -> PREPARING -> COMPLETED
        MvcResult expRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "recipientName", "Bếp trưởng Trần An",
                                "purpose", "Xuất nguyên liệu chế biến tiệc Diamond Palace",
                                "neededAt", setupDt.toString(),
                                "items", List.of(Map.of("ingredientId", fixture.ingredientId(), "requestedQuantity", new BigDecimal("4.000")))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long exportId = objectMapper.readTree(expRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdExportRequestIds.add(exportId);

        mockMvc.perform(post("/api/v1/admin/inventory/export-requests/" + exportId + "/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "handedOverTo", "Bếp trưởng Trần An",
                                "finalizeAfterBatch", true,
                                "items", List.of(Map.of("ingredientId", fixture.ingredientId(), "quantity", new BigDecimal("4.000")))
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isOk());

        // Chưa đến ngày phục vụ -> không cho phép xác nhận COMPLETED sớm (400)
        mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isBadRequest());

        // Khi đã đến ngày phục vụ -> xác nhận COMPLETED thành công
        jdbcTemplate.update("UPDATE orders SET event_date_time = now() - interval '1 hour', setup_date_time = now() - interval '4 hours' WHERE id = ?", orderId);
        mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderStatus").value("COMPLETED"));
    }

    @Test
    @DisplayName("E2E 2: Tiệc sáng 07:30 setup tối hôm trước 20:30 + Idempotency-Key hoàn trả đơn cũ hoặc chặn sửa setup")
    void earlyMorningBanquetWithPreviousEveningSetupAndIdempotency() throws Exception {
        String userToken = loginCustomer();
        DishFixture fixture = createActiveDishWithStock(new BigDecimal("100.000"), new BigDecimal("200000"));

        OffsetDateTime eventDt = emptyFutureWeekSlot(2, 7, 30);
        OffsetDateTime prevEveningSetup = eventDt.toLocalDate().minusDays(1).atTime(20, 30).atZone(VN_ZONE).toOffsetDateTime();
        String idemKey = "idem-morning-" + UUID.randomUUID();

        Map<String, Object> req = new HashMap<>();
        req.put("customerName", "Công ty Minh Phát");
        req.put("customerPhone", "0912345678");
        req.put("customerEmail", "user@banquethub.vn");
        req.put("eventDateTime", eventDt.toString());
        req.put("setupDateTime", prevEveningSetup.toString());
        req.put("tableCount", 2);
        req.put("guestCount", 12);
        req.put("guestsPerTable", 6);
        req.put("eventLocation", "Hội trường Tầng 3");
        req.put("idempotencyKey", idemKey);
        req.put("items", List.of(Map.of("dishId", fixture.dishId(), "quantityPerTable", 1)));

        MvcResult firstRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        long firstOrderId = objectMapper.readTree(firstRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(firstOrderId);

        // Retry với cùng Idempotency-Key và cùng payload -> trả lại đúng đơn cũ, không tạo đơn mới
        MvcResult retryRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isCreated())
                .andReturn();
        long retryOrderId = objectMapper.readTree(retryRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        assertThat(retryOrderId).isEqualTo(firstOrderId);

        // Đổi giờ setup sang 06:00 sáng cùng ngày tiệc nhưng dùng lại Idempotency-Key -> bị chặn 400
        req.put("setupDateTime", eventDt.minusMinutes(90).toString());
        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(req)))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("E2E 3: Chặn mốc giờ setup sai (<30p, trùng, sau giờ tiệc), sai số khách bàn 10, lệch báo giá và giữ sàn 1.000đ voucher 100%")
    void orderBoundaryRejectionsAndVoucherMinimumFloor() throws Exception {
        String userToken = loginCustomer();
        String adminToken = loginAdmin();
        DishFixture fixture = createActiveDishWithStock(new BigDecimal("100.000"), new BigDecimal("200000"));
        OffsetDateTime eventDt = emptyFutureWeekSlot(3, 18, 0);

        Map<String, Object> base = new HashMap<>();
        base.put("customerName", "Kiểm thử biên");
        base.put("customerPhone", "0912345678");
        base.put("customerEmail", "user@banquethub.vn");
        base.put("eventDateTime", eventDt.toString());
        base.put("tableCount", 5);
        base.put("guestCount", 50);
        base.put("guestsPerTable", 10);
        base.put("eventLocation", "Sảnh Hoa Sen");
        base.put("items", List.of(Map.of("dishId", fixture.dishId(), "quantityPerTable", 1)));

        // 1. Setup trễ (cách 29 phút), trùng giờ tiệc (18:00), sau giờ tiệc (18:30)
        for (OffsetDateTime badSetup : List.of(eventDt.minusMinutes(29), eventDt, eventDt.plusMinutes(30))) {
            Map<String, Object> badReq = new HashMap<>(base);
            badReq.put("setupDateTime", badSetup.toString());
            mockMvc.perform(post("/api/v1/orders")
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(badReq)))
                    .andExpect(status().isBadRequest());
        }

        // 2. Sai số khách cho 5 bàn 10 người (biên hợp lệ là 40..60 khách -> thử 39 và 61)
        for (int badGuests : List.of(39, 61)) {
            Map<String, Object> badReq = new HashMap<>(base);
            badReq.put("guestCount", badGuests);
            badReq.put("setupDateTime", eventDt.minusHours(2).toString());
            mockMvc.perform(post("/api/v1/orders")
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(badReq)))
                    .andExpect(status().isBadRequest());
        }

        // 3. Lệch expectedTotalAmount
        Map<String, Object> driftReq = new HashMap<>(base);
        driftReq.put("setupDateTime", eventDt.minusHours(2).toString());
        driftReq.put("expectedTotalAmount", new BigDecimal("999000"));
        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(driftReq)))
                .andExpect(status().isBadRequest());

        // 4. Voucher 100% vẫn giữ sàn thanh toán 1,000đ cho SePay
        String freeCode = "FREE100_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult vRes = mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", freeCode,
                                "name", "Voucher 100%",
                                "discountType", "PERCENTAGE",
                                "discountValue", new BigDecimal("100"),
                                "minOrderAmount", BigDecimal.ZERO,
                                "usageLimit", 2,
                                "limitPerUser", 2,
                                "isActive", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdVoucherIds.add(objectMapper.readTree(vRes.getResponse().getContentAsString()).path("data").path("id").asLong());

        Map<String, Object> freeReq = new HashMap<>(base);
        freeReq.put("setupDateTime", eventDt.minusHours(2).toString());
        freeReq.put("voucherCode", freeCode);
        MvcResult freeOrdRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(freeReq)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode freeOrdData = objectMapper.readTree(freeOrdRes.getResponse().getContentAsString()).path("data");
        createdOrderIds.add(freeOrdData.path("id").asLong());
        assertThat(freeOrdData.path("totalAmount").decimalValue()).isEqualByComparingTo("1000");
    }

    @Test
    @DisplayName("E2E 4: Hủy đơn đã thanh toán hoàn tiền 50%, giải phóng giữ chỗ và hoàn lại lượt dùng voucher 1 lần")
    void paidOrderCancellationRefunds50PercentAndRestoresVoucherQuota() throws Exception {
        String userToken = loginCustomer();
        String adminToken = loginAdmin();
        DishFixture fixture = createActiveDishWithStock(new BigDecimal("100.000"), new BigDecimal("200000"));

        String oneUseCode = "ONCE_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult vRes = mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", oneUseCode,
                                "name", "Voucher 1 lượt",
                                "discountType", "FIXED",
                                "discountValue", new BigDecimal("50000"),
                                "minOrderAmount", BigDecimal.ZERO,
                                "usageLimit", 1,
                                "limitPerUser", 1,
                                "isActive", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long voucherId = objectMapper.readTree(vRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdVoucherIds.add(voucherId);

        OffsetDateTime eventDt = emptyFutureWeekSlot(4, 12, 0);
        Map<String, Object> ordBody = new HashMap<>();
        ordBody.put("customerName", "Khách Hủy Tiệc");
        ordBody.put("customerPhone", "0912345678");
        ordBody.put("customerEmail", "user@banquethub.vn");
        ordBody.put("eventDateTime", eventDt.toString());
        ordBody.put("setupDateTime", eventDt.minusHours(2).toString());
        ordBody.put("tableCount", 2);
        ordBody.put("guestCount", 12);
        ordBody.put("guestsPerTable", 6);
        ordBody.put("eventLocation", "Sảnh Tây");
        ordBody.put("voucherCode", oneUseCode);
        ordBody.put("items", List.of(Map.of("dishId", fixture.dishId(), "quantityPerTable", 1)));
        MvcResult ordRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(ordBody)))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode ordData = objectMapper.readTree(ordRes.getResponse().getContentAsString()).path("data");
        long orderId = ordData.path("id").asLong();
        BigDecimal paidTotal = ordData.path("totalAmount").decimalValue(); // 400,000 - 50,000 = 350,000
        createdOrderIds.add(orderId);

        settleOrderViaSepayIpn(orderId, userToken, paidTotal);

        // Khách gửi yêu cầu hủy đơn
        MvcResult reqRes = mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Thay đổi kế hoạch gia đình, dời sang tháng sau\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        long cancelReqId = objectMapper.readTree(reqRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Admin duyệt hoàn 50% (175,000đ)
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + cancelReqId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decisionNote", "Khách báo hủy trước ngày tiệc theo thỏa thuận 50%",
                                "stockResolution", "RESTOCK_INGREDIENTS",
                                "refundAmount", new BigDecimal("175000"),
                                "refundNow", true,
                                "refundMethod", "BANK_TRANSFER",
                                "refundReference", "REF-50PCT-01"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REFUNDED"));

        mockMvc.perform(get("/api/v1/orders/" + orderId)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderStatus").value("CANCELLED"))
                .andExpect(jsonPath("$.data.paymentStatus").value("REFUNDED"))
                .andExpect(jsonPath("$.data.reservation.status").value("RELEASED"));

        // Lượt dùng voucher được hoàn lại về 0
        Integer usedCount = jdbcTemplate.queryForObject("SELECT used_count FROM vouchers WHERE id = ?", Integer.class, voucherId);
        assertThat(usedCount).isZero();
    }

    @Test
    @DisplayName("E2E 5: Chấm công chặn ngày trước hireDate -> Chốt bảng lương bằng previewHash -> Chi trả tự động đóng kỳ CLOSED")
    void hrHireDateAttendancePayrollFinalizeAndAutoCloseFlow() throws Exception {
        String adminToken = loginAdmin();

        // Chọn một tháng trong quá khứ (2011..2022) chưa có kỳ lương
        int targetYear = 2012;
        int targetMonth = 3;
        for (int y = 2012; y <= 2022; y++) {
            Integer cnt = jdbcTemplate.queryForObject(
                    "SELECT COUNT(*) FROM payroll_periods WHERE year = ? AND month = ?",
                    Integer.class, y, targetMonth
            );
            if (cnt != null && cnt == 0) {
                targetYear = y;
                break;
            }
        }
        LocalDate hireDate = LocalDate.of(targetYear, targetMonth, 15);

        // 1. Tạo nhân viên nhận việc từ ngày 15 của tháng
        MvcResult empRes = mockMvc.perform(post("/api/v1/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Lê Văn An E2E",
                                "phone", "0987654321",
                                "position", "Đầu bếp chính",
                                "hireDate", hireDate.toString(),
                                "baseSalary", new BigDecimal("10400000")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long empId = objectMapper.readTree(empRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdEmployeeIds.add(empId);

        // 2. Tạo kỳ lương cho tháng đó (26 ngày công chuẩn)
        MvcResult periodRes = mockMvc.perform(post("/api/v1/admin/payroll-periods")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "year", targetYear,
                                "month", targetMonth,
                                "standardWorkdays", new BigDecimal("26"),
                                "note", "Kỳ kiểm thử E2E"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long periodId = objectMapper.readTree(periodRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdPeriodIds.add(periodId);

        // 3. Chấm công ngày 10 (trước hireDate 15) phải bị chặn 400; ngày 16 phải thành công 200
        mockMvc.perform(put("/api/v1/admin/attendance/" + empId + "/" + LocalDate.of(targetYear, targetMonth, 10))
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"attendanceStatus\":\"PRESENT\",\"note\":\"Trước ngày vào làm\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/admin/attendance/" + empId + "/" + LocalDate.of(targetYear, targetMonth, 16))
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"attendanceStatus\":\"PRESENT\",\"note\":\"Đi làm đủ công\"}"))
                .andExpect(status().isOk());

        // 4. Xem trước bảng lương để lấy previewHash & tổng lương thực nhận
        MvcResult previewRes = mockMvc.perform(get("/api/v1/admin/payroll-periods/" + periodId + "/preview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode previewData = objectMapper.readTree(previewRes.getResponse().getContentAsString()).path("data");
        String previewHash = previewData.path("previewHash").asText();
        BigDecimal totalNet = previewData.path("totalNetSalary").decimalValue();
        int empCount = previewData.path("totalEmployees").asInt();

        // 5. Chốt kỳ lương với đúng previewHash -> chuyển FINALIZED
        MvcResult finRes = mockMvc.perform(post("/api/v1/admin/payroll-periods/" + periodId + "/finalize")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "expectedTotalNetSalary", totalNet,
                                "expectedEmployeeCount", empCount,
                                "previewHash", previewHash
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode payrollRows = objectMapper.readTree(finRes.getResponse().getContentAsString()).path("data");

        // 6. Ghi nhận chi trả lương cho toàn bộ bảng lương UNPAID trong kỳ -> kỳ lương tự động đóng sang CLOSED
        for (JsonNode row : payrollRows) {
            long payrollId = row.path("id").asLong();
            mockMvc.perform(post("/api/v1/admin/payrolls/" + payrollId + "/mark-paid")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "paymentDate", LocalDate.now(VN_ZONE).toString(),
                                    "paymentMethod", "BANK_TRANSFER",
                                    "note", "Thanh toán lương E2E"
                            ))))
                    .andExpect(status().isOk());
        }

        mockMvc.perform(get("/api/v1/admin/payroll-periods/" + periodId)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CLOSED"));
    }
}
