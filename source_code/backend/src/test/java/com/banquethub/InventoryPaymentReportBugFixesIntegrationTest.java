package com.banquethub;

import com.banquethub.modules.payments.config.SePayConfig;
import com.banquethub.modules.reports.dto.CashFlowReportResponse;
import com.banquethub.modules.reports.dto.DashboardOverviewResponse;
import com.banquethub.modules.reports.dto.ProfitReportResponse;
import com.banquethub.modules.reports.dto.RevenueSummaryResponse;
import com.banquethub.modules.reports.dto.TimeSeriesPoint;
import com.banquethub.modules.reports.service.CashFlowReportService;
import com.banquethub.modules.reports.service.DashboardService;
import com.banquethub.modules.reports.service.ProfitReportService;
import com.banquethub.modules.reports.service.RevenueReportService;
import com.banquethub.modules.reservations.entity.StockReservation;
import com.banquethub.modules.reservations.service.ReservationExpiryScheduler;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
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
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class InventoryPaymentReportBugFixesIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired private MockMvc mockMvc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private SePayConfig sePayConfig;
    @Autowired private ReservationExpiryScheduler expiryScheduler;
    @Autowired private RevenueReportService revenueReportService;
    @Autowired private ProfitReportService profitReportService;
    @Autowired private DashboardService dashboardService;
    @Autowired private CashFlowReportService cashFlowReportService;

    private final List<Long> createdExportIds = new ArrayList<>();
    private final List<Long> createdReceiptIds = new ArrayList<>();
    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdDishIds = new ArrayList<>();
    private final List<Long> createdIngredientIds = new ArrayList<>();
    private final List<Long> createdSupplierIds = new ArrayList<>();

    @BeforeEach
    void cleanStaleFixtures() {
        String orphanWhere = "customer_name IN ('Khách K01', 'Khách X01 X02', 'Khách X03', 'Khách Q01')";
        jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type = 'STOCK_EXPORT_REQUEST' AND reference_id IN (SELECT id FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ") OR recipient_name IN ('Bếp lẻ', 'Bếp tiệc K04'))");
        jdbcTemplate.update("DELETE FROM stock_export_batch_items WHERE batch_id IN (SELECT id FROM stock_export_batches WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ") OR recipient_name IN ('Bếp lẻ', 'Bếp tiệc K04')))");
        jdbcTemplate.update("DELETE FROM stock_export_batches WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ") OR recipient_name IN ('Bếp lẻ', 'Bếp tiệc K04'))");
        jdbcTemplate.update("DELETE FROM stock_export_request_items WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ") OR recipient_name IN ('Bếp lẻ', 'Bếp tiệc K04'))");
        jdbcTemplate.update("DELETE FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ") OR recipient_name IN ('Bếp lẻ', 'Bếp tiệc K04')");
        jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type IN ('ORDER', 'ORDER_CANCELLATION') AND reference_id IN (SELECT id FROM orders WHERE " + orphanWhere + ")");
        jdbcTemplate.update("DELETE FROM email_outbox WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ")");
        jdbcTemplate.update("DELETE FROM order_cancellation_requests WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ")");
        jdbcTemplate.update("DELETE FROM payment_transactions WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ")");
        jdbcTemplate.update("DELETE FROM order_ingredient_consumptions WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ")");
        jdbcTemplate.update("DELETE FROM order_status_histories WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ")");
        jdbcTemplate.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + "))");
        jdbcTemplate.update("DELETE FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ")");
        jdbcTemplate.update("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE " + orphanWhere + ")");
        jdbcTemplate.update("DELETE FROM orders WHERE " + orphanWhere);

        jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type IN ('STOCK_RECEIPT', 'STOCK_RECEIPT_CANCEL') AND reference_id IN (SELECT id FROM stock_receipts WHERE code LIKE 'PN-LEG-%' OR supplier_id IN (SELECT id FROM suppliers WHERE code LIKE 'SUP-BF-%'))");
        jdbcTemplate.update("DELETE FROM supplier_payments WHERE stock_receipt_id IN (SELECT id FROM stock_receipts WHERE code LIKE 'PN-LEG-%' OR supplier_id IN (SELECT id FROM suppliers WHERE code LIKE 'SUP-BF-%'))");
        jdbcTemplate.update("DELETE FROM stock_receipt_items WHERE receipt_id IN (SELECT id FROM stock_receipts WHERE code LIKE 'PN-LEG-%' OR supplier_id IN (SELECT id FROM suppliers WHERE code LIKE 'SUP-BF-%'))");
        jdbcTemplate.update("DELETE FROM stock_receipts WHERE code LIKE 'PN-LEG-%' OR supplier_id IN (SELECT id FROM suppliers WHERE code LIKE 'SUP-BF-%')");

        jdbcTemplate.update("DELETE FROM recipe_items WHERE dish_id IN (SELECT id FROM dishes WHERE code LIKE 'DSH-BF-%')");
        jdbcTemplate.update("DELETE FROM dishes WHERE code LIKE 'DSH-BF-%'");
        jdbcTemplate.update("DELETE FROM stock_movements WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'ING-BF-%')");
        jdbcTemplate.update("DELETE FROM stock_adjustments WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'ING-BF-%')");
        jdbcTemplate.update("DELETE FROM ingredients WHERE code LIKE 'ING-BF-%'");
        jdbcTemplate.update("DELETE FROM suppliers WHERE code LIKE 'SUP-BF-%'");
    }

    @AfterEach
    void cleanup() {
        sePayConfig.sandboxSimulationEnabled = true;

        for (Long exportId : createdExportIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type = 'STOCK_EXPORT_REQUEST' AND reference_id = ?", exportId);
            jdbcTemplate.update("DELETE FROM stock_export_batch_items WHERE batch_id IN (SELECT id FROM stock_export_batches WHERE request_id = ?)", exportId);
            jdbcTemplate.update("DELETE FROM stock_export_batches WHERE request_id = ?", exportId);
            jdbcTemplate.update("DELETE FROM stock_export_request_items WHERE request_id = ?", exportId);
            jdbcTemplate.update("DELETE FROM stock_export_requests WHERE id = ?", exportId);
        }
        createdExportIds.clear();

        for (Long receiptId : createdReceiptIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type IN ('STOCK_RECEIPT', 'STOCK_RECEIPT_CANCEL') AND reference_id = ?", receiptId);
            jdbcTemplate.update("DELETE FROM supplier_payments WHERE stock_receipt_id = ?", receiptId);
            jdbcTemplate.update("DELETE FROM stock_receipt_items WHERE receipt_id = ?", receiptId);
            jdbcTemplate.update("DELETE FROM stock_receipts WHERE id = ?", receiptId);
        }
        createdReceiptIds.clear();

        for (Long orderId : createdOrderIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type IN ('ORDER', 'ORDER_CANCELLATION') AND reference_id = ?", orderId);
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

        for (Long dishId : createdDishIds) {
            jdbcTemplate.update("DELETE FROM recipe_items WHERE dish_id = ?", dishId);
            jdbcTemplate.update("DELETE FROM dishes WHERE id = ?", dishId);
        }
        createdDishIds.clear();

        for (Long ingId : createdIngredientIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE ingredient_id = ?", ingId);
            jdbcTemplate.update("DELETE FROM stock_adjustments WHERE ingredient_id = ?", ingId);
            jdbcTemplate.update("DELETE FROM ingredients WHERE id = ?", ingId);
        }
        createdIngredientIds.clear();

        for (Long supId : createdSupplierIds) {
            jdbcTemplate.update("DELETE FROM suppliers WHERE id = ?", supId);
        }
        createdSupplierIds.clear();
    }

    private String login(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("K-01..K-04: WEEKLY_COMMITTED tuần hiện tại được bảo vệ trước điều chỉnh giảm, hủy phiếu nhập, xuất lẻ và ISSUED_SHORT chưa đóng giữ chỗ")
    void weeklyCommittedFloorAndExportShortageGuards() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        String userToken = login("user@banquethub.vn", "User@123");

        String suffix = UUID.randomUUID().toString().substring(0, 6);
        Long supId = jdbcTemplate.queryForObject(
                "INSERT INTO suppliers (code, name, phone, active) VALUES (?, ?, '0911222333', TRUE) RETURNING id",
                Long.class, "SUP-BF-" + suffix, "NCC BugFix " + suffix);
        createdSupplierIds.add(supId);

        Long ingId = jdbcTemplate.queryForObject(
                "INSERT INTO ingredients (code, name, unit, current_stock, min_stock_threshold, avg_unit_cost, weekly_supply_capacity, active) " +
                "VALUES (?, ?, 'kg', 10.000, 2.000, 100000.0000, 50.000, TRUE) RETURNING id",
                Long.class, "ING-BF-" + suffix, "Bò BugFix " + suffix);
        createdIngredientIds.add(ingId);

        Long catId = jdbcTemplate.queryForObject("SELECT id FROM dish_categories ORDER BY id LIMIT 1", Long.class);
        Long dishId = jdbcTemplate.queryForObject(
                "INSERT INTO dishes (category_id, code, name, price, status) " +
                "VALUES (?, ?, ?, 350000, 'ACTIVE') RETURNING id",
                Long.class, catId, "DSH-BF-" + suffix, "Món BugFix " + suffix);
        createdDishIds.add(dishId);
        jdbcTemplate.update("INSERT INTO recipe_items (dish_id, ingredient_id, quantity) VALUES (?, ?, 15.000)", dishId, ingId);

        // Nhập thêm 10 kg giá 300.000 đ/kg -> tồn 20 kg, avg = 200.000 đ/kg
        MvcResult recRes = mockMvc.perform(post("/api/v1/admin/stock-receipts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierId", supId,
                                "receiptDate", LocalDate.now(VN_ZONE).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", 10, "unitPrice", 300000))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long receiptId = objectMapper.readTree(recRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdReceiptIds.add(receiptId);
        mockMvc.perform(post("/api/v1/admin/stock-receipts/" + receiptId + "/confirm")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        // Tạo đơn tuần sau (cần 15 kg) & thanh toán -> WEEKLY_COMMITTED
        OffsetDateTime futureEvent = OffsetDateTime.now(VN_ZONE).plusDays(17).withHour(18).withMinute(0).withSecond(0).withNano(0);
        MvcResult ordRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách K01",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", futureEvent.toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh K01",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long orderId = objectMapper.readTree(ordRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(orderId);
        mockMvc.perform(post("/api/v1/payments/orders/" + orderId + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        // Giả lập sang tuần tiệc: event_week_start lùi về tuần hiện tại, trạng thái vẫn WEEKLY_COMMITTED (15 kg)
        LocalDate curWeekStart = StockReservation.computeWeekStart(OffsetDateTime.now(VN_ZONE));
        LocalDate curWeekEnd = StockReservation.computeWeekEnd(curWeekStart);
        jdbcTemplate.update("UPDATE stock_reservations SET event_week_start = ?, event_week_end = ? WHERE order_id = ?",
                curWeekStart, curWeekEnd, orderId);

        // K-01: Điều chỉnh giảm -6 kg (20 -> 14 < 15 kg WEEKLY_COMMITTED) phải bị chặn 400
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ingId,
                                "quantityChange", -6,
                                "reason", "Kiểm tra sàn K-01 WEEKLY_COMMITTED"
                        ))))
                .andExpect(status().isBadRequest());

        // K-02a: Hủy phiếu nhập 10 kg (20 -> 10 < 15 kg WEEKLY_COMMITTED) phải bị chặn 400
        mockMvc.perform(post("/api/v1/admin/stock-receipts/" + receiptId + "/cancel")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reasonCategory", "WRONG_ITEM",
                                "reasonDetail", "Thử hủy phiếu vi phạm sàn giữ chỗ",
                                "evidenceImageUrl", "/uploads/evidence/k02a.png"
                        ))))
                .andExpect(status().isBadRequest());

        // K-03: Phiếu xuất lẻ không gắn đơn xuất 6 kg (20 -> 14 < 15 kg WEEKLY_COMMITTED) phải bị chặn 400
        MvcResult standaloneExpRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "recipientName", "Bếp lẻ",
                                "purpose", "Thử rút hàng đang giữ WEEKLY_COMMITTED",
                                "neededAt", OffsetDateTime.now(VN_ZONE).plusHours(3).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 6))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long standaloneExpId = objectMapper.readTree(standaloneExpRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdExportIds.add(standaloneExpId);
        mockMvc.perform(post("/api/v1/admin/inventory/export-requests/" + standaloneExpId + "/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "handedOverTo", "Bếp lẻ",
                                "finalizeAfterBatch", true,
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", 6))
                        ))))
                .andExpect(status().isBadRequest());

        // K-04d: Xuất thiếu ISSUED_SHORT (8/15 kg) trên đơn WEEKLY_COMMITTED không được đổi sang FULFILLED và phải tiếp tục chặn PREPARING
        MvcResult orderExpRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "orderId", orderId,
                                "recipientName", "Bếp tiệc K04",
                                "purpose", "Xuất đợt 1 thiếu hàng",
                                "neededAt", OffsetDateTime.now(VN_ZONE).plusHours(2).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 15))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long orderExpId = objectMapper.readTree(orderExpRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdExportIds.add(orderExpId);
        mockMvc.perform(post("/api/v1/admin/inventory/export-requests/" + orderExpId + "/batches")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "handedOverTo", "Bếp tiệc K04",
                                "finalizeAfterBatch", true,
                                "shortageReason", "Chờ nhập thêm đợt chiều",
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", 8))
                        ))))
                .andExpect(status().isOk());

        assertThat(jdbcTemplate.queryForObject("SELECT status FROM stock_reservations WHERE order_id = ?", String.class, orderId))
                .isEqualTo("WEEKLY_COMMITTED");

        // API eligible-orders trả về đơn WEEKLY_COMMITTED kèm đúng định lượng còn thiếu (15 - 8 = 7 kg)
        MvcResult eligRes = mockMvc.perform(get("/api/v1/inventory/export-requests/eligible-orders")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode eligList = objectMapper.readTree(eligRes.getResponse().getContentAsString()).path("data");
        JsonNode matchedOrder = null;
        for (JsonNode node : eligList) {
            if (node.path("orderId").asLong() == orderId) {
                matchedOrder = node;
                break;
            }
        }
        assertThat(matchedOrder).isNotNull();
        assertThat(matchedOrder.path("items").get(0).path("remainingQuantity").decimalValue())
                .isEqualByComparingTo("7.000");

        mockMvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isBadRequest());

        // K-02b: Lúc này tồn còn 12 kg (avg 200.000 -> trị giá 2.400.000), phần giữ còn lại là 7 kg (12 - 10 = 2 < 7).
        // Kể cả khi giải phóng giữ chỗ để vượt sàn số lượng (12 - 10 = 2 >= 0), hủy phiếu nhập 3.000.000 đ làm giá trị âm (-600.000 đ) phải bị chặn 400!
        jdbcTemplate.update("UPDATE stock_reservations SET status = 'RELEASED' WHERE order_id = ?", orderId);
        mockMvc.perform(post("/api/v1/admin/stock-receipts/" + receiptId + "/cancel")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reasonCategory", "WRONG_ITEM",
                                "reasonDetail", "Thử hủy phiếu làm giá trị tồn âm",
                                "evidenceImageUrl", "/uploads/evidence/k02b.png"
                        ))))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("X-01..X-03 & Q-01..Q-02: Cờ khóa Sandbox, giữ EXPIRED khi Admin hủy đơn quá hạn, bảo vệ đơn PAYMENT_REVIEW, loại CANCELLED khỏi doanh thu và khớp dòng tiền")
    void paymentCancellationExpiryAndReportingGuards() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        String userToken = login("user@banquethub.vn", "User@123");
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        OffsetDateTime futureEvent = OffsetDateTime.now(VN_ZONE).plusDays(18).withHour(15).withMinute(0).withSecond(0).withNano(0);

        // 1. Tạo đơn 1: test X-01 (tắt cờ sandbox -> 403) và X-02 (quá hạn -> Admin cancel-and-refund vẫn commit EXPIRED)
        MvcResult ord1Res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách X01 X02",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", futureEvent.toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh X01",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long ord1Id = objectMapper.readTree(ord1Res.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(ord1Id);

        sePayConfig.sandboxSimulationEnabled = false;
        mockMvc.perform(post("/api/v1/payments/orders/" + ord1Id + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());
        sePayConfig.sandboxSimulationEnabled = true;

        // X-02: Cho đơn 1 quá hạn, gọi admin cancel-and-refund -> trả 400 nhưng trạng thái EXPIRED đã commit bền vững
        Timestamp pastExpiry = Timestamp.from(OffsetDateTime.now(VN_ZONE).minusMinutes(2).toInstant());
        jdbcTemplate.update("UPDATE orders SET payment_expires_at = ? WHERE id = ?", pastExpiry, ord1Id);
        jdbcTemplate.update("UPDATE stock_reservations SET expires_at = ? WHERE order_id = ?", pastExpiry, ord1Id);

        mockMvc.perform(post("/api/v1/admin/orders/" + ord1Id + "/cancel-and-refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reason", "Admin hủy đơn quá hạn"))))
                .andExpect(status().isBadRequest());
        assertThat(jdbcTemplate.queryForObject("SELECT order_status FROM orders WHERE id = ?", String.class, ord1Id))
                .isEqualTo("EXPIRED");

        // 2. X-03: Đơn đang PAYMENT_REVIEW quá hạn 15 phút không bị ReservationExpiryScheduler chuyển EXPIRED
        MvcResult ord2Res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách X03",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", futureEvent.plusHours(1).toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh X03",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long ord2Id = objectMapper.readTree(ord2Res.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(ord2Id);

        jdbcTemplate.update("UPDATE orders SET payment_status = 'PAYMENT_REVIEW', payment_expires_at = ? WHERE id = ?", pastExpiry, ord2Id);
        expiryScheduler.cleanupExpiredReservations();
        assertThat(jdbcTemplate.queryForObject("SELECT order_status FROM orders WHERE id = ?", String.class, ord2Id))
                .isEqualTo("PENDING_PAYMENT");
        assertThat(jdbcTemplate.queryForObject("SELECT status FROM stock_reservations WHERE order_id = ?", String.class, ord2Id))
                .isEqualTo("ACTIVE");

        // 3. Q-01: Đơn PAID nhưng bị duyệt hủy chờ hoàn tiền (order_status = CANCELLED, payment_status = PAID) không được tính vào doanh thu
        LocalDate today = LocalDate.now(VN_ZONE);
        RevenueSummaryResponse revBefore = revenueReportService.getRevenueSummary(today, today);
        ProfitReportResponse profBefore = profitReportService.getProfitReport(today, today);
        DashboardOverviewResponse dashBefore = dashboardService.getOverview(today, today);

        MvcResult ord3Res = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách Q01",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", futureEvent.plusHours(2).toString(),
                                "tableCount", 1,
                                "guestCount", 6,
                                "guestsPerTable", 6,
                                "eventLocation", "Sảnh Q01",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        JsonNode ord3Node = objectMapper.readTree(ord3Res.getResponse().getContentAsString()).path("data");
        Long ord3Id = ord3Node.path("id").asLong();
        BigDecimal ord3Total = ord3Node.path("totalAmount").decimalValue();
        createdOrderIds.add(ord3Id);

        mockMvc.perform(post("/api/v1/payments/orders/" + ord3Id + "/simulate-sandbox-pay")
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk());

        // Admin hủy nhưng refundNow = false -> order_status = CANCELLED, payment_status vẫn = PAID
        mockMvc.perform(post("/api/v1/admin/orders/" + ord3Id + "/cancel-and-refund")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reason", "Hủy chờ kế toán chuyển khoản hoàn tiền",
                                "stockResolution", "RESTOCK_INGREDIENTS",
                                "refundAmount", ord3Total,
                                "refundNow", false
                        ))))
                .andExpect(status().isOk());

        assertThat(jdbcTemplate.queryForObject("SELECT payment_status FROM orders WHERE id = ?", String.class, ord3Id))
                .isEqualTo("PAID");
        assertThat(revenueReportService.getRevenueSummary(today, today).getTotalRevenue())
                .isEqualByComparingTo(revBefore.getTotalRevenue());
        assertThat(profitReportService.getProfitReport(today, today).getPaidRevenue())
                .isEqualByComparingTo(profBefore.getPaidRevenue());
        assertThat(dashboardService.getOverview(today, today).getPaidRevenue())
                .isEqualByComparingTo(dashBefore.getPaidRevenue());

        // 4. Q-02b: Phiếu nhập PAID không có dòng supplier_payments vẫn khớp tổng giữa recordedOutflow và dailyCashFlow
        Long supId = jdbcTemplate.queryForObject("SELECT id FROM suppliers WHERE active = TRUE ORDER BY id LIMIT 1", Long.class);
        Long legacyRecId = jdbcTemplate.queryForObject(
                "INSERT INTO stock_receipts (code, supplier_id, receipt_date, status, total_amount, amount_paid, payment_status, last_paid_at, confirmed_at, confirmed_by_name) " +
                "VALUES (?, ?, ?, 'CONFIRMED', 1500000, 1500000, 'PAID', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP, 'Admin') RETURNING id",
                Long.class, "PN-LEG-" + UUID.randomUUID().toString().substring(0, 6), supId, java.sql.Date.valueOf(today));
        createdReceiptIds.add(legacyRecId);

        CashFlowReportResponse cf = cashFlowReportService.getCashFlowReport(today, today);
        BigDecimal sumDailyOutflow = cf.getDailyCashFlow().stream()
                .map(TimeSeriesPoint::getSecondaryValue)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        assertThat(sumDailyOutflow).isEqualByComparingTo(cf.getRecordedOutflow());
    }
}
