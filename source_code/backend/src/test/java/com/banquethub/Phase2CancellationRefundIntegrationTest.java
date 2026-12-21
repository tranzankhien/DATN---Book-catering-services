package com.banquethub;

import com.banquethub.modules.payments.service.SePayQueryService;
import com.fasterxml.jackson.databind.JsonNode;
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
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class Phase2CancellationRefundIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @MockitoSpyBean
    private SePayQueryService sePayQueryService;

    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanup() {
        for (Long orderId : createdOrderIds) {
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
                                "customerName", "Khách Phase2 Test",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", eventTime.toString(),
                                "tableCount", 1,
                                "guestCount", 10,
                                "eventLocation", "Sảnh Phase 2",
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
    @DisplayName("TC-STD-17, 18, 24, 42: Customer cancellation request locks progress, reject twice works without outbox conflict")
    void cancellationRequestLocksFulfillmentAndRejectTwiceWorks() throws Exception {
        String userToken = login("user@banquethub.vn", "User@123");
        String adminToken = login("admin@banquethub.vn", "Admin@123");

        Long orderId = createOrder(userToken, 4);
        simulatePaid(orderId, userToken);

        // Validation: reason < 5 chars rejected (400)
        mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Hủy"))))
                .andExpect(status().isBadRequest());

        // Submit valid request
        MvcResult req1 = mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Khách cần dời lịch tổ chức tiệc"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("PENDING_REVIEW"))
                .andReturn();
        Long req1Id = objectMapper.readTree(req1.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Duplicate open request rejected (409)
        mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Gửi trùng yêu cầu"))))
                .andExpect(status().isConflict());

        // Progress transition blocked while PENDING_REVIEW (TC-STD-18)
        mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "PREPARING"))))
                .andExpect(status().isBadRequest());

        // Reject 1st request -> queues CANCELLATION_REJECTED
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + req1Id + "/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decisionNote", "Bếp đã nhập nguyên liệu tươi"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REJECTED"));

        // Submit 2nd request and reject again (TC-STD-42: partial unique index on email_outbox)
        MvcResult req2 = mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Thương lượng lại lần 2 với nhà hàng"))))
                .andExpect(status().isCreated())
                .andReturn();
        Long req2Id = objectMapper.readTree(req2.getResponse().getContentAsString()).path("data").path("id").asLong();

        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + req2Id + "/reject")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("decisionNote", "Vẫn không thể hủy lần 2"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REJECTED"));

        Integer rejectedEmails = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM email_outbox WHERE order_id = ? AND event_type = 'CANCELLATION_REJECTED'",
                Integer.class, orderId);
        assertThat(rejectedEmails).isEqualTo(2);

        // Progress unlocked after rejection
        mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("status", "PREPARING"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderStatus").value("PREPARING"));
    }

    @Test
    @DisplayName("TC-STD-19, 20, 37: Approve RESTOCK_INGREDIENTS, 2-step APPROVED_REFUND_PENDING -> REFUNDED, CashFlowReportService reflects refund")
    void approveRestockAndTwoStepRefundUpdatesCashFlow() throws Exception {
        String userToken = login("user@banquethub.vn", "User@123");
        String adminToken = login("admin@banquethub.vn", "Admin@123");

        Long orderId = createOrder(userToken, 5);
        simulatePaid(orderId, userToken);

        BigDecimal totalAmount = jdbcTemplate.queryForObject("SELECT total_amount FROM orders WHERE id = ?", BigDecimal.class, orderId);
        Long ingId = jdbcTemplate.queryForObject("SELECT ingredient_id FROM order_ingredient_consumptions WHERE order_id = ? LIMIT 1", Long.class, orderId);
        BigDecimal stockAfterPay = jdbcTemplate.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", BigDecimal.class, ingId);
        BigDecimal consumedQty = jdbcTemplate.queryForObject("SELECT quantity_used FROM order_ingredient_consumptions WHERE order_id = ? AND ingredient_id = ?", BigDecimal.class, orderId, ingId);

        MvcResult reqRes = mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancellation-requests")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Hủy hoàn kho và hoàn tiền 2 bước"))))
                .andExpect(status().isCreated())
                .andReturn();
        Long reqId = objectMapper.readTree(reqRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Admin Overview & Admin Orders must immediately mark and count the pending cancellation request
        mockMvc.perform(get("/api/v1/admin/overview")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.pendingCancellationRequests").value(org.hamcrest.Matchers.greaterThanOrEqualTo(1)));

        mockMvc.perform(get("/api/v1/admin/orders")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("hasCancellationRequest", "true"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.content[?(@.id == " + orderId + ")].openCancellationRequestStatus").value("PENDING_REVIEW"))
                .andExpect(jsonPath("$.data.content[?(@.id == " + orderId + ")].openCancellationRequestId").value(reqId.intValue()));

        // Out-of-range refundAmount > totalAmount rejected (400)
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "stockResolution", "RESTOCK_INGREDIENTS",
                                "refundAmount", totalAmount.add(BigDecimal.valueOf(1000)),
                                "refundNow", false,
                                "refundMethod", "BANK_TRANSFER"
                        ))))
                .andExpect(status().isBadRequest());

        // Approve with refundNow = false (2-step)
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/approve")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "decisionNote", "Đồng ý hủy, chờ kế toán chuyển khoản",
                                "stockResolution", "RESTOCK_INGREDIENTS",
                                "refundAmount", totalAmount,
                                "refundNow", false,
                                "refundMethod", "BANK_TRANSFER"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("APPROVED_REFUND_PENDING"));

        // Stock restocked and restocked = TRUE
        BigDecimal stockAfterApprove = jdbcTemplate.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", BigDecimal.class, ingId);
        assertThat(stockAfterApprove).isEqualByComparingTo(stockAfterPay.add(consumedQty));
        Boolean restockedFlag = jdbcTemplate.queryForObject(
                "SELECT restocked FROM order_ingredient_consumptions WHERE order_id = ? AND ingredient_id = ?",
                Boolean.class, orderId, ingId);
        assertThat(restockedFlag).isTrue();

        // Mark refunded without reference on BANK_TRANSFER rejected (400)
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/mark-refunded")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "refundMethod", "BANK_TRANSFER",
                                "refundReference", ""
                        ))))
                .andExpect(status().isBadRequest());

        // Mark refunded with reference succeeds
        mockMvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/mark-refunded")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "refundMethod", "BANK_TRANSFER",
                                "refundReference", "FT-REFUND-20261208"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("REFUNDED"));

        String orderPayStatus = jdbcTemplate.queryForObject("SELECT payment_status FROM orders WHERE id = ?", String.class, orderId);
        assertThat(orderPayStatus).isEqualTo("REFUNDED");

        String today = LocalDate.now(VN_ZONE).toString();
        mockMvc.perform(get("/api/v1/admin/reports/cash-flow")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", today)
                        .param("endDate", today))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.refundedToCustomers").isNumber());
    }

    @Test
    @DisplayName("TC-STD-15: Cancel PENDING_PAYMENT when SePay reports CAPTURED settles PAID and blocks cancellation")
    void cancelPendingWhenSePayCapturedSettlesOrderInstead() throws Exception {
        String userToken = login("user@banquethub.vn", "User@123");
        Long orderId = createOrder(userToken, 6);

        MvcResult payRes = mockMvc.perform(post("/api/v1/payments/sepay/create")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("orderId", orderId))))
                .andExpect(status().isOk())
                .andReturn();
        String ref = objectMapper.readTree(payRes.getResponse().getContentAsString()).path("data").path("transactionReference").asText();
        BigDecimal amount = jdbcTemplate.queryForObject("SELECT total_amount FROM orders WHERE id = ?", BigDecimal.class, orderId);

        String txDate = OffsetDateTime.now(VN_ZONE).format(java.time.format.DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss"));
        JsonNode orderNode = objectMapper.readTree("""
                {"order_invoice_number":"%s","order_status":"CAPTURED","order_currency":"VND","order_amount":"%s"}
                """.formatted(ref, amount.toPlainString()));
        JsonNode txNode = objectMapper.readTree("""
                {"id":"SEPAY-PROBE-999","transaction_type":"PAYMENT","transaction_status":"APPROVED","transaction_currency":"VND","transaction_amount":"%s","transaction_date":"%s"}
                """.formatted(amount.toPlainString(), txDate));

        Mockito.doReturn(new SePayQueryService.ProbeResult(SePayQueryService.ProbeOutcome.CAPTURED, orderNode, txNode, "CAPTURED"))
                .when(sePayQueryService).probeOrderStatus(anyString());

        mockMvc.perform(post("/api/v1/orders/" + orderId + "/cancel")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Thử hủy khi vừa chuyển khoản"))))
                .andExpect(status().isBadRequest());

        String statusAfter = jdbcTemplate.queryForObject("SELECT order_status FROM orders WHERE id = ?", String.class, orderId);
        assertThat(statusAfter).isEqualTo("PAID");
    }
}
