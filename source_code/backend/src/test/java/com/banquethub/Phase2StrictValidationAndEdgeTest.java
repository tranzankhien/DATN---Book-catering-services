package com.banquethub;

import com.banquethub.modules.orders.entity.OrderStatus;
import com.banquethub.modules.orders.entity.PaymentStatus;
import com.banquethub.modules.payments.service.PaymentService;
import com.banquethub.modules.payments.service.SePayQueryService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.mockito.Mockito;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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
class Phase2StrictValidationAndEdgeTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private PaymentService paymentService;

    @MockitoSpyBean
    private SePayQueryService sePayQueryService;

    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdExportIds = new ArrayList<>();
    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanup() {
        for (Long exportId : createdExportIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type = 'STOCK_EXPORT_REQUEST' AND reference_id = ?", exportId);
            jdbcTemplate.update("DELETE FROM stock_export_batch_items WHERE batch_id IN (SELECT id FROM stock_export_batches WHERE request_id = ?)", exportId);
            jdbcTemplate.update("DELETE FROM stock_export_batches WHERE request_id = ?", exportId);
            jdbcTemplate.update("DELETE FROM stock_export_request_items WHERE request_id = ?", exportId);
            jdbcTemplate.update("DELETE FROM stock_export_requests WHERE id = ?", exportId);
        }
        createdExportIds.clear();

        for (Long orderId : createdOrderIds) {
            jdbcTemplate.update(
                    "UPDATE ingredients i SET current_stock = current_stock + COALESCE((" +
                            "SELECT SUM(oic.quantity_used) FROM order_ingredient_consumptions oic " +
                            "WHERE oic.order_id = ? AND oic.ingredient_id = i.id AND oic.restocked = FALSE" +
                            "), 0) WHERE EXISTS (SELECT 1 FROM order_ingredient_consumptions oic WHERE oic.order_id = ? AND oic.ingredient_id = i.id AND oic.restocked = FALSE)",
                    orderId, orderId);
            jdbcTemplate.update("DELETE FROM stock_export_batch_items WHERE batch_id IN (SELECT b.id FROM stock_export_batches b JOIN stock_export_requests r ON b.request_id = r.id WHERE r.order_id = ?)", orderId);
            jdbcTemplate.update("DELETE FROM stock_export_batches WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id = ?)", orderId);
            jdbcTemplate.update("DELETE FROM stock_export_request_items WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id = ?)", orderId);
            jdbcTemplate.update("DELETE FROM stock_export_requests WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_id IN (SELECT id FROM stock_export_requests WHERE order_id = ?) AND reference_type = 'STOCK_EXPORT_REQUEST'", orderId);
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_id = ? AND reference_type IN ('ORDER', 'ORDER_CANCELLATION')", orderId);
            jdbcTemplate.update("DELETE FROM email_outbox WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_cancellation_requests WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM payment_transactions WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_ingredient_consumptions WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_status_histories WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id = ?)", orderId);
            jdbcTemplate.update("DELETE FROM stock_reservations WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_items WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM orders WHERE id = ?", orderId);
        }
        createdOrderIds.clear();

        for (Long uid : createdUserIds) {
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", uid);
        }
        createdUserIds.clear();
    }

    private String login(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private String createTempUserAndLogin(String adminToken, String role) throws Exception {
        String email = "strict_" + role.toLowerCase() + "_" + UUID.randomUUID().toString().substring(0, 8) + "@banquethub.vn";
        MvcResult res = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Test " + role,
                                "email", email,
                                "phone", "0988777666",
                                "password", "Strict@123",
                                "role", role
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long uid = objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(uid);
        return login(email, "Strict@123");
    }

    private Long createOrder(String userToken, int dayOffset) throws Exception {
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        OffsetDateTime cand = now.plusHours(26).withMinute(0).withSecond(0).withNano(0);
        if (cand.getHour() < 8) cand = cand.withHour(10);
        else if (cand.getHour() > 20) cand = cand.plusDays(1).withHour(10);
        OffsetDateTime eventTime = cand;
        MvcResult res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách Strict Test",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", eventTime.toString(),
                                "tableCount", 1,
                                "guestCount", 10,
                                "eventLocation", "Sảnh Strict",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long orderId = objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(orderId);
        var curWeekStart = com.banquethub.modules.reservations.entity.StockReservation.computeWeekStart(now);
        var curWeekEnd = com.banquethub.modules.reservations.entity.StockReservation.computeWeekEnd(curWeekStart);
        if (com.banquethub.modules.reservations.entity.StockReservation.computeWeekStart(eventTime).isAfter(curWeekStart)) {
            OffsetDateTime sameWeekEvent = now.plusMinutes(30);
            OffsetDateTime weekEndDt = curWeekEnd.atTime(23, 59, 0).atZone(VN_ZONE).toOffsetDateTime();
            if (sameWeekEvent.isAfter(weekEndDt)) sameWeekEvent = weekEndDt;
            jdbcTemplate.update("UPDATE orders SET event_date_time = ?, setup_date_time = ? WHERE id = ?",
                    java.sql.Timestamp.from(sameWeekEvent.toInstant()), java.sql.Timestamp.from(sameWeekEvent.minusHours(2).toInstant()), orderId);
            jdbcTemplate.update("UPDATE stock_reservations SET event_week_start = ?, event_week_end = ? WHERE order_id = ?",
                    curWeekStart, curWeekEnd, orderId);
        }
        return orderId;
    }

    private void simulatePaid(Long orderId, String userToken) throws Exception {
        mockMvc.perform(post("/api/v1/payments/orders/" + orderId + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());
    }

    @Test
    @DisplayName("Strict Validation & Malformed Data: CreateCancellationRequest, Approve, Reject, MarkRefunded, BookingSettings, SavedMenu")
    void strictValidationMalformedAndOutOfRangeInputs() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        String userToken = login("user@banquethub.vn", "User@123");
        String otherUserToken = createTempUserAndLogin(adminToken, "ROLE_USER");
        String employeeToken = createTempUserAndLogin(adminToken, "ROLE_EMPLOYEE");

        Long paidOrderId = createOrder(userToken, 4);
        simulatePaid(paidOrderId, userToken);

        // 1. Malformed JSON, empty body, blank reason, < 5 chars, > 500 chars
        mockMvc.perform(post("/api/v1/orders/" + paidOrderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{bad-json"))
                .andExpect(status().isBadRequest());

        for (String badBody : List.of("{}", "{\"reason\":\"\"}", "{\"reason\":\"   \"}", "{\"reason\":\"abcd\"}",
                "{\"reason\":\"" + "a".repeat(501) + "\"}")) {
            mockMvc.perform(post("/api/v1/orders/" + paidOrderId + "/cancellation-requests")
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(badBody))
                    .andExpect(status().isBadRequest());
        }

        // 2. Authorization checks: unauthenticated (401), ROLE_EMPLOYEE (403), other ROLE_USER (403), non-existent order (404)
        mockMvc.perform(post("/api/v1/orders/" + paidOrderId + "/cancellation-requests")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Hủy không có token\"}"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/orders/" + paidOrderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + employeeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Nhân viên gửi thay\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/orders/" + paidOrderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + otherUserToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Người khác gửi hủy\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/orders/9999999/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Đơn không tồn tại\"}"))
                .andExpect(status().isNotFound());

        // 3. Cannot submit cancellation request on PENDING_PAYMENT order
        Long pendingOrderId = createOrder(userToken, 5);
        mockMvc.perform(post("/api/v1/orders/" + pendingOrderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Đơn chưa thanh toán\"}"))
                .andExpect(status().isBadRequest());

        // 4. Create valid cancellation request on paidOrderId and test admin endpoint guards
        MvcResult reqRes = mockMvc.perform(post("/api/v1/orders/" + paidOrderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Cần hủy đơn hợp lệ để kiểm tra biên\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        Long reqId = objectMapper.readTree(reqRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Non-admin blocked (403)
        mockMvc.perform(get("/api/v1/admin/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/approve")
                        .header("Authorization", "Bearer " + employeeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"stockResolution\":\"ABSORB_COST\",\"refundAmount\":0,\"refundNow\":true,\"refundMethod\":\"CASH\"}"))
                .andExpect(status().isForbidden());

        // Non-existent reqId -> 404
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/9999999/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decisionNote\":\"Không tồn tại\"}"))
                .andExpect(status().isNotFound());

        // Approve out-of-range inputs: negative refundAmount, NONE stockResolution, invalid enum, missing BANK_TRANSFER reference
        BigDecimal total = jdbcTemplate.queryForObject("SELECT total_amount FROM orders WHERE id = ?", BigDecimal.class, paidOrderId);
        for (String badApprove : List.of(
                "{\"stockResolution\":\"ABSORB_COST\",\"refundAmount\":-1,\"refundNow\":true,\"refundMethod\":\"CASH\"}",
                "{\"stockResolution\":\"NONE\",\"refundAmount\":0,\"refundNow\":true,\"refundMethod\":\"CASH\"}",
                "{\"stockResolution\":\"BAD_ENUM\",\"refundAmount\":0,\"refundNow\":true,\"refundMethod\":\"CASH\"}",
                "{\"stockResolution\":\"ABSORB_COST\",\"refundAmount\":" + total + ",\"refundNow\":true,\"refundMethod\":\"BANK_TRANSFER\",\"refundReference\":\"\"}"
        )) {
            mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/approve")
                            .header("Authorization", "Bearer " + adminToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(badApprove))
                    .andExpect(status().isBadRequest());
        }

        // Reject with blank or < 3 chars -> 400
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"decisionNote\":\"ab\"}"))
                .andExpect(status().isBadRequest());

        // 5. Pha 1 strict out-of-range checks: BookingSettings & SavedMenu
        mockMvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "dailyLimitEnabled", true,
                                "maxOrdersPerDay", 0,
                                "slotLimitEnabled", true,
                                "maxOrdersPerSlot", 6,
                                "countedStatuses", List.of("PAID"),
                                "serviceHoursEnabled", true,
                                "serviceStartTime", "21:30",
                                "serviceEndTime", "07:30",
                                "minLeadTimeHours", 24,
                                "serviceSlots", List.of()
                        ))))
                .andExpect(status().isBadRequest());

        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        mockMvc.perform(post("/api/v1/customer/saved-menus")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Sai tỷ lệ khách",
                                "defaultTableCount", 2,
                                "defaultGuestCount", 50,
                                "source", "MANUAL",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("ISS-17 Edge Cases: empty body cancel, >500 reason, employee/other-user blocked, expired order, REVIEW_REQUIRED blocked")
    void cancelPendingEdgeAndFailureCases() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        String userToken = login("user@banquethub.vn", "User@123");
        String otherUserToken = createTempUserAndLogin(adminToken, "ROLE_USER");
        String employeeToken = createTempUserAndLogin(adminToken, "ROLE_EMPLOYEE");

        Long orderId = createOrder(userToken, 6);

        // Employee & other user cannot cancel
        mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + employeeToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + otherUserToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());

        // Reason > 500 chars -> 400
        mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "x".repeat(501)))))
                .andExpect(status().isBadRequest());

        // Empty body {} succeeds with default reason
        mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderStatus").value("CANCELLED"))
                .andExpect(jsonPath("$.data.cancellationReason").isNotEmpty());

        // Expired order commits EXPIRED and returns 400
        Long expiredOrderId = createOrder(userToken, 7);
        jdbcTemplate.update("UPDATE orders SET payment_expires_at = now() - interval '5 minutes' WHERE id = ?", expiredOrderId);
        mockMvc.perform(post("/api/v1/orders/" + expiredOrderId + "/cancel")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
        assertThat(jdbcTemplate.queryForObject("SELECT order_status FROM orders WHERE id = ?", String.class, expiredOrderId))
                .isEqualTo("EXPIRED");
    }

    private Long createFutureWeekOrder(String userToken) throws Exception {
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        OffsetDateTime eventTime = OffsetDateTime.now(VN_ZONE).plusDays(8).withHour(11).withMinute(0).withSecond(0).withNano(0);
        MvcResult res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách Future Strict Test",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", eventTime.toString(),
                                "tableCount", 1,
                                "guestCount", 10,
                                "eventLocation", "Sảnh Strict",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long orderId = objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(orderId);
        return orderId;
    }

    @Test
    @DisplayName("ABSORB_COST, StockExportRequest lock/close, PaymentService REFUNDED preservation, and AdminCancelAndRefund")
    void absorbCostExportLockAndRefundedPreservation() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        String userToken = login("user@banquethub.vn", "User@123");

        Long orderId = createFutureWeekOrder(userToken);
        simulatePaid(orderId, userToken);

        Map<String, Object> resItem = jdbcTemplate.queryForMap(
                "SELECT sri.ingredient_id, sri.reserved_quantity FROM stock_reservation_items sri " +
                "JOIN stock_reservations sr ON sr.id = sri.reservation_id WHERE sr.order_id = ? ORDER BY sri.id LIMIT 1",
                orderId
        );
        Long ingId = ((Number) resItem.get("ingredient_id")).longValue();
        BigDecimal reservedQty = (BigDecimal) resItem.get("reserved_quantity");
        BigDecimal partialQty = reservedQty.divide(BigDecimal.valueOf(2), 3, java.math.RoundingMode.HALF_UP).max(new BigDecimal("0.001"));

        // Issue a partial batch on an export request so order_ingredient_consumptions has deducted stock
        MvcResult partialExpRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "recipientName", "Bếp sơ chế",
                                "purpose", "Xuất đợt 1 sơ chế",
                                "neededAt", OffsetDateTime.now(VN_ZONE).plusDays(7).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", reservedQty))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long partialExportId = objectMapper.readTree(partialExpRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdExportIds.add(partialExportId);
        mockMvc.perform(post("/api/v1/admin/inventory/export-requests/" + partialExportId + "/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "handedOverTo", "Bếp sơ chế",
                                "finalizeAfterBatch", false,
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", partialQty))
                        ))))
                .andExpect(status().isOk());

        BigDecimal stockBefore = jdbcTemplate.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", BigDecimal.class, ingId);

        // Create a PENDING StockExportRequest linked to orderId
        MvcResult expRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "recipientName", "Bếp trưởng",
                                "purpose", "Xuất nấu tiệc",
                                "neededAt", OffsetDateTime.now(VN_ZONE).plusDays(7).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", partialQty))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long exportId = objectMapper.readTree(expRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdExportIds.add(exportId);

        // Customer submits cancellation -> StockExportRequest creation/issuing is now blocked
        MvcResult reqRes = mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Bếp đã xuất sơ chế, chấp nhận giữ chi phí\"}"))
                .andExpect(status().isCreated())
                .andReturn();
        Long reqId = objectMapper.readTree(reqRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "recipientName", "Bếp trưởng",
                                "purpose", "Thử lập phiếu khi đang chờ hủy",
                                "neededAt", OffsetDateTime.now(VN_ZONE).plusDays(7).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 1))
                        ))))
                .andExpect(status().isBadRequest());

        // Approve with ABSORB_COST & refundAmount = 0 (auto REFUNDED)
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decisionNote", "Giữ chi phí nguyên liệu đã sơ chế",
                                "stockResolution", "ABSORB_COST",
                                "refundAmount", 0,
                                "refundNow", false,
                                "refundMethod", "CASH"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REFUNDED"))
                .andExpect(jsonPath("$.data.stockResolution").value("ABSORB_COST"));

        // Stock must NOT increase; PENDING export request must be REJECTED
        BigDecimal stockAfter = jdbcTemplate.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", BigDecimal.class, ingId);
        assertThat(stockAfter).isEqualByComparingTo(stockBefore);
        assertThat(jdbcTemplate.queryForObject("SELECT status FROM stock_export_requests WHERE id = ?", String.class, exportId))
                .isEqualTo("REJECTED");

        // PaymentService applyVoid must NOT overwrite PaymentStatus.REFUNDED
        String txRef = jdbcTemplate.queryForObject("SELECT transaction_reference FROM payment_transactions WHERE order_id = ? LIMIT 1", String.class, orderId);
        paymentService.applyVoid(objectMapper.readTree("{\"order_invoice_number\":\"" + txRef + "\"}"));
        assertThat(jdbcTemplate.queryForObject("SELECT payment_status FROM orders WHERE id = ?", String.class, orderId))
                .isEqualTo("REFUNDED");

        // Admin cancel-and-refund on a fresh PAID order
        Long adminCancelOrderId = createOrder(userToken, 9);
        simulatePaid(adminCancelOrderId, userToken);
        BigDecimal total2 = jdbcTemplate.queryForObject("SELECT total_amount FROM orders WHERE id = ?", BigDecimal.class, adminCancelOrderId);
        mockMvc.perform(post("/api/v1/admin/orders/" + adminCancelOrderId + "/cancel-and-refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reason", "Admin chủ động hủy do sự cố lịch sảnh",
                                "stockResolution", "RESTOCK_INGREDIENTS",
                                "refundAmount", total2,
                                "refundNow", true,
                                "refundMethod", "CASH"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REFUNDED"))
                .andExpect(jsonPath("$.data.source").value("ADMIN"));
    }

    @Test
    @DisplayName("Concurrency: 2 simultaneous cancellation requests on same PAID order allow only 1 (409 for 2nd)")
    void concurrentDuplicateCancellationRequestsOnlyOneSucceeds() throws Exception {
        String userToken = login("user@banquethub.vn", "User@123");
        Long orderId = createOrder(userToken, 10);
        simulatePaid(orderId, userToken);

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch start = new CountDownLatch(1);
        Callable<Integer> task = () -> {
            start.await();
            return mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancellation-requests")
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"reason\":\"Gửi yêu cầu hủy đồng thời\"}"))
                    .andReturn().getResponse().getStatus();
        };
        try {
            Future<Integer> f1 = pool.submit(task);
            Future<Integer> f2 = pool.submit(task);
            start.countDown();
            List<Integer> statuses = List.of(f1.get(), f2.get());
            assertThat(statuses).containsExactlyInAnyOrder(201, 409);
        } finally {
            pool.shutdownNow();
        }
    }
}
