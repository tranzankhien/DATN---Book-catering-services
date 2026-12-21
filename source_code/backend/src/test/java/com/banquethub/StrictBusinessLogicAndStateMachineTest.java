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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử nghiêm khắc logic nghiệp vụ, máy trạng thái, tính toán tài chính, đồng bộ danh mục và IDOR.
 */
@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class StrictBusinessLogicAndStateMachineTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdReceiptIds = new ArrayList<>();
    private final List<Long> createdVoucherIds = new ArrayList<>();
    private final List<Long> createdDishIds = new ArrayList<>();
    private final List<Long> createdCategoryIds = new ArrayList<>();
    private final List<Long> createdUserIds = new ArrayList<>();
    private final List<Long> createdSavedMenuIds = new ArrayList<>();
    private BigDecimal savedPortionPctBackup;
    private BigDecimal savedPricePctBackup;

    @AfterEach
    void cleanup() {
        if (savedPortionPctBackup != null && savedPricePctBackup != null) {
            jdbcTemplate.update(
                    "UPDATE catering_booking_settings SET table10_portion_increase_percent = ?, table10_price_increase_percent = ? WHERE id = 1",
                    savedPortionPctBackup, savedPricePctBackup
            );
            savedPortionPctBackup = null;
            savedPricePctBackup = null;
        }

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

        for (Long rid : createdReceiptIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_id = ? AND reference_type IN ('STOCK_RECEIPT', 'STOCK_RECEIPT_CANCEL')", rid);
            jdbcTemplate.update("DELETE FROM stock_adjustments WHERE code LIKE ?", "ADJ-HPN-" + rid + "-%");
            jdbcTemplate.update("DELETE FROM stock_receipt_items WHERE receipt_id = ?", rid);
            jdbcTemplate.update("DELETE FROM stock_receipts WHERE id = ?", rid);
        }
        createdReceiptIds.clear();

        for (Long vid : createdVoucherIds) {
            jdbcTemplate.update("DELETE FROM voucher_usages WHERE voucher_id = ?", vid);
            jdbcTemplate.update("DELETE FROM vouchers WHERE id = ?", vid);
        }
        createdVoucherIds.clear();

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

        for (Long uid : createdUserIds) {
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

    private Long createAndPayOrder(String userToken) throws Exception {
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        OffsetDateTime eventDt = validCurrentWeekEventTime();
        MvcResult res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Strict Logic Guest",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", eventDt.toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh Logic",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long orderId = objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(orderId);

        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        var curWeekStart = com.banquethub.modules.reservations.entity.StockReservation.computeWeekStart(now);
        var curWeekEnd = com.banquethub.modules.reservations.entity.StockReservation.computeWeekEnd(curWeekStart);
        if (com.banquethub.modules.reservations.entity.StockReservation.computeWeekStart(eventDt).isAfter(curWeekStart)) {
            OffsetDateTime sameWeekEvent = now.plusMinutes(30);
            OffsetDateTime weekEndDt = curWeekEnd.atTime(23, 59, 0).atZone(VN_ZONE).toOffsetDateTime();
            if (sameWeekEvent.isAfter(weekEndDt)) sameWeekEvent = weekEndDt;
            jdbcTemplate.update("UPDATE orders SET event_date_time = ?, setup_date_time = ? WHERE id = ?",
                    java.sql.Timestamp.from(sameWeekEvent.toInstant()), java.sql.Timestamp.from(sameWeekEvent.minusHours(2).toInstant()), orderId);
            jdbcTemplate.update("UPDATE stock_reservations SET event_week_start = ?, event_week_end = ? WHERE order_id = ?",
                    curWeekStart, curWeekEnd, orderId);
        }

        mockMvc.perform(post("/api/v1/payments/orders/" + orderId + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());
        return orderId;
    }

    @Test
    @DisplayName("DASHBOARD BUG: Phân bố trạng thái đơn & cảnh báo vận hành phải tính đúng đơn PREPARING (không dùng CONFIRMED/PROCESSING ảo)")
    void dashboardOrderStatusAndAlertsMustReflectPreparingOrders() throws Exception {
        String userToken = loginCustomer();
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        Long orderId = createAndPayOrder(userToken);

        // Chuyển đơn PAID -> PREPARING
        mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderStatus").value("PREPARING"));

        LocalDate today = LocalDate.now(VN_ZONE);
        MvcResult statusRes = mockMvc.perform(get("/api/v1/admin/dashboard/order-status")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", today.minusDays(1).toString())
                        .param("endDate", today.plusDays(1).toString()))
                .andExpect(status().isOk())
                .andReturn();

        JsonNode dist = objectMapper.readTree(statusRes.getResponse().getContentAsString()).path("data");
        long preparingCount = 0;
        boolean hasPreparingStatus = false;
        for (JsonNode item : dist) {
            if ("PREPARING".equals(item.path("status").asText())) {
                hasPreparingStatus = true;
                preparingCount = item.path("count").asLong();
            }
        }
        SoftAssertions softly = new SoftAssertions();
        softly.assertThat(hasPreparingStatus)
                .as("Dashboard order-status phải có trạng thái PREPARING khớp enum OrderStatus (không dùng CONFIRMED/PROCESSING)")
                .isTrue();
        softly.assertThat(preparingCount)
                .as("Dashboard order-status phải đếm được đơn PREPARING vừa tạo")
                .isGreaterThanOrEqualTo(1L);

        // Kiểm tra cảnh báo vận hành /alerts
        MvcResult alertRes = mockMvc.perform(get("/api/v1/admin/dashboard/alerts")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode alerts = objectMapper.readTree(alertRes.getResponse().getContentAsString()).path("data");
        boolean hasOrderAlert = false;
        for (JsonNode a : alerts) {
            if ("ORDER".equals(a.path("category").asText())) {
                hasOrderAlert = true;
            }
        }
        softly.assertThat(hasOrderAlert)
                .as("Dashboard alerts phải hiển thị cảnh báo ORDER khi đang có đơn PAID/PREPARING cần vận hành")
                .isTrue();
        softly.assertAll();
    }

    @Test
    @DisplayName("STATE MACHINE BUG: Phiếu nhập kho đã CANCELLED không được phép sửa (PUT) hoặc xóa (DELETE)")
    void cancelledStockReceiptMustNotBeUpdatedOrDeleted() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long supplierId = jdbcTemplate.queryForObject("SELECT id FROM suppliers WHERE active = true ORDER BY id LIMIT 1", Long.class);
        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE active = true ORDER BY id LIMIT 1", Long.class);

        // Tạo và xác nhận ngay 1 phiếu nhập mới
        MvcResult createRes = mockMvc.perform(post("/api/v1/admin/stock-receipts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierId", supplierId,
                                "receiptDate", LocalDate.now(VN_ZONE).toString(),
                                "confirmImmediately", true,
                                "items", List.of(Map.of(
                                        "ingredientId", ingId,
                                        "quantity", new BigDecimal("1.000"),
                                        "unitPrice", new BigDecimal("50000")
                                ))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long receiptId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdReceiptIds.add(receiptId);

        // Hủy phiếu đã xác nhận -> trạng thái CANCELLED
        mockMvc.perform(post("/api/v1/admin/stock-receipts/" + receiptId + "/cancel")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reasonCategory", "WRONG_ITEM",
                                "reasonDetail", "Giao nhầm mặt hàng cần hủy phiếu",
                                "evidenceImageUrl", "/uploads/evidence/test-cancel.jpg"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        // Thử sửa phiếu CANCELLED qua PUT -> BẮT BUỘC phải trả 400!
        MvcResult putRes = mockMvc.perform(put("/api/v1/admin/stock-receipts/" + receiptId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierId", supplierId,
                                "receiptDate", LocalDate.now(VN_ZONE).toString(),
                                "confirmImmediately", false,
                                "items", List.of(Map.of(
                                        "ingredientId", ingId,
                                        "quantity", new BigDecimal("2.000"),
                                        "unitPrice", new BigDecimal("60000")
                                ))
                        ))))
                .andReturn();

        SoftAssertions softly = new SoftAssertions();
        softly.assertThat(putRes.getResponse().getStatus())
                .as("Không được phép cập nhật phiếu nhập đã ở trạng thái CANCELLED")
                .isEqualTo(400);

        // Thử xóa phiếu CANCELLED qua DELETE -> BẮT BUỘC phải trả 400!
        MvcResult delRes = mockMvc.perform(delete("/api/v1/admin/stock-receipts/" + receiptId)
                        .header("Authorization", "Bearer " + adminToken))
                .andReturn();

        softly.assertThat(delRes.getResponse().getStatus())
                .as("Không được phép xóa phiếu nhập đã ở trạng thái CANCELLED")
                .isEqualTo(400);
        softly.assertAll();
    }

    @Test
    @DisplayName("FINANCIAL BUG: Voucher không được chấp nhận maxDiscountAmount âm (làm tăng tiền đơn hàng) hoặc usageLimit <= 0")
    void voucherMustRejectNegativeMaxDiscountAndNonPositiveUsageLimit() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String codeNeg = "NEGMAX_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();

        // 1. maxDiscountAmount = -50000 phải bị từ chối với 400!
        MvcResult createNegRes = mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", codeNeg,
                                "name", "Voucher giảm âm",
                                "discountType", "PERCENTAGE",
                                "discountValue", new BigDecimal("10"),
                                "maxDiscountAmount", new BigDecimal("-50000"),
                                "minOrderAmount", BigDecimal.ZERO,
                                "usageLimit", 10,
                                "limitPerUser", 1,
                                "isActive", true
                        ))))
                .andReturn();

        if (createNegRes.getResponse().getStatus() == 201 || createNegRes.getResponse().getStatus() == 200) {
            Long vid = objectMapper.readTree(createNegRes.getResponse().getContentAsString()).path("data").path("id").asLong();
            createdVoucherIds.add(vid);
        }

        SoftAssertions softly = new SoftAssertions();
        softly.assertThat(createNegRes.getResponse().getStatus())
                .as("maxDiscountAmount âm (-50000) phải bị từ chối bằng 400 Bad Request, tránh tính thành phụ thu!")
                .isEqualTo(400);

        // 2. usageLimit = 0 hoặc -1 phải bị từ chối với 400!
        String codeZero = "ZEROLIM_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult createZeroRes = mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", codeZero,
                                "name", "Voucher usageLimit 0",
                                "discountType", "FIXED",
                                "discountValue", new BigDecimal("50000"),
                                "minOrderAmount", BigDecimal.ZERO,
                                "usageLimit", 0,
                                "limitPerUser", 1,
                                "isActive", true
                        ))))
                .andReturn();

        if (createZeroRes.getResponse().getStatus() == 201 || createZeroRes.getResponse().getStatus() == 200) {
            Long vid = objectMapper.readTree(createZeroRes.getResponse().getContentAsString()).path("data").path("id").asLong();
            createdVoucherIds.add(vid);
        }

        softly.assertThat(createZeroRes.getResponse().getStatus())
                .as("usageLimit <= 0 phải bị từ chối bằng 400 Bad Request")
                .isEqualTo(400);
        softly.assertAll();
    }

    @Test
    @DisplayName("IDEMPOTENCY BUG: Dùng lại Idempotency-Key với voucherCode khác phải bị từ chối")
    void idempotencyKeyWithDifferentVoucherCodeMustBeRejected() throws Exception {
        String userToken = loginCustomer();
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);

        String voucherCode = "IDEMP_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult vRes = mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", voucherCode,
                                "name", "Voucher Idempotency",
                                "discountType", "FIXED",
                                "discountValue", new BigDecimal("50000"),
                                "minOrderAmount", BigDecimal.ZERO,
                                "usageLimit", 10,
                                "limitPerUser", 2,
                                "isActive", true
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdVoucherIds.add(objectMapper.readTree(vRes.getResponse().getContentAsString()).path("data").path("id").asLong());

        String idempKey = "IDEMP-" + UUID.randomUUID();
        String eventDt = validCurrentWeekEventTime().toString();

        MvcResult firstOrder = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Idemp Tester",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", eventDt,
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh A",
                                "idempotencyKey", idempKey,
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdOrderIds.add(objectMapper.readTree(firstOrder.getResponse().getContentAsString()).path("data").path("id").asLong());

        // Gửi lại CÙNG idempotencyKey nhưng THÊM voucherCode -> payload khác, phải báo lỗi 400!
        MvcResult secondAttempt = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.ofEntries(
                                Map.entry("customerName", "Idemp Tester"),
                                Map.entry("customerPhone", "0912345678"),
                                Map.entry("customerEmail", "user@banquethub.vn"),
                                Map.entry("eventDateTime", eventDt),
                                Map.entry("tableCount", 1),
                                Map.entry("guestCount", 6),
                                Map.entry("guestsPerTable", 6),
                                Map.entry("eventLocation", "Sảnh A"),
                                Map.entry("voucherCode", voucherCode),
                                Map.entry("idempotencyKey", idempKey),
                                Map.entry("items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1)))
                        ))))
                .andReturn();

        assertThat(secondAttempt.getResponse().getStatus())
                .as("Tái sử dụng Idempotency-Key với voucherCode khác phải bị từ chối (400)")
                .isEqualTo(400);
    }

    @Test
    @DisplayName("CATALOG CONSISTENCY: Món thuộc danh mục ẩn không được lộ qua detail public, và PATCH status phải giữ đúng tỷ lệ giá Bàn 10")
    void inactiveCategoryDishHiddenAndTable10ScalingConsistentOnPatch() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String userToken = loginCustomer();
        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE active = true ORDER BY id LIMIT 1", Long.class);

        // Backup BookingSettings scaling %
        savedPortionPctBackup = jdbcTemplate.queryForObject(
                "SELECT table10_portion_increase_percent FROM catering_booking_settings WHERE id = 1", BigDecimal.class);
        savedPricePctBackup = jdbcTemplate.queryForObject(
                "SELECT table10_price_increase_percent FROM catering_booking_settings WHERE id = 1", BigDecimal.class);
        jdbcTemplate.update("UPDATE catering_booking_settings SET table10_price_increase_percent = 40.00 WHERE id = 1");

        // Tạo danh mục INACTIVE
        String catCode = "CAT_INACT_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult catRes = mockMvc.perform(post("/api/v1/admin/catalog/categories")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", catCode,
                                "name", "Danh mục ẩn",
                                "active", false
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long catId = objectMapper.readTree(catRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdCategoryIds.add(catId);

        // Tạo món ACTIVE trong danh mục INACTIVE với giá 100.000 đ (bàn 10 cấu hình +40% = 140.000 đ)
        String dishCode = "DSH_INACT_" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        MvcResult dishRes = mockMvc.perform(post("/api/v1/admin/catalog/dishes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", dishCode,
                                "name", "Món thuộc danh mục ẩn",
                                "price", new BigDecimal("100000"),
                                "categoryId", catId,
                                "status", "ACTIVE",
                                "recipeItems", List.of(Map.of("ingredientId", ingId, "quantity", new BigDecimal("0.100")))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long dishId = objectMapper.readTree(dishRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdDishIds.add(dishId);

        SoftAssertions softly = new SoftAssertions();
        // 1. Kiểm tra PATCH status trả về effectivePriceTable10 đúng theo cấu hình 40% (140000), không bị nhảy về mặc định 60% (160000)
        MvcResult patchRes = mockMvc.perform(patch("/api/v1/admin/catalog/dishes/" + dishId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"ACTIVE\"}"))
                .andExpect(status().isOk())
                .andReturn();
        BigDecimal eff10AfterPatch = objectMapper.readTree(patchRes.getResponse().getContentAsString())
                .path("data").path("effectivePriceTable10").decimalValue();
        softly.assertThat(eff10AfterPatch)
                .as("PATCH /status phải tính effectivePriceTable10 theo cấu hình BookingSettings (140,000), không dùng hardcode 60% (160,000)")
                .isEqualByComparingTo(new BigDecimal("140000.00"));

        // 2. Public detail món thuộc danh mục ẩn phải trả 404 (nhất quán với GET /catalog/dishes)
        MvcResult pubDetailRes = mockMvc.perform(get("/api/v1/catalog/dishes/" + dishId)).andReturn();
        softly.assertThat(pubDetailRes.getResponse().getStatus())
                .as("GET /api/v1/catalog/dishes/{id} không được trả món thuộc danh mục đã ẩn (active=false)")
                .isEqualTo(404);

        // 3. Đặt món thuộc danh mục ẩn phải bị chặn
        MvcResult orderRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Cat Check",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", validCurrentWeekEventTime().toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh B",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andReturn();
        if (orderRes.getResponse().getStatus() == 201) {
            createdOrderIds.add(objectMapper.readTree(orderRes.getResponse().getContentAsString()).path("data").path("id").asLong());
        }
        softly.assertThat(orderRes.getResponse().getStatus())
                .as("Không được phép đặt món thuộc danh mục đã ẩn")
                .isEqualTo(400);
        softly.assertAll();
    }

    @Test
    @DisplayName("IDOR PROTECTION: Khách hàng A không thể xem/hủy đơn hoặc thực đơn đã lưu của Khách hàng B")
    void strictCrossCustomerIdorProtection() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String userAToken = loginCustomer();
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);

        // Tạo Khách hàng B
        String emailB = "idor-cust-b-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        MvcResult uRes = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Customer B",
                                "email", emailB,
                                "password", "Secret@123",
                                "phone", "0912345688",
                                "role", "ROLE_USER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdUserIds.add(objectMapper.readTree(uRes.getResponse().getContentAsString()).path("data").path("id").asLong());

        MvcResult loginB = mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", emailB, "password", "Secret@123"))))
                .andExpect(status().isOk())
                .andReturn();
        String userBToken = objectMapper.readTree(loginB.getResponse().getContentAsString()).path("data").path("accessToken").asText();

        // Khách A tạo 1 đơn hàng và 1 saved menu
        MvcResult ordRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Customer A",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", validCurrentWeekEventTime().toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh A",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long orderAId = objectMapper.readTree(ordRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(orderAId);

        MvcResult smRes = mockMvc.perform(post("/api/v1/customer/saved-menus")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Menu riêng của A",
                                "defaultTableCount", 2,
                                "defaultGuestsPerTable", 6,
                                "defaultGuestCount", 12,
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long savedMenuAId = objectMapper.readTree(smRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdSavedMenuIds.add(savedMenuAId);

        // Khách B cố tình truy cập đơn và saved menu của Khách A -> bị chặn!
        mockMvc.perform(get("/api/v1/orders/" + orderAId).header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/orders/" + orderAId + "/cancel")
                        .header("Authorization", "Bearer " + userBToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"IDOR\"}"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(get("/api/v1/orders/" + orderAId + "/payment-status").header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/customer/saved-menus/" + savedMenuAId).header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/v1/customer/saved-menus/" + savedMenuAId).header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());
    }
}
