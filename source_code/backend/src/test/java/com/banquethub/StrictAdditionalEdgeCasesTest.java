package com.banquethub;

import com.banquethub.modules.reservations.service.ReservationExpiryScheduler;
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
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử nghiêm khắc các edge case bổ sung: thanh toán sandbox/open redirect,
 * xuất kho, nhân sự/chấm công/xóa user, thực đơn/danh mục ẩn, saved menu và sort/preview.
 */
@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class StrictAdditionalEdgeCasesTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private ReservationExpiryScheduler reservationExpiryScheduler;

    private final List<Long> createdExportRequestIds = new ArrayList<>();
    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdVoucherIds = new ArrayList<>();
    private final List<Long> createdMenuIds = new ArrayList<>();
    private final List<Long> createdDishIds = new ArrayList<>();
    private final List<Long> createdCategoryIds = new ArrayList<>();
    private final List<Long> createdSavedMenuIds = new ArrayList<>();
    private final List<Long> createdEmployeeIds = new ArrayList<>();
    private final List<Long> createdUserIds = new ArrayList<>();
    private final Map<Long, BigDecimal> ingredientStockBackups = new HashMap<>();

    @AfterEach
    void cleanup() {
        for (Map.Entry<Long, BigDecimal> entry : ingredientStockBackups.entrySet()) {
            jdbcTemplate.update("UPDATE ingredients SET current_stock = ? WHERE id = ?", entry.getValue(), entry.getKey());
        }
        ingredientStockBackups.clear();

        for (Long reqId : createdExportRequestIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type = 'STOCK_EXPORT_REQUEST' AND reference_id = ?", reqId);
            jdbcTemplate.update("DELETE FROM stock_export_batch_items WHERE batch_id IN (SELECT id FROM stock_export_batches WHERE request_id = ?)", reqId);
            jdbcTemplate.update("DELETE FROM stock_export_batches WHERE request_id = ?", reqId);
            jdbcTemplate.update("DELETE FROM stock_export_request_items WHERE request_id = ?", reqId);
            jdbcTemplate.update("DELETE FROM stock_export_requests WHERE id = ?", reqId);
        }
        createdExportRequestIds.clear();

        for (Long smId : createdSavedMenuIds) {
            jdbcTemplate.update("DELETE FROM customer_saved_menu_items WHERE saved_menu_id = ?", smId);
            jdbcTemplate.update("DELETE FROM customer_saved_menus WHERE id = ?", smId);
        }
        createdSavedMenuIds.clear();

        for (Long orderId : createdOrderIds) {
            jdbcTemplate.update(
                    "UPDATE ingredients i SET current_stock = current_stock + COALESCE((" +
                            "SELECT SUM(oic.quantity_used) FROM order_ingredient_consumptions oic " +
                            "WHERE oic.order_id = ? AND oic.ingredient_id = i.id AND oic.restocked = FALSE" +
                            "), 0) WHERE EXISTS (SELECT 1 FROM order_ingredient_consumptions oic WHERE oic.order_id = ? AND oic.ingredient_id = i.id AND oic.restocked = FALSE)",
                    orderId, orderId);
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

        for (Long vid : createdVoucherIds) {
            jdbcTemplate.update("DELETE FROM voucher_usages WHERE voucher_id = ?", vid);
            jdbcTemplate.update("DELETE FROM vouchers WHERE id = ?", vid);
        }
        createdVoucherIds.clear();

        for (Long mid : createdMenuIds) {
            jdbcTemplate.update("DELETE FROM menu_items WHERE menu_id = ?", mid);
            jdbcTemplate.update("DELETE FROM menus WHERE id = ?", mid);
        }
        createdMenuIds.clear();

        for (Long did : createdDishIds) {
            jdbcTemplate.update("DELETE FROM dish_price_histories WHERE dish_id = ?", did);
            jdbcTemplate.update("DELETE FROM recipe_items WHERE dish_id = ?", did);
            jdbcTemplate.update("DELETE FROM dishes WHERE id = ?", did);
        }
        createdDishIds.clear();

        for (Long cid : createdCategoryIds) {
            jdbcTemplate.update("DELETE FROM dish_categories WHERE id = ?", cid);
        }
        createdCategoryIds.clear();

        for (Long eid : createdEmployeeIds) {
            jdbcTemplate.update("DELETE FROM attendances WHERE employee_id = ?", eid);
            jdbcTemplate.update("DELETE FROM employees WHERE id = ?", eid);
        }
        createdEmployeeIds.clear();

        for (Long uid : createdUserIds) {
            jdbcTemplate.update("DELETE FROM customer_saved_menu_items WHERE saved_menu_id IN (SELECT id FROM customer_saved_menus WHERE user_id = ?)", uid);
            jdbcTemplate.update("DELETE FROM customer_saved_menus WHERE user_id = ?", uid);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", uid);
        }
        createdUserIds.clear();
    }

    private String loginCustomer() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"user@banquethub.vn\",\"password\":\"User@123\"}"))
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

    private Long createOrder(String userToken, String voucherCode) throws Exception {
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        Map<String, Object> body = new HashMap<>();
        body.put("customerName", "Edge Case Guest");
        body.put("customerPhone", "0912345678");
        body.put("customerEmail", "user@banquethub.vn");
        body.put("eventDateTime", validCurrentWeekEventTime().toString());
        body.put("tableCount", 1);
        body.put("guestCount", 6);
        body.put("guestsPerTable", 6);
        body.put("eventLocation", "Sảnh Edge");
        body.put("items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1)));
        if (voucherCode != null) {
            body.put("voucherCode", voucherCode);
        }

        MvcResult res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(body)))
                .andExpect(status().isCreated())
                .andReturn();
        Long orderId = objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(orderId);
        return orderId;
    }

    @Test
    @DisplayName("PAYMENT BUGS: Không cho sandbox-pay đơn CANCELLED/EXPIRED (hoặc làm mất voucher usage), và chặn Open Redirect returnUrl")
    void sandboxPayLifecycleAndOpenRedirectMustBeBlocked() throws Exception {
        String userToken = loginCustomer();
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        SoftAssertions softly = new SoftAssertions();

        // 1. Tạo đơn rồi hủy -> simulate-sandbox-pay phải trả về 400 (không được tạo transaction REVIEW_REQUIRED)
        Long cancelledOrderId = createOrder(userToken, null);
        mockMvc.perform(post("/api/v1/orders/" + cancelledOrderId + "/cancel")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Hủy trước khi test sandbox\"}"))
                .andExpect(status().isOk());

        MvcResult payCancelledRes = mockMvc.perform(post("/api/v1/payments/orders/" + cancelledOrderId + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andReturn();
        softly.assertThat(payCancelledRes.getResponse().getStatus())
                .as("Không được phép simulate-sandbox-pay trên đơn đã CANCELLED")
                .isEqualTo(400);
        Integer txOnCancelled = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM payment_transactions WHERE order_id = ?", Integer.class, cancelledOrderId);
        softly.assertThat(txOnCancelled)
                .as("Không được sinh PaymentTransaction (REVIEW_REQUIRED) trên đơn CANCELLED")
                .isZero();

        // 2. Tạo voucher 1 lượt + tạo đơn áp voucher -> cho đơn hết hạn qua ReservationExpiryScheduler -> simulate-sandbox-pay
        String vCode = "EXP_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult vRes = mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", vCode,
                                "name", "Voucher Expiry Test",
                                "discountType", "FIXED",
                                "discountValue", new BigDecimal("50000"),
                                "minOrderAmount", BigDecimal.ZERO,
                                "usageLimit", 1,
                                "limitPerUser", 1,
                                "isActive", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long voucherId = objectMapper.readTree(vRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdVoucherIds.add(voucherId);

        Long expiredOrderId = createOrder(userToken, vCode);
        jdbcTemplate.update("UPDATE orders SET payment_expires_at = NOW() - INTERVAL '2 minutes' WHERE id = ?", expiredOrderId);
        reservationExpiryScheduler.cleanupExpiredReservations();

        MvcResult payExpiredRes = mockMvc.perform(post("/api/v1/payments/orders/" + expiredOrderId + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andReturn();
        softly.assertThat(payExpiredRes.getResponse().getStatus())
                .as("Đơn đã EXPIRED không được phép simulate-sandbox-pay thành PAID")
                .isEqualTo(400);
        String expiredOrderStatus = jdbcTemplate.queryForObject("SELECT order_status FROM orders WHERE id = ?", String.class, expiredOrderId);
        Integer usedCountAfter = jdbcTemplate.queryForObject("SELECT used_count FROM vouchers WHERE id = ?", Integer.class, voucherId);
        if ("PAID".equals(expiredOrderStatus)) {
            softly.assertThat(usedCountAfter)
                    .as("Nếu đơn EXPIRED chuyển PAID, voucher used_count không được bị bỏ quên về 0")
                    .isEqualTo(1);
        }

        // 3. Open Redirect qua returnUrl ngoài domain
        Long openRedirectOrderId = createOrder(userToken, null);
        MvcResult createSepayRes = mockMvc.perform(post("/api/v1/payments/sepay/create")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", openRedirectOrderId,
                                "returnUrl", "https://evil-phishing.example/steal"
                        ))))
                .andReturn();
        softly.assertThat(createSepayRes.getResponse().getStatus())
                .as("returnUrl trỏ sang domain lạ ngoài whitelist phải bị từ chối (400)")
                .isEqualTo(400);
        if (createSepayRes.getResponse().getStatus() == 200) {
            String successUrl = objectMapper.readTree(createSepayRes.getResponse().getContentAsString())
                    .path("data").path("fields").path("success_url").asText("");
            softly.assertThat(successUrl)
                    .as("success_url không được chứa domain độc hại do client truyền vào")
                    .doesNotContain("evil-phishing.example");
        }

        softly.assertAll();
    }

    @Test
    @DisplayName("STOCK EXPORT BUGS: Chặn lập phiếu xuất kho cho đơn chưa thanh toán và chặn xuất vượt số lượng yêu cầu")
    void stockExportRequestMustRejectUnpaidOrdersAndOverIssuing() throws Exception {
        String userToken = loginCustomer();
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        SoftAssertions softly = new SoftAssertions();

        Map<String, Object> ingRow = jdbcTemplate.queryForMap(
                "SELECT id, current_stock FROM ingredients WHERE active = true AND current_stock >= 20 ORDER BY id LIMIT 1");
        Long ingId = ((Number) ingRow.get("id")).longValue();
        BigDecimal initialStock = (BigDecimal) ingRow.get("current_stock");
        ingredientStockBackups.put(ingId, initialStock);

        // 1. Lập phiếu xuất kho gắn vào đơn PENDING_PAYMENT (chưa thanh toán)
        Long unpaidOrderId = createOrder(userToken, null);
        MvcResult unpaidExportRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", unpaidOrderId,
                                "recipientName", "Bếp trưởng Test",
                                "recipientRole", "Bếp nóng",
                                "purpose", "Xuất thử cho đơn chưa thanh toán",
                                "neededAt", validCurrentWeekEventTime().toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 1))
                        ))))
                .andReturn();
        if (unpaidExportRes.getResponse().getStatus() == 201) {
            createdExportRequestIds.add(objectMapper.readTree(unpaidExportRes.getResponse().getContentAsString()).path("data").path("id").asLong());
        }
        softly.assertThat(unpaidExportRes.getResponse().getStatus())
                .as("Không được lập phiếu xuất kho cho đơn chưa thanh toán (PENDING_PAYMENT)")
                .isEqualTo(400);

        // 2. Tạo phiếu xuất độc lập yêu cầu 1.000 đơn vị, sau đó xuất vượt thành 5.000 đơn vị
        MvcResult createReqRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "recipientName", "Bếp trưởng Test",
                                "recipientRole", "Bếp nóng",
                                "purpose", "Kiểm tra xuất vượt định mức",
                                "neededAt", validCurrentWeekEventTime().toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long reqId = objectMapper.readTree(createReqRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdExportRequestIds.add(reqId);

        MvcResult overIssueRes = mockMvc.perform(post("/api/v1/admin/inventory/export-requests/" + reqId + "/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "handedOverTo", "Nhân viên nhận",
                                "note", "Xuất vượt 5 lần",
                                "finalizeAfterBatch", false,
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", 5))
                        ))))
                .andReturn();
        softly.assertThat(overIssueRes.getResponse().getStatus())
                .as("Không được phép xuất kho vượt quá số lượng yêu cầu (5 > 1)")
                .isEqualTo(400);

        softly.assertAll();
    }

    @Test
    @DisplayName("HR & USER INTEGRITY BUGS: Validate SĐT admin user, giữ nguyên userId khi sửa nhân viên, xóa user có saved menu sạch sẽ, chặn chấm công nhân viên INACTIVE")
    void userAndEmployeeAndAttendanceIntegrityMustBeEnforced() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        SoftAssertions softly = new SoftAssertions();

        // 1. Admin tạo user với SĐT rác "abc-not-phone"
        String badPhoneEmail = "badphone-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        MvcResult createBadPhoneRes = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Bad Phone User",
                                "email", badPhoneEmail,
                                "password", "Secret@123",
                                "phone", "abc-not-phone",
                                "role", "ROLE_USER"
                        ))))
                .andReturn();
        if (createBadPhoneRes.getResponse().getStatus() == 201) {
            createdUserIds.add(objectMapper.readTree(createBadPhoneRes.getResponse().getContentAsString()).path("data").path("id").asLong());
        }
        softly.assertThat(createBadPhoneRes.getResponse().getStatus())
                .as("POST /api/v1/admin/users phải từ chối số điện thoại sai định dạng")
                .isEqualTo(400);

        // 2. Tạo user hợp lệ + saved menu -> xóa user không được nổ 409 DATA_INTEGRITY_VIOLATION
        String savedMenuOwnerEmail = "sm-owner-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        MvcResult ownerRes = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Saved Menu Owner",
                                "email", savedMenuOwnerEmail,
                                "password", "Secret@123",
                                "phone", "0912345689",
                                "role", "ROLE_USER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long ownerId = objectMapper.readTree(ownerRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(ownerId);

        MvcResult ownerLogin = mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", savedMenuOwnerEmail, "password", "Secret@123"))))
                .andExpect(status().isOk())
                .andReturn();
        String ownerToken = objectMapper.readTree(ownerLogin.getResponse().getContentAsString()).path("data").path("accessToken").asText();

        MvcResult smRes = mockMvc.perform(post("/api/v1/customer/saved-menus")
                        .header("Authorization", "Bearer " + ownerToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Saved menu before delete",
                                "defaultTableCount", 2,
                                "defaultGuestsPerTable", 6,
                                "defaultGuestCount", 12,
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdSavedMenuIds.add(objectMapper.readTree(smRes.getResponse().getContentAsString()).path("data").path("id").asLong());

        MvcResult deleteOwnerRes = mockMvc.perform(delete("/api/v1/admin/users/" + ownerId)
                        .header("Authorization", "Bearer " + adminToken))
                .andReturn();
        softly.assertThat(deleteOwnerRes.getResponse().getStatus())
                .as("Xóa user chỉ có customer_saved_menus không được lỗi FK 409/500")
                .isIn(200, 400);

        // 3. Tạo employee liên kết với user, rồi PUT update nhân viên nhưng bỏ trống userId -> không được tự ý gỡ userId
        String empEmail = "emp-link-" + UUID.randomUUID().toString().substring(0, 8) + "@banquethub.vn";
        MvcResult empUserRes = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Employee Linked",
                                "email", empEmail,
                                "password", "Secret@123",
                                "phone", "0912345690",
                                "role", "ROLE_EMPLOYEE"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long empUserId = objectMapper.readTree(empUserRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(empUserId);

        MvcResult createEmpRes = mockMvc.perform(post("/api/v1/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "userId", empUserId,
                                "fullName", "Nhân viên liên kết",
                                "phone", "0912345690",
                                "email", empEmail,
                                "position", "Phục vụ",
                                "hireDate", LocalDate.now().toString(),
                                "baseSalary", new BigDecimal("8000000")
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long empId = objectMapper.readTree(createEmpRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdEmployeeIds.add(empId);

        MvcResult updateEmpRes = mockMvc.perform(put("/api/v1/admin/employees/" + empId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Nhân viên sau cập nhật",
                                "phone", "0912345690",
                                "email", empEmail,
                                "position", "Tổ trưởng",
                                "hireDate", LocalDate.now().toString(),
                                "baseSalary", new BigDecimal("9500000")
                        ))))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode linkedUserNode = objectMapper.readTree(updateEmpRes.getResponse().getContentAsString()).path("data").path("userId");
        softly.assertThat(linkedUserNode.isNull() ? null : linkedUserNode.asLong())
                .as("Cập nhật thông tin nhân viên không truyền userId không được tự ý gỡ liên kết tài khoản")
                .isEqualTo(empUserId);

        // 4. Chuyển nhân viên sang INACTIVE rồi chấm công -> phải từ chối 400
        mockMvc.perform(patch("/api/v1/admin/employees/" + empId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"INACTIVE\"}"))
                .andExpect(status().isOk());

        MvcResult attRes = mockMvc.perform(put("/api/v1/admin/attendance/" + empId + "/" + LocalDate.now())
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"attendanceStatus\":\"PRESENT\",\"note\":\"Chấm nhầm nhân viên đã nghỉ\"}"))
                .andReturn();
        softly.assertThat(attRes.getResponse().getStatus())
                .as("Không được phép chấm công cho nhân viên trạng thái INACTIVE")
                .isEqualTo(400);

        softly.assertAll();
    }

    @Test
    @DisplayName("MENU & SAVED MENU BUGS: Không kích hoạt Menu chứa món thuộc danh mục ẩn, saved-menu auto-scale khi đổi số bàn, chặn 15 khách cho bàn 6")
    void menuActivationAndSavedMenuScalingConsistency() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String userToken = loginCustomer();
        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE active = true ORDER BY id LIMIT 1", Long.class);
        Long activeDishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        SoftAssertions softly = new SoftAssertions();

        // 1. Tạo category INACTIVE + dish ACTIVE + Menu -> PATCH status ACTIVE phải bị chặn
        String suffix = UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult catRes = mockMvc.perform(post("/api/v1/admin/catalog/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", "CAT_HM_" + suffix,
                                "name", "Cat Hidden Menu " + suffix,
                                "description", "Hidden cat",
                                "displayOrder", 99,
                                "active", false
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long catId = objectMapper.readTree(catRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdCategoryIds.add(catId);

        MvcResult dishRes = mockMvc.perform(post("/api/v1/admin/catalog/dishes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", "DSH_HC_" + suffix,
                                "name", "Dish Hidden Cat " + suffix,
                                "categoryId", catId,
                                "price", new BigDecimal("100000"),
                                "status", "ACTIVE",
                                "recipeItems", List.of(Map.of("ingredientId", ingId, "quantity", new BigDecimal("0.200")))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long hiddenCatDishId = objectMapper.readTree(dishRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdDishIds.add(hiddenCatDishId);

        MvcResult menuRes = mockMvc.perform(post("/api/v1/admin/menus")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Menu Cat Hidden " + suffix,
                                "description", "Test hidden category inside active menu",
                                "items", List.of(Map.of("dishId", hiddenCatDishId, "quantityPerTable", 1, "displayOrder", 0))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long menuId = objectMapper.readTree(menuRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdMenuIds.add(menuId);

        MvcResult activateMenuRes = mockMvc.perform(patch("/api/v1/admin/menus/" + menuId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACTIVE\"}"))
                .andReturn();
        softly.assertThat(activateMenuRes.getResponse().getStatus())
                .as("Không được kích hoạt ACTIVE cho thực đơn chứa món thuộc danh mục đã ẩn")
                .isEqualTo(400);

        // 2. SavedMenu: tạo 5 bàn x 6 khách (30 khách), sau đó PUT đổi defaultTableCount = 10 và không gửi defaultGuestCount
        MvcResult smCreateRes = mockMvc.perform(post("/api/v1/customer/saved-menus")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Menu Scale Test " + suffix,
                                "defaultTableCount", 5,
                                "defaultGuestsPerTable", 6,
                                "defaultGuestCount", 30,
                                "items", List.of(Map.of("dishId", activeDishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long savedMenuId = objectMapper.readTree(smCreateRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdSavedMenuIds.add(savedMenuId);

        MvcResult smUpdateRes = mockMvc.perform(put("/api/v1/customer/saved-menus/" + savedMenuId)
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Menu Scale Test Updated " + suffix,
                                "defaultTableCount", 10,
                                "items", List.of(Map.of("dishId", activeDishId, "quantityPerTable", 1))
                        ))))
                .andReturn();
        softly.assertThat(smUpdateRes.getResponse().getStatus())
                .as("Đổi số bàn SavedMenu từ 5 lên 10 khi không truyền defaultGuestCount phải tự tính lại thành 60 và trả 200")
                .isEqualTo(200);

        // 3. SavedMenu: không truyền defaultGuestsPerTable (mặc định 6 khách/bàn), 1 bàn nhưng truyền 15 khách -> phải báo 400
        MvcResult smOverGuestRes = mockMvc.perform(post("/api/v1/customer/saved-menus")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Menu Over Guest " + suffix,
                                "defaultTableCount", 1,
                                "defaultGuestCount", 15,
                                "items", List.of(Map.of("dishId", activeDishId, "quantityPerTable", 1))
                        ))))
                .andReturn();
        if (smOverGuestRes.getResponse().getStatus() == 201) {
            createdSavedMenuIds.add(objectMapper.readTree(smOverGuestRes.getResponse().getContentAsString()).path("data").path("id").asLong());
        }
        softly.assertThat(smOverGuestRes.getResponse().getStatus())
                .as("1 bàn loại mặc định 6 khách không được phép lưu 15 khách")
                .isEqualTo(400);

        softly.assertAll();
    }

    @Test
    @DisplayName("SORT & PREVIEW BOUNDARY: Sort sai trên Employees/Payrolls không được trả 500, preview tableCount âm phải trả 400")
    void employeeAndPayrollInvalidSortMustReturn400Not500AndPreviewRejectsNegativeTables() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long menuId = jdbcTemplate.queryForObject("SELECT id FROM menus WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        SoftAssertions softly = new SoftAssertions();

        MvcResult empSortRes = mockMvc.perform(get("/api/v1/admin/employees")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("sort", "nonExistentField,asc"))
                .andReturn();
        softly.assertThat(empSortRes.getResponse().getStatus())
                .as("GET /api/v1/admin/employees?sort=nonExistentField phải trả 400, không được 500")
                .isEqualTo(400);

        MvcResult paySortRes = mockMvc.perform(get("/api/v1/admin/payrolls")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("sort", "nonExistentField,asc"))
                .andReturn();
        softly.assertThat(paySortRes.getResponse().getStatus())
                .as("GET /api/v1/admin/payrolls?sort=nonExistentField phải trả 400, không được 500")
                .isEqualTo(400);

        MvcResult previewNegRes = mockMvc.perform(get("/api/v1/menus/" + menuId + "/preview")
                        .param("tableCount", "-5"))
                .andReturn();
        softly.assertThat(previewNegRes.getResponse().getStatus())
                .as("GET /api/v1/menus/{id}/preview?tableCount=-5 phải trả 400, không được ép thành 1 và trả 200")
                .isEqualTo(400);

        softly.assertAll();
    }
}
