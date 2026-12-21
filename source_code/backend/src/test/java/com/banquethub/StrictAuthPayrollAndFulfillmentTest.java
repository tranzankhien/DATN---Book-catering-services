package com.banquethub;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.assertj.core.api.SoftAssertions;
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
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Bộ kiểm thử bổ sung đợt 3 cho mật khẩu (admin reset & change password),
 * kỳ lương & điều chỉnh lương, điều phối bếp khi còn phiếu xuất kho chưa phát hành,
 * và kiểm tra biên AI recommendation / employee self-service.
 */
@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class StrictAuthPayrollAndFulfillmentTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final List<Long> createdPeriodIds = new ArrayList<>();
    private final List<Long> createdEmployeeIds = new ArrayList<>();
    private final List<Long> createdExportRequestIds = new ArrayList<>();
    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdUserIds = new ArrayList<>();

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

        jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type IN ('ORDER', 'ORDER_CANCELLATION') AND reference_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester')");
        jdbcTemplate.update("DELETE FROM order_ingredient_consumptions WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester')");
        jdbcTemplate.update("DELETE FROM stock_export_request_items WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester'))");
        jdbcTemplate.update("DELETE FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester')");
        jdbcTemplate.update("DELETE FROM email_outbox WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester')");
        jdbcTemplate.update("DELETE FROM payment_transactions WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester')");
        jdbcTemplate.update("DELETE FROM order_status_histories WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester')");
        jdbcTemplate.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester'))");
        jdbcTemplate.update("DELETE FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester')");
        jdbcTemplate.update("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_name = 'Consumed Guard Tester')");
        jdbcTemplate.update("DELETE FROM orders WHERE customer_name = 'Consumed Guard Tester'");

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
            jdbcTemplate.update("DELETE FROM voucher_usages WHERE order_id = ?", orderId);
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

        for (Long pid : createdPeriodIds) {
            jdbcTemplate.update("DELETE FROM payroll_adjustment_audits WHERE payroll_period_id = ?", pid);
            jdbcTemplate.update("DELETE FROM payroll_adjustments WHERE payroll_period_id = ?", pid);
            jdbcTemplate.update("DELETE FROM salary_payments WHERE payroll_id IN (SELECT id FROM payrolls WHERE payroll_period_id = ?)", pid);
            jdbcTemplate.update("DELETE FROM payrolls WHERE payroll_period_id = ?", pid);
            jdbcTemplate.update("DELETE FROM payroll_periods WHERE id = ?", pid);
        }
        createdPeriodIds.clear();

        for (Long eid : createdEmployeeIds) {
            jdbcTemplate.update("DELETE FROM payroll_adjustment_audits WHERE employee_id = ?", eid);
            jdbcTemplate.update("DELETE FROM payroll_adjustments WHERE employee_id = ?", eid);
            jdbcTemplate.update("DELETE FROM attendances WHERE employee_id = ?", eid);
            jdbcTemplate.update("DELETE FROM employees WHERE id = ?", eid);
        }
        createdEmployeeIds.clear();

        for (Long uid : createdUserIds) {
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", uid);
        }
        createdUserIds.clear();
    }

    private String loginCustomer(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private String loginInternal(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/internal/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private OffsetDateTime validCurrentWeekEventTime() {
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        OffsetDateTime cand = now.plusHours(26).withMinute(0).withSecond(0).withNano(0);
        if (cand.getHour() < 8) cand = cand.withHour(10);
        else if (cand.getHour() > 20) cand = cand.plusDays(1).withHour(10);
        return cand;
    }

    @Test
    @DisplayName("PASSWORD BUGS: Admin reset-password và user change-password không được cho phép mật khẩu chỉ gồm khoảng trắng + 1 ký tự ('      a')")
    void adminResetPasswordAndUserChangePasswordMustRejectTrimmedOrWeakPasswords() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        SoftAssertions softly = new SoftAssertions();

        String email = "pwd-audit-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        MvcResult userRes = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Password Audit User",
                                "email", email,
                                "password", "StrongPass@123",
                                "phone", "0912345691",
                                "role", "ROLE_USER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long uid = objectMapper.readTree(userRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(uid);

        // 1. Admin đặt lại mật khẩu thành "      a" -> trim còn "a" (1 ký tự)
        MvcResult resetRes = mockMvc.perform(post("/api/v1/admin/users/" + uid + "/reset-password")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"newPassword\":\"      a\"}"))
                .andReturn();
        softly.assertThat(resetRes.getResponse().getStatus())
                .as("POST /api/v1/admin/users/{id}/reset-password với '      a' phải trả về 400, không được trim còn 'a'")
                .isEqualTo(400);

        // Khôi phục lại mật khẩu hợp lệ để kiểm tra luồng user change-password
        mockMvc.perform(post("/api/v1/admin/users/" + uid + "/reset-password")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"newPassword\":\"StrongPass@456\"}"))
                .andExpect(status().isOk());

        String userToken = loginCustomer(email, "StrongPass@456");

        // 2. User tự đổi mật khẩu sang "      a" (chứa khoảng trắng đầu và quá yếu)
        MvcResult changeRes = mockMvc.perform(post("/api/v1/users/change-password")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "currentPassword", "StrongPass@456",
                                "newPassword", "      a",
                                "confirmPassword", "      a"
                        ))))
                .andReturn();
        softly.assertThat(changeRes.getResponse().getStatus())
                .as("POST /api/v1/users/change-password với mật khẩu yếu '      a' phải trả về 400")
                .isEqualTo(400);

        softly.assertAll();
    }

    @Test
    @DisplayName("PAYROLL BOUNDARY BUGS: Chặn ngày công chuẩn > 31 (999) và chặn thêm điều chỉnh lương cho nhân viên INACTIVE")
    void payrollPeriodAndAdjustmentBoundaries() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        SoftAssertions softly = new SoftAssertions();

        // 1. Tạo kỳ lương với standardWorkdays = 999
        MvcResult absurdPeriodRes = mockMvc.perform(post("/api/v1/admin/payroll-periods")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "year", 2001,
                                "month", 5,
                                "standardWorkdays", new BigDecimal("999"),
                                "note", "Kỳ lương vô lý"
                        ))))
                .andReturn();
        if (absurdPeriodRes.getResponse().getStatus() == 201) {
            createdPeriodIds.add(objectMapper.readTree(absurdPeriodRes.getResponse().getContentAsString()).path("data").path("id").asLong());
        }
        softly.assertThat(absurdPeriodRes.getResponse().getStatus())
                .as("standardWorkdays = 999 vượt quá số ngày trong tháng phải bị từ chối (400)")
                .isEqualTo(400);

        // 2. Tạo kỳ lương hợp lệ + nhân viên INACTIVE -> thêm phụ cấp cho nhân viên INACTIVE phải bị chặn
        MvcResult validPeriodRes = mockMvc.perform(post("/api/v1/admin/payroll-periods")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "year", 2001,
                                "month", 6,
                                "standardWorkdays", new BigDecimal("26"),
                                "note", "Kỳ kiểm thử"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long periodId = objectMapper.readTree(validPeriodRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdPeriodIds.add(periodId);

        // Hồi quy: Tạo trùng kỳ lương 2001/06 phải bị chặn (409)
        mockMvc.perform(post("/api/v1/admin/payroll-periods")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "year", 2001,
                                "month", 6,
                                "standardWorkdays", new BigDecimal("26")
                        ))))
                .andExpect(status().isConflict());

        MvcResult empRes = mockMvc.perform(post("/api/v1/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Nhân viên nghỉ việc",
                                "phone", "0912345692",
                                "position", "Phục vụ",
                                "hireDate", LocalDate.of(2001, 1, 1).toString(),
                                "baseSalary", new BigDecimal("7000000")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long empId = objectMapper.readTree(empRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdEmployeeIds.add(empId);

        mockMvc.perform(patch("/api/v1/admin/employees/" + empId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"INACTIVE\"}"))
                .andExpect(status().isOk());

        MvcResult adjRes = mockMvc.perform(post("/api/v1/admin/payroll-adjustments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "employeeId", empId,
                                "payrollPeriodId", periodId,
                                "adjustmentType", "ALLOWANCE",
                                "name", "Phụ cấp thử cho nhân viên nghỉ",
                                "amount", new BigDecimal("500000")
                        ))))
                .andReturn();
        softly.assertThat(adjRes.getResponse().getStatus())
                .as("Không được thêm điều chỉnh lương cho nhân viên đang INACTIVE")
                .isEqualTo(400);

        softly.assertAll();
    }

    @Test
    @DisplayName("FULFILLMENT & CANCELLATION GUARD: Chặn chuyển PAID -> PREPARING khi còn phiếu xuất kho PENDING chưa xuất, và kiểm tra biên hoàn tiền")
    void orderFulfillmentAndCancellationStateGuards() throws Exception {
        String userToken = loginCustomer("user@banquethub.vn", "User@123");
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE active = true AND current_stock >= 20 ORDER BY id LIMIT 1", Long.class);
        SoftAssertions softly = new SoftAssertions();

        // 0. Đơn trong tuần hiện tại (CONSUMED) phải bị chặn lập thêm phiếu xuất kho gắn đơn để tránh trừ kho hai lần
        MvcResult consumedOrdRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Consumed Guard Tester",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", validCurrentWeekEventTime().toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh C1",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long consumedOrderId = objectMapper.readTree(consumedOrdRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(consumedOrderId);
        // Bảo đảm rơi vào tuần hiện tại kể cả khi chạy test vào ngày Chủ Nhật (minLeadTimeHours = 24h đẩy sang Thứ Hai tuần sau)
        LocalDate curWeekStart = com.banquethub.modules.reservations.entity.StockReservation.computeWeekStart(OffsetDateTime.now(VN_ZONE));
        LocalDate curWeekEnd = com.banquethub.modules.reservations.entity.StockReservation.computeWeekEnd(curWeekStart);
        OffsetDateTime sameWeekEvent = OffsetDateTime.now(VN_ZONE).plusMinutes(30);
        OffsetDateTime weekEndDt = curWeekEnd.atTime(23, 59, 0).atZone(VN_ZONE).toOffsetDateTime();
        if (sameWeekEvent.isAfter(weekEndDt)) sameWeekEvent = weekEndDt;
        jdbcTemplate.update("UPDATE orders SET event_date_time = ?, setup_date_time = ? WHERE id = ?",
                java.sql.Timestamp.from(sameWeekEvent.toInstant()), java.sql.Timestamp.from(sameWeekEvent.minusHours(2).toInstant()), consumedOrderId);
        jdbcTemplate.update("UPDATE stock_reservations SET event_week_start = ?, event_week_end = ? WHERE order_id = ?",
                curWeekStart, curWeekEnd, consumedOrderId);

        mockMvc.perform(post("/api/v1/payments/orders/" + consumedOrderId + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());
        mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", consumedOrderId,
                                "recipientName", "Bếp kiểm thử",
                                "purpose", "Thử xuất lần 2 trên đơn CONSUMED",
                                "neededAt", validCurrentWeekEventTime().minusHours(2).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 1))
                        ))))
                .andExpect(status().isBadRequest());

        // Tạo đơn tuần tương lai (WEEKLY_COMMITTED) & thanh toán
        OffsetDateTime futureEventTime = OffsetDateTime.now(VN_ZONE).plusDays(8).withHour(18).withMinute(0).withSecond(0).withNano(0);
        MvcResult ordRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Fulfillment Tester",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", futureEventTime.toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh C",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode ordData = objectMapper.readTree(ordRes.getResponse().getContentAsString()).path("data");
        Long orderId = ordData.path("id").asLong();
        BigDecimal totalAmount = ordData.path("totalAmount").decimalValue();
        createdOrderIds.add(orderId);

        mockMvc.perform(post("/api/v1/payments/orders/" + orderId + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        // Lập phiếu xuất kho PENDING gắn vào đơn này (chưa xuất đợt nào)
        MvcResult expRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "recipientName", "Bếp kiểm thử",
                                "purpose", "Kiểm tra điều phối khi phiếu xuất chưa hoàn tất",
                                "neededAt", futureEventTime.minusHours(2).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdExportRequestIds.add(objectMapper.readTree(expRes.getResponse().getContentAsString()).path("data").path("id").asLong());

        // 1. Chuyển PAID -> PREPARING khi phiếu xuất kho của chính đơn vẫn đang PENDING
        MvcResult prepRes = mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andReturn();
        softly.assertThat(prepRes.getResponse().getStatus())
                .as("Đơn trong tuần đã lập phiếu xuất kho nhưng phiếu đang PENDING thì chưa được chuyển sang PREPARING")
                .isEqualTo(400);

        // 2. Hồi quy: Admin hủy và hoàn tiền vượt quá tổng đơn hàng phải bị từ chối (400)
        mockMvc.perform(post("/api/v1/admin/orders/" + orderId + "/cancel-and-refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reason", "Hoàn quá số tiền",
                                "stockResolution", "RESTOCK_INGREDIENTS",
                                "refundAmount", totalAmount.add(new BigDecimal("100000")),
                                "refundNow", true,
                                "refundMethod", "CASH"
                        ))))
                .andExpect(status().isBadRequest());

        softly.assertAll();
    }

    @Test
    @DisplayName("REGRESSION BOUNDARY: AI recommendation từ chối ngân sách <= 0 / tableCount = 0; Employee self-service từ chối month=13 bằng 400")
    void aiRecommendationAndEmployeeSelfServiceRegression() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String userToken = loginCustomer("user@banquethub.vn", "User@123");

        String empEmail = "self-svc-" + UUID.randomUUID().toString().substring(0, 8) + "@banquethub.vn";
        MvcResult empUserRes = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Self Service Emp",
                                "email", empEmail,
                                "password", "StrongPass@123",
                                "phone", "0912345693",
                                "role", "ROLE_EMPLOYEE"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long empUserId = objectMapper.readTree(empUserRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(empUserId);

        MvcResult empRecRes = mockMvc.perform(post("/api/v1/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "userId", empUserId,
                                "fullName", "Nhân viên tự phục vụ",
                                "phone", "0912345693",
                                "position", "Phục vụ",
                                "hireDate", LocalDate.of(2025, 1, 1).toString(),
                                "baseSalary", new BigDecimal("8000000")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdEmployeeIds.add(objectMapper.readTree(empRecRes.getResponse().getContentAsString()).path("data").path("id").asLong());

        String empToken = loginInternal(empEmail, "StrongPass@123");

        mockMvc.perform(post("/api/v1/ai/menu/recommendations")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "requestText", "Tiệc gia đình",
                                "tableCount", 0,
                                "guestsPerTable", 6,
                                "budgetAmount", 0
                        ))))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/v1/employee/me/attendance")
                        .header("Authorization", "Bearer " + empToken)
                        .param("year", "2026")
                        .param("month", "13"))
                .andExpect(status().isBadRequest());
    }
}
