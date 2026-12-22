package com.banquethub;

import com.banquethub.modules.reservations.entity.StockReservation;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.math.BigDecimal;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.time.temporal.TemporalAdjusters;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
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
class Phase4WeeklyVirtualStockIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter SEPAY_DATE = DateTimeFormatter.ofPattern("uuuu-MM-dd HH:mm:ss");

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    JdbcTemplate db;

    @AfterEach
    void cleanup() {
        db.update("DELETE FROM stock_export_batch_items WHERE batch_id IN (SELECT id FROM stock_export_batches WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test') OR recipient_name LIKE 'P4W-%'))");
        db.update("DELETE FROM stock_export_batches WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test') OR recipient_name LIKE 'P4W-%')");
        db.update("DELETE FROM stock_export_request_items WHERE request_id IN (SELECT id FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test') OR recipient_name LIKE 'P4W-%')");
        db.update("DELETE FROM stock_export_requests WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test') OR recipient_name LIKE 'P4W-%'");

        db.update("DELETE FROM stock_receipt_items WHERE receipt_id IN (SELECT id FROM stock_receipts WHERE note LIKE '%[P4W]%' OR ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P4W-%'))");
        db.update("DELETE FROM stock_receipts WHERE note LIKE '%[P4W]%'");

        db.update("DELETE FROM email_outbox WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test')");
        db.update("DELETE FROM order_cancellation_requests WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test')");
        db.update("DELETE FROM payment_transactions WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test')");
        db.update("DELETE FROM order_ingredient_consumptions WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test')");
        db.update("DELETE FROM order_status_histories WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test')");
        db.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test'))");
        db.update("DELETE FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test')");
        db.update("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p4w-%@example.test')");
        db.update("DELETE FROM orders WHERE customer_email LIKE 'p4w-%@example.test'");

        db.update("DELETE FROM order_items WHERE dish_id IN (SELECT id FROM dishes WHERE code LIKE 'P4W-%')");
        db.update("DELETE FROM recipe_items WHERE dish_id IN (SELECT id FROM dishes WHERE code LIKE 'P4W-%')");
        db.update("DELETE FROM recipe_items WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P4W-%')");
        db.update("DELETE FROM stock_movements WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P4W-%')");
        db.update("DELETE FROM dishes WHERE code LIKE 'P4W-%'");
        db.update("DELETE FROM ingredients WHERE code LIKE 'P4W-%'");
    }

    private JsonNode body(ResultActions result) throws Exception {
        return json.readTree(result.andExpect(status().is2xxSuccessful()).andReturn().getResponse().getContentAsString());
    }

    private String login(String email, String password) throws Exception {
        return body(mvc.perform(post("/api/v1/auth/login")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of("email", email, "password", password)))))
                .path("data").path("accessToken").asText();
    }

    private long createDishWithIngredient(BigDecimal currentStock, BigDecimal weeklyCap, BigDecimal avgCost) {
        String code = "P4W-" + UUID.randomUUID().toString().substring(0, 10);
        long ingId = db.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost, weekly_supply_capacity) VALUES (?, ?, 'kg', ?, ?, ?) RETURNING id",
                Long.class, code, code, currentStock, avgCost, weeklyCap
        );
        long catId = db.queryForObject("SELECT id FROM dish_categories ORDER BY id LIMIT 1", Long.class);
        long dishId = db.queryForObject(
                "INSERT INTO dishes(category_id, code, name, price, status) VALUES (?, ?, ?, 150000, 'ACTIVE') RETURNING id",
                Long.class, catId, code, code
        );
        db.update("INSERT INTO recipe_items(dish_id, ingredient_id, quantity) VALUES (?, ?, 1.000)", dishId, ingId);
        return dishId;
    }

    private OffsetDateTime futureWeekDate(int weeksAhead) {
        LocalDate targetMonday = LocalDate.now(VN_ZONE)
                .with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                .plusWeeks(weeksAhead);
        OffsetDateTime minAllowed = OffsetDateTime.now(VN_ZONE).plusHours(26);
        for (int d = 0; d <= 6; d++) {
            LocalDate candDate = targetMonday.plusDays(d);
            OffsetDateTime cand = candDate.atTime(11, 0).atZone(VN_ZONE).toOffsetDateTime();
            if (!cand.isAfter(minAllowed)) {
                continue;
            }
            Long cnt = db.queryForObject(
                    "SELECT count(*) FROM orders WHERE DATE(event_date_time AT TIME ZONE 'Asia/Ho_Chi_Minh') = ? AND order_status IN ('PENDING_PAYMENT','PAID','PREPARING','COMPLETED')",
                    Long.class, candDate
            );
            if (cnt == null || cnt == 0) {
                return cand;
            }
        }
        return targetMonday.plusDays(2).atTime(15, 0).atZone(VN_ZONE).toOffsetDateTime();
    }

    private void settleViaIpn(long orderId, String token, BigDecimal amount) throws Exception {
        JsonNode attempt = body(mvc.perform(post("/api/v1/payments/sepay/create")
                .header("Authorization", "Bearer " + token)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"orderId\":" + orderId + "}"))).path("data");
        ObjectNode payload = json.createObjectNode().put("notification_type", "ORDER_PAID");
        payload.putObject("order")
                .put("order_invoice_number", attempt.path("transactionReference").asText())
                .put("order_amount", amount.toPlainString())
                .put("order_currency", "VND")
                .put("order_status", "CAPTURED");
        payload.putObject("transaction")
                .put("id", "tx-p4w-" + orderId + "-" + UUID.randomUUID().toString().substring(0, 6))
                .put("transaction_id", Long.toString(orderId))
                .put("transaction_type", "PAYMENT")
                .put("transaction_status", "APPROVED")
                .put("transaction_amount", amount.toPlainString())
                .put("transaction_currency", "VND")
                .put("transaction_date", SEPAY_DATE.format(OffsetDateTime.now(VN_ZONE)));
        mvc.perform(post("/api/v1/payments/sepay/ipn")
                .header("X-Secret-Key", "ipn-test-secret")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(payload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true));
    }

    @Test
    void futureWeekAllowsZeroPhysicalStockAndSettlesAsWeeklyCommittedWithoutDeductingStock() throws Exception {
        long dishId = createDishWithIngredient(BigDecimal.ZERO, null, new BigDecimal("80000"));
        long ingId = db.queryForObject("SELECT ingredient_id FROM recipe_items WHERE dish_id = ?", Long.class, dishId);
        String userToken = login("user@banquethub.vn", "User@123");

        // Next week booking succeeds with 0 physical stock
        OffsetDateTime nextWeekEvent = futureWeekDate(1);
        JsonNode orderRes = body(mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P4W Future Zero",
                        "customerPhone", "0912345678",
                        "customerEmail", "p4w-zero@example.test",
                        "eventDateTime", nextWeekEvent.toString(),
                        "tableCount", 5,
                        "guestCount", 50,
                        "eventLocation", "Sảnh Phú Quý",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))).path("data");

        long orderId = orderRes.path("id").asLong();
        BigDecimal totalAmount = orderRes.path("totalAmount").decimalValue();
        LocalDate expectedWeekStart = StockReservation.computeWeekStart(nextWeekEvent);

        assertThat(orderRes.path("reservation").path("status").asText()).isEqualTo("ACTIVE");
        assertThat(orderRes.path("reservation").path("eventWeekStart").asText()).isEqualTo(expectedWeekStart.toString());

        // Payment marks WEEKLY_COMMITTED without touching current_stock or oic
        settleViaIpn(orderId, userToken, totalAmount);

        assertThat(db.queryForObject("SELECT order_status FROM orders WHERE id=?", String.class, orderId)).isEqualTo("PAID");
        assertThat(db.queryForObject("SELECT status FROM stock_reservations WHERE order_id=?", String.class, orderId)).isEqualTo("WEEKLY_COMMITTED");
        assertThat(db.queryForObject("SELECT current_stock FROM ingredients WHERE id=?", BigDecimal.class, ingId)).isEqualByComparingTo("0.000");
        assertThat(db.queryForObject("SELECT count(*) FROM order_ingredient_consumptions WHERE order_id=?", Long.class, orderId)).isZero();
        assertThat(db.queryForObject("SELECT count(*) FROM stock_movements WHERE reference_id=? AND reference_type='ORDER'", Long.class, orderId)).isZero();
    }

    @Test
    void futureWeekEnforcesWeeklySupplyCapacityPerWeekAndRejectsOverflow() throws Exception {
        long dishId = createDishWithIngredient(BigDecimal.ZERO, new BigDecimal("10.000"), new BigDecimal("90000"));
        String userToken = login("user@banquethub.vn", "User@123");

        // 6 tables in week +1 -> OK (remaining 4 kg)
        mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P4W Cap One",
                        "customerPhone", "0912345678",
                        "customerEmail", "p4w-cap1@example.test",
                        "eventDateTime", futureWeekDate(1).toString(),
                        "tableCount", 6,
                        "guestCount", 60,
                        "eventLocation", "Hall A",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                )))).andExpect(status().isCreated());

        // +5 tables in SAME week +1 -> exceeds 10 -> 400
        mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P4W Cap Overflow",
                        "customerPhone", "0912345678",
                        "customerEmail", "p4w-cap2@example.test",
                        "eventDateTime", futureWeekDate(1).toString(),
                        "tableCount", 5,
                        "guestCount", 50,
                        "eventLocation", "Hall A",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("hạn mức cung ứng nguyên liệu theo tuần")));

        // 5 tables in week +2 -> independent week bucket -> 201 Created!
        mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P4W Week Two",
                        "customerPhone", "0912345678",
                        "customerEmail", "p4w-cap3@example.test",
                        "eventDateTime", futureWeekDate(2).toString(),
                        "tableCount", 5,
                        "guestCount", 50,
                        "eventLocation", "Hall B",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                )))).andExpect(status().isCreated());
    }

    @Test
    void multiBatchExportUpsertsOicFulfillsReservationAndUnlocksOrderFulfillment() throws Exception {
        long dishId = createDishWithIngredient(new BigDecimal("20.000"), null, new BigDecimal("100000"));
        long ingId = db.queryForObject("SELECT ingredient_id FROM recipe_items WHERE dish_id = ?", Long.class, dishId);
        String userToken = login("user@banquethub.vn", "User@123");
        String adminToken = login("admin@banquethub.vn", "Admin@123");

        OffsetDateTime exportOrderEvent = futureWeekDate(1);
        JsonNode orderRes = body(mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P4W Export Flow",
                        "customerPhone", "0912345678",
                        "customerEmail", "p4w-export@example.test",
                        "eventDateTime", exportOrderEvent.toString(),
                        "tableCount", 10,
                        "guestCount", 100,
                        "eventLocation", "Grand Hall",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))).path("data");

        long orderId = orderRes.path("id").asLong();
        settleViaIpn(orderId, userToken, orderRes.path("totalAmount").decimalValue());

        // Transitioning PAID -> PREPARING blocked before export completion
        mvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("chưa hoàn tất xuất kho")));

        // Create StockExportRequest linked to order
        JsonNode exportReq = body(mvc.perform(post("/api/v1/inventory/export-requests")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "orderId", orderId,
                        "recipientName", "P4W-Bếp trưởng",
                        "recipientRole", "Bếp",
                        "purpose", "Xuất nguyên liệu cho đơn P4W",
                        "neededAt", exportOrderEvent.minusHours(4).toString(),
                        "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 10))
                ))))).path("data");
        long exportId = exportReq.path("id").asLong();

        // Batch 1: 4 kg
        mvc.perform(post("/api/v1/admin/inventory/export-requests/" + exportId + "/batches")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "handedOverTo", "Đội bếp 1",
                        "finalizeAfterBatch", false,
                        "items", List.of(Map.of("ingredientId", ingId, "quantity", 4))
                )))).andExpect(status().isOk());

        assertThat(db.queryForObject("SELECT current_stock FROM ingredients WHERE id=?", BigDecimal.class, ingId)).isEqualByComparingTo("16.000");
        assertThat(db.queryForObject("SELECT quantity_used FROM order_ingredient_consumptions WHERE order_id=? AND ingredient_id=?", BigDecimal.class, orderId, ingId)).isEqualByComparingTo("4.000");
        assertThat(db.queryForObject("SELECT status FROM stock_reservations WHERE order_id=?", String.class, orderId)).isEqualTo("WEEKLY_COMMITTED");

        // Batch 2: 6 kg + finalizeAfterBatch = true -> FULFILLED
        mvc.perform(post("/api/v1/admin/inventory/export-requests/" + exportId + "/batches")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "handedOverTo", "Đội bếp 2",
                        "finalizeAfterBatch", true,
                        "items", List.of(Map.of("ingredientId", ingId, "quantity", 6))
                ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ISSUED_FULL"));

        assertThat(db.queryForObject("SELECT current_stock FROM ingredients WHERE id=?", BigDecimal.class, ingId)).isEqualByComparingTo("10.000");
        assertThat(db.queryForObject("SELECT quantity_used FROM order_ingredient_consumptions WHERE order_id=? AND ingredient_id=?", BigDecimal.class, orderId, ingId)).isEqualByComparingTo("10.000");
        assertThat(db.queryForObject("SELECT total_cost FROM order_ingredient_consumptions WHERE order_id=? AND ingredient_id=?", BigDecimal.class, orderId, ingId)).isEqualByComparingTo("1000000.0000");
        assertThat(db.queryForObject("SELECT status FROM stock_reservations WHERE order_id=?", String.class, orderId)).isEqualTo("FULFILLED");

        // Now PAID -> PREPARING succeeds; COMPLETED blocked until service date arrives
        mvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"PREPARING\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderStatus").value("PREPARING"));

        mvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isBadRequest());

        db.update("UPDATE orders SET event_date_time = now() WHERE id = ?", orderId);
        mvc.perform(patch("/api/v1/admin/orders/" + orderId + "/status")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"status\":\"COMPLETED\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderStatus").value("COMPLETED"));
    }

    @Test
    void weeklyAvailabilityAndSchedulePurchaseCreatesDraftReceiptAndReducesNeedToPurchase() throws Exception {
        long dishId = createDishWithIngredient(BigDecimal.ZERO, null, new BigDecimal("75000"));
        long ingId = db.queryForObject("SELECT ingredient_id FROM recipe_items WHERE dish_id = ?", Long.class, dishId);
        String userToken = login("user@banquethub.vn", "User@123");
        String adminToken = login("admin@banquethub.vn", "Admin@123");

        OffsetDateTime nextWeekEvent = futureWeekDate(1);
        LocalDate weekStart = StockReservation.computeWeekStart(nextWeekEvent);

        JsonNode orderRes = body(mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P4W Plan Order",
                        "customerPhone", "0912345678",
                        "customerEmail", "p4w-plan@example.test",
                        "eventDateTime", nextWeekEvent.toString(),
                        "tableCount", 8,
                        "guestCount", 80,
                        "eventLocation", "Hall Plan",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))).path("data");
        settleViaIpn(orderRes.path("id").asLong(), userToken, orderRes.path("totalAmount").decimalValue());

        JsonNode availBefore = body(mvc.perform(get("/api/v1/admin/inventory/availability")
                .param("weekStart", weekStart.toString())
                .header("Authorization", "Bearer " + adminToken))).path("data");
        JsonNode rowBefore = findIngredientRow(availBefore, ingId);
        assertThat(rowBefore.path("futureWeeksReserved").decimalValue()).isEqualByComparingTo("8");
        assertThat(rowBefore.path("needToPurchase").decimalValue()).isEqualByComparingTo("8");
        assertThat(rowBefore.path("plannedReceiptQty").decimalValue()).isEqualByComparingTo("0");

        long supplierId = db.queryForObject("SELECT id FROM suppliers WHERE active = TRUE ORDER BY id LIMIT 1", Long.class);
        String receiptBody = mvc.perform(post("/api/v1/admin/inventory/reservations/schedule-purchase")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "weekStart", weekStart.toString(),
                        "supplierId", supplierId,
                        "note", "Lịch nhập tuần [P4W]",
                        "items", List.of(Map.of("ingredientId", ingId, "quantity", 8, "unitPrice", 75000))
                ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("DRAFT"))
                .andExpect(jsonPath("$.data.plannedReceiptDate").value(weekStart.toString()))
                .andReturn().getResponse().getContentAsString();
        JsonNode receiptRes = json.readTree(receiptBody).path("data");

        assertThat(receiptRes.path("items").size()).isEqualTo(1);

        JsonNode availAfter = body(mvc.perform(get("/api/v1/admin/inventory/availability")
                .param("weekStart", weekStart.toString())
                .header("Authorization", "Bearer " + adminToken))).path("data");
        JsonNode rowAfter = findIngredientRow(availAfter, ingId);
        assertThat(rowAfter.path("plannedReceiptQty").decimalValue()).isEqualByComparingTo("8");
        assertThat(rowAfter.path("needToPurchase").decimalValue()).isEqualByComparingTo("0");

        // Invalid weeklySupplyCapacity <= 0 rejected on admin ingredient create
        mvc.perform(post("/api/v1/admin/catalog/ingredients")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"P4W-BAD-CAP\",\"name\":\"Bad Cap\",\"unit\":\"kg\",\"minStockThreshold\":1,\"weeklySupplyCapacity\":0}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void cancellingWeeklyCommittedOrderReleasesWeeklyCapacity() throws Exception {
        long dishId = createDishWithIngredient(new BigDecimal("100.000"), new BigDecimal("10.000"), new BigDecimal("95000"));
        String userToken = login("user@banquethub.vn", "User@123");
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        OffsetDateTime nextWeekEvent = futureWeekDate(1);

        JsonNode firstOrder = body(mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P4W Cancel One",
                        "customerPhone", "0912345678",
                        "customerEmail", "p4w-cancel1@example.test",
                        "eventDateTime", nextWeekEvent.toString(),
                        "tableCount", 8,
                        "guestCount", 80,
                        "eventLocation", "Hall C",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))).path("data");
        long firstOrderId = firstOrder.path("id").asLong();
        settleViaIpn(firstOrderId, userToken, firstOrder.path("totalAmount").decimalValue());

        // Customer submits cancellation request, Admin approves
        JsonNode cancelReq = body(mvc.perform(post("/api/v1/orders/" + firstOrderId + "/cancellation-requests")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"reason\":\"Thay đổi kế hoạch sự kiện tuần tới\"}"))).path("data");

        long reqId = cancelReq.path("id").asLong();
        mvc.perform(post("/api/v1/admin/cancellation-requests/" + reqId + "/approve")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"refundMode\":\"DEFER_REFUND\",\"refundMethod\":\"BANK_TRANSFER\",\"decisionNote\":\"Đồng ý hủy đơn tuần sau\"}"))
                .andExpect(status().isOk());

        assertThat(db.queryForObject("SELECT status FROM stock_reservations WHERE order_id=?", String.class, firstOrderId)).isEqualTo("RELEASED");

        // Now another booking for 8 tables in that SAME week succeeds!
        mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + userToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P4W Cancel Rebook",
                        "customerPhone", "0912345678",
                        "customerEmail", "p4w-cancel2@example.test",
                        "eventDateTime", nextWeekEvent.toString(),
                        "tableCount", 8,
                        "guestCount", 80,
                        "eventLocation", "Hall D",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                )))).andExpect(status().isCreated());
    }

    private JsonNode findIngredientRow(JsonNode arr, long ingId) {
        for (JsonNode n : arr) {
            if (n.path("ingredientId").asLong() == ingId) {
                return n;
            }
        }
        throw new AssertionError("Ingredient " + ingId + " not found in availability response");
    }
}
