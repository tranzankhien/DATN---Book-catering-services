package com.banquethub;

import com.banquethub.modules.ai.service.MenuCandidateService;
import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.repository.DishRepository;
import com.banquethub.modules.reports.dto.ProfitReportResponse;
import com.banquethub.modules.reports.service.ProfitReportService;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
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
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class Phase5HorizonPriceChatbotProfitIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    JdbcTemplate db;
    @Autowired
    DishRepository dishRepository;
    @Autowired
    MenuCandidateService menuCandidateService;
    @Autowired
    ProfitReportService profitReportService;

    @AfterEach
    void cleanup() {
        String defaultSlotsJson = "[{\"code\":\"MORNING\",\"name\":\"Ca Sáng\",\"startTime\":\"07:30\",\"endTime\":\"10:30\",\"enabled\":true}," +
                "{\"code\":\"LUNCH\",\"name\":\"Ca Trưa\",\"startTime\":\"10:30\",\"endTime\":\"14:30\",\"enabled\":true}," +
                "{\"code\":\"AFTERNOON\",\"name\":\"Ca Chiều\",\"startTime\":\"14:30\",\"endTime\":\"17:30\",\"enabled\":true}," +
                "{\"code\":\"DINNER\",\"name\":\"Ca Tối\",\"startTime\":\"17:30\",\"endTime\":\"21:30\",\"enabled\":true}]";
        db.update("UPDATE catering_booking_settings SET daily_limit_enabled = TRUE, max_orders_per_day = 15, " +
                "slot_limit_enabled = TRUE, max_orders_per_slot = 6, counted_statuses = 'PENDING_PAYMENT,PAID,PREPARING', " +
                "service_hours_enabled = TRUE, service_start_time = '07:30:00', service_end_time = '21:30:00', " +
                "min_lead_time_hours = 24, max_advance_booking_days = 90, service_slots_json = ? WHERE id = 1", defaultSlotsJson);

        db.update("DELETE FROM dish_price_histories WHERE dish_id IN (SELECT id FROM dishes WHERE code LIKE 'P5-%')");
        db.update("DELETE FROM stock_adjustments WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P5-%')");
        db.update("DELETE FROM stock_movements WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P5-%')");
        db.update("DELETE FROM stock_receipt_items WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P5-%')");
        db.update("DELETE FROM stock_receipts WHERE note LIKE '%[P5]%'");
        db.update("DELETE FROM order_ingredient_consumptions WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p5-%@example.test')");
        db.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p5-%@example.test'))");
        db.update("DELETE FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p5-%@example.test')");
        db.update("DELETE FROM order_status_histories WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p5-%@example.test')");
        db.update("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p5-%@example.test')");
        db.update("DELETE FROM orders WHERE customer_email LIKE 'p5-%@example.test'");
        db.update("DELETE FROM recipe_items WHERE dish_id IN (SELECT id FROM dishes WHERE code LIKE 'P5-%')");
        db.update("DELETE FROM recipe_items WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P5-%')");
        db.update("DELETE FROM dishes WHERE code LIKE 'P5-%'");
        db.update("DELETE FROM ingredients WHERE code LIKE 'P5-%'");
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

    private Map<String, Object> bookingPayload(int minLeadHours, int maxAdvanceDays, List<Map<String, Object>> slots) {
        Map<String, Object> m = new java.util.LinkedHashMap<>();
        m.put("dailyLimitEnabled", true);
        m.put("maxOrdersPerDay", 15);
        m.put("slotLimitEnabled", true);
        m.put("maxOrdersPerSlot", 6);
        m.put("countedStatuses", List.of("PENDING_PAYMENT", "PAID", "PREPARING"));
        m.put("serviceHoursEnabled", true);
        m.put("serviceStartTime", "07:30");
        m.put("serviceEndTime", "21:30");
        m.put("minLeadTimeHours", minLeadHours);
        m.put("maxAdvanceBookingDays", maxAdvanceDays);
        m.put("serviceSlots", slots);
        return m;
    }

    @Test
    void iss27BookingHorizonAndLeadTimeEnforcedAcrossPublicSettingsAndOrderCreation() throws Exception {
        String admin = login("admin@banquethub.vn", "Admin@123");
        String user = login("user@banquethub.vn", "User@123");
        List<Map<String, Object>> slots = List.of(
                Map.of("code", "MORNING", "name", "Ca Sáng", "startTime", "07:30", "endTime", "10:30", "enabled", true),
                Map.of("code", "DINNER", "name", "Ca Tối", "startTime", "17:30", "endTime", "21:30", "enabled", true)
        );

        // Invalid: minLeadTimeHours < 24 -> 400
        mvc.perform(put("/api/v1/admin/booking-settings")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(bookingPayload(12, 30, slots))))
                .andExpect(status().isBadRequest());

        // Invalid: maxAdvanceBookingDays * 24 < minLeadTimeHours (10*24=240 < 300) -> 400
        mvc.perform(put("/api/v1/admin/booking-settings")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(bookingPayload(300, 10, slots))))
                .andExpect(status().isBadRequest());

        // Valid: 48h min, 30d max
        mvc.perform(put("/api/v1/admin/booking-settings")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(bookingPayload(48, 30, slots))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.maxAdvanceBookingDays").value(30));

        // Public endpoints expose horizon without R2 internal capacity counts
        mvc.perform(get("/api/v1/orders/booking-settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.minLeadTimeHours").value(48))
                .andExpect(jsonPath("$.data.maxAdvanceBookingDays").value(30));

        long dishId = db.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        OffsetDateTime tooSoon = OffsetDateTime.now(VN_ZONE).plusHours(30).withHour(18).withMinute(0).withSecond(0).withNano(0);
        if (!tooSoon.isBefore(OffsetDateTime.now(VN_ZONE).plusHours(48))) {
            tooSoon = OffsetDateTime.now(VN_ZONE).plusHours(25);
        }
        mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + user)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P5 Soon", "customerPhone", "0912345678", "customerEmail", "p5-soon@example.test",
                        "eventDateTime", tooSoon.toString(), "tableCount", 1, "guestCount", 10,
                        "eventLocation", "Hà Nội", "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("48 giờ")));

        OffsetDateTime tooFar = OffsetDateTime.now(VN_ZONE).plusDays(35).withHour(18).withMinute(0).withSecond(0).withNano(0);
        mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + user)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "customerName", "P5 Far", "customerPhone", "0912345678", "customerEmail", "p5-far@example.test",
                        "eventDateTime", tooFar.toString(), "tableCount", 1, "guestCount", 10,
                        "eventLocation", "Hà Nội", "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("30 ngày")));
    }

    @Test
    void iss28DishEstimatedCostMarginWarningAndPriceHistoryAuditWorkEndToEnd() throws Exception {
        String admin = login("admin@banquethub.vn", "Admin@123");
        String code = "P5-ING-" + UUID.randomUUID().toString().substring(0, 6);
        long ingId = db.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost) VALUES (?, 'Thịt P5', 'kg', 50, 100000) RETURNING id",
                Long.class, code
        );
        long catId = db.queryForObject("SELECT id FROM dish_categories ORDER BY id LIMIT 1", Long.class);
        String dishCode = "P5-DISH-" + UUID.randomUUID().toString().substring(0, 6);

        // Create dish at 110,000 VND with cost 100,000 VND -> margin ~9.09% -> lowMarginWarning = true
        JsonNode created = body(mvc.perform(post("/api/v1/admin/catalog/dishes")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "code", dishCode, "name", "Món P5 Thử Nghiệm", "categoryId", catId,
                        "price", 110000, "status", "ACTIVE",
                        "recipeItems", List.of(Map.of("ingredientId", ingId, "quantity", 1.0))
                ))))).path("data");

        long dishId = created.path("id").asLong();
        assertThat(created.path("estimatedCost").decimalValue()).isEqualByComparingTo("100000.00");
        assertThat(created.path("lowMarginWarning").asBoolean()).isTrue();
        assertThat(created.path("grossMarginPercent").decimalValue()).isLessThan(new BigDecimal("20.00"));

        // Update dish price 110,000 -> 180,000 with reason -> records DishPriceHistory, margin = 44.44%
        JsonNode updated = body(mvc.perform(put("/api/v1/admin/catalog/dishes/" + dishId)
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "code", dishCode, "name", "Món P5 Thử Nghiệm", "categoryId", catId,
                        "price", 180000, "priceChangeReason", "Cập nhật theo giá thị trường", "status", "ACTIVE",
                        "recipeItems", List.of(Map.of("ingredientId", ingId, "quantity", 1.0))
                ))))).path("data");

        assertThat(updated.path("lowMarginWarning").asBoolean()).isFalse();

        mvc.perform(get("/api/v1/admin/catalog/dishes/" + dishId + "/price-histories")
                .header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].oldPrice").value(110000))
                .andExpect(jsonPath("$.data[0].newPrice").value(180000))
                .andExpect(jsonPath("$.data[0].estimatedCostAtChange").value(100000))
                .andExpect(jsonPath("$.data[0].reason").value("Cập nhật theo giá thị trường"));
    }

    @Test
    void iss28StockReceiptCancelReversesAvgCostOptionAAndProfitReportExcludesRestocked() throws Exception {
        String admin = login("admin@banquethub.vn", "Admin@123");
        String ingCode = "P5-REV-" + UUID.randomUUID().toString().substring(0, 6);
        long ingId = db.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost) VALUES (?, 'Cá P5', 'kg', 0, 0) RETURNING id",
                Long.class, ingCode
        );
        long supId = db.queryForObject("SELECT id FROM suppliers WHERE active = TRUE ORDER BY id LIMIT 1", Long.class);

        // Receipt 1: 10kg @ 100,000 (confirmImmediately = true)
        mvc.perform(post("/api/v1/admin/stock-receipts")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "supplierId", supId, "note", "[P5] Receipt 1", "confirmImmediately", true,
                        "items", List.of(Map.of("ingredientId", ingId, "quantity", 10, "unitPrice", 100000))
                )))).andExpect(status().isCreated());

        // Receipt 2: 10kg @ 200,000 -> total 20kg, avg = 150,000
        JsonNode rec2 = body(mvc.perform(post("/api/v1/admin/stock-receipts")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "supplierId", supId, "note", "[P5] Receipt 2", "confirmImmediately", true,
                        "items", List.of(Map.of("ingredientId", ingId, "quantity", 10, "unitPrice", 200000))
                ))))).path("data");
        assertThat(db.queryForObject("SELECT avg_unit_cost FROM ingredients WHERE id=?", BigDecimal.class, ingId))
                .isEqualByComparingTo("150000.0000");

        // Cancel Receipt 2 -> Option A reverses stock 20->10 AND avg_unit_cost back to 100,000
        mvc.perform(post("/api/v1/admin/stock-receipts/" + rec2.path("id").asLong() + "/cancel")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "reasonCategory", "WRONG_ITEM",
                        "reasonDetail", "Giao nhầm lô cá đông lạnh",
                        "evidenceImageUrl", "/uploads/evidence/test-p5.png"
                )))).andExpect(status().isOk());

        assertThat(db.queryForObject("SELECT current_stock FROM ingredients WHERE id=?", BigDecimal.class, ingId))
                .isEqualByComparingTo("10.000");
        assertThat(db.queryForObject("SELECT avg_unit_cost FROM ingredients WHERE id=?", BigDecimal.class, ingId))
                .isEqualByComparingTo("100000.0000");

        // ProfitReportService excludes oic where restocked = TRUE
        LocalDate today = LocalDate.now(VN_ZONE);
        long paidUserId = db.queryForObject("SELECT id FROM users WHERE email = 'user@banquethub.vn'", Long.class);
        OffsetDateTime paidAt = OffsetDateTime.now(VN_ZONE).minusMinutes(5);
        long orderId = db.queryForObject(
                "INSERT INTO orders (order_code, user_id, customer_name, customer_phone, customer_email, event_location, " +
                        "event_date_time, table_count, guest_count, order_status, payment_status, paid_at, payment_expires_at, subtotal_amount, discount_amount, total_amount) " +
                        "VALUES (?, ?, 'P5 Profit', '0912345678', 'p5-profit@example.test', 'HN', ?, 1, 10, 'PAID', 'PAID', ?, ?, 500000, 0, 500000) RETURNING id",
                Long.class, "P5-ORD-" + UUID.randomUUID().toString().substring(0, 6), paidUserId, paidAt.plusDays(2), paidAt, paidAt.plusMinutes(15)
        );
        db.update("INSERT INTO order_ingredient_consumptions(order_id, ingredient_id, quantity_used, unit_cost_snapshot, total_cost, restocked) VALUES (?, ?, 2, 100000, 200000, FALSE)", orderId, ingId);
        ProfitReportResponse beforeRestock = profitReportService.getProfitReport(today, today);

        db.update("UPDATE order_ingredient_consumptions SET restocked = TRUE WHERE order_id = ?", orderId);
        ProfitReportResponse afterRestock = profitReportService.getProfitReport(today, today);

        assertThat(beforeRestock.getCogsCost().subtract(afterRestock.getCogsCost())).isEqualByComparingTo("200000.00");
    }

    @Test
    void iss08AndIss05ChatbotSyncsHorizonCumulativeStockValidatedAndDateRangeGuarded() throws Exception {
        String admin = login("admin@banquethub.vn", "Admin@123");

        // ISS-08: Chatbot reflects dynamic minLeadTimeHours / maxAdvanceBookingDays (no Gemini API key needed -> fallback uses BookingSettingsService)
        mvc.perform(post("/api/v1/ai/chat")
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"message\":\"Cho tôi hỏi đặt trước tối thiểu bao lâu và tối đa mấy ngày?\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.reply").value(containsString("24 giờ")))
                .andExpect(jsonPath("$.data.reply").value(containsString("90 ngày")));

        // Cumulative stock validation across dishes sharing an ingredient
        String ingCode = "P5-CUM-" + UUID.randomUUID().toString().substring(0, 6);
        long ingId = db.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost) VALUES (?, 'Tôm P5', 'kg', 10, 120000) RETURNING id",
                Long.class, ingCode
        );
        long catId = db.queryForObject("SELECT id FROM dish_categories ORDER BY id LIMIT 1", Long.class);
        long d1 = db.queryForObject("INSERT INTO dishes(category_id, code, name, price, status) VALUES (?, ?, 'Món P5 A', 200000, 'ACTIVE') RETURNING id", Long.class, catId, "P5-A-" + UUID.randomUUID().toString().substring(0, 5));
        long d2 = db.queryForObject("INSERT INTO dishes(category_id, code, name, price, status) VALUES (?, ?, 'Món P5 B', 200000, 'ACTIVE') RETURNING id", Long.class, catId, "P5-B-" + UUID.randomUUID().toString().substring(0, 5));
        db.update("INSERT INTO recipe_items(dish_id, ingredient_id, quantity) VALUES (?, ?, 6.000)", d1, ingId);
        db.update("INSERT INTO recipe_items(dish_id, ingredient_id, quantity) VALUES (?, ?, 6.000)", d2, ingId);

        Dish dish1 = dishRepository.findWithDetailsById(d1).orElseThrow();
        Dish dish2 = dishRepository.findWithDetailsById(d2).orElseThrow();
        assertThat(menuCandidateService.isSetMenuStockSufficient(List.of(dish1), 1)).isTrue();
        assertThat(menuCandidateService.isSetMenuStockSufficient(List.of(dish1, dish2), 1)).isFalse();

        // ISS-05: Inverted range and > 366 days rejected with 400
        mvc.perform(get("/api/v1/admin/dashboard/overview")
                .param("startDate", "2026-12-10")
                .param("endDate", "2026-12-01")
                .header("Authorization", "Bearer " + admin))
                .andExpect(status().isBadRequest());

        mvc.perform(get("/api/v1/admin/reports/profit")
                .param("startDate", "2025-01-01")
                .param("endDate", "2026-12-10")
                .header("Authorization", "Bearer " + admin))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("366 ngày")));
    }
}
