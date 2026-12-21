package com.banquethub;

import com.banquethub.modules.ai.service.MenuCandidateService;
import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.repository.DishRepository;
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
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.LinkedHashMap;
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
class Phase7TableScalingAndPricingIntegrationTest {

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

    @AfterEach
    void cleanup() {
        String defaultSlotsJson = "[{\"code\":\"MORNING\",\"name\":\"Ca Sáng\",\"startTime\":\"07:30\",\"endTime\":\"10:30\",\"enabled\":true}," +
                "{\"code\":\"LUNCH\",\"name\":\"Ca Trưa\",\"startTime\":\"10:30\",\"endTime\":\"14:30\",\"enabled\":true}," +
                "{\"code\":\"AFTERNOON\",\"name\":\"Ca Chiều\",\"startTime\":\"14:30\",\"endTime\":\"17:30\",\"enabled\":true}," +
                "{\"code\":\"DINNER\",\"name\":\"Ca Tối\",\"startTime\":\"17:30\",\"endTime\":\"21:30\",\"enabled\":true}]";
        db.update("UPDATE catering_booking_settings SET daily_limit_enabled = TRUE, max_orders_per_day = 15, " +
                "slot_limit_enabled = TRUE, max_orders_per_slot = 6, counted_statuses = 'PENDING_PAYMENT,PAID,PREPARING', " +
                "service_hours_enabled = TRUE, service_start_time = '07:30:00', service_end_time = '21:30:00', " +
                "min_lead_time_hours = 24, max_advance_booking_days = 90, " +
                "table10_portion_increase_percent = 60.00, table10_price_increase_percent = 60.00, service_slots_json = ? WHERE id = 1", defaultSlotsJson);

        db.update("DELETE FROM dish_price_histories WHERE dish_id IN (SELECT id FROM dishes WHERE code LIKE 'P7-%')");
        db.update("DELETE FROM order_ingredient_consumptions WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p7-%@example.test')");
        db.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p7-%@example.test'))");
        db.update("DELETE FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p7-%@example.test')");
        db.update("DELETE FROM order_status_histories WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p7-%@example.test')");
        db.update("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p7-%@example.test')");
        db.update("DELETE FROM orders WHERE customer_email LIKE 'p7-%@example.test'");
        db.update("DELETE FROM recipe_items WHERE dish_id IN (SELECT id FROM dishes WHERE code LIKE 'P7-%')");
        db.update("DELETE FROM recipe_items WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P7-%')");
        db.update("DELETE FROM dishes WHERE code LIKE 'P7-%'");
        db.update("DELETE FROM ingredients WHERE code LIKE 'P7-%'");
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

    private Map<String, Object> baseBookingSettingsPayload(BigDecimal portionPct, BigDecimal pricePct) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("dailyLimitEnabled", true);
        map.put("maxOrdersPerDay", 15);
        map.put("slotLimitEnabled", true);
        map.put("maxOrdersPerSlot", 6);
        map.put("countedStatuses", List.of("PENDING_PAYMENT", "PAID", "PREPARING"));
        map.put("serviceHoursEnabled", true);
        map.put("serviceStartTime", "07:30");
        map.put("serviceEndTime", "21:30");
        map.put("minLeadTimeHours", 24);
        map.put("maxAdvanceBookingDays", 90);
        map.put("table10PortionIncreasePercent", portionPct);
        map.put("table10PriceIncreasePercent", pricePct);
        map.put("serviceSlots", List.of(
                Map.of("code", "MORNING", "name", "Ca Sáng", "startTime", "07:30", "endTime", "10:30", "enabled", true),
                Map.of("code", "DINNER", "name", "Ca Tối", "startTime", "17:30", "endTime", "21:30", "enabled", true)
        ));
        return map;
    }

    @Test
    void iss29BookingSettingsScalingValidationAndPersistence() throws Exception {
        String admin = login("admin@banquethub.vn", "Admin@123");

        mvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(baseBookingSettingsPayload(new BigDecimal("-1"), new BigDecimal("60")))))
                .andExpect(status().isBadRequest());

        mvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(baseBookingSettingsPayload(new BigDecimal("70"), new BigDecimal("201")))))
                .andExpect(status().isBadRequest());

        mvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(baseBookingSettingsPayload(new BigDecimal("70"), new BigDecimal("50")))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.table10PortionIncreasePercent").value(70.0))
                .andExpect(jsonPath("$.data.table10PriceIncreasePercent").value(50.0));

        mvc.perform(get("/api/v1/orders/booking-settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.table10PortionIncreasePercent").value(70.0))
                .andExpect(jsonPath("$.data.table10PriceIncreasePercent").value(50.0));
    }

    @Test
    void iss29DualPricingHistoryScalingPreviewAndOrderSnapshotImmutability() throws Exception {
        String admin = login("admin@banquethub.vn", "Admin@123");
        String user = login("user@banquethub.vn", "User@123");

        String suffix = UUID.randomUUID().toString().substring(0, 6);
        long ingId = db.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost) VALUES (?, 'Hải sản P7', 'kg', 100.000, 100000) RETURNING id",
                Long.class, "P7-ING-" + suffix
        );
        long catId = db.queryForObject("SELECT id FROM dish_categories ORDER BY id LIMIT 1", Long.class);

        // Create dish at 200,000 VND for bàn 6 without explicit priceTable10 -> auto +60% = 320,000 VND
        String dishCode = "P7-DISH-" + suffix;
        JsonNode created = body(mvc.perform(post("/api/v1/admin/catalog/dishes")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "code", dishCode,
                        "name", "Món P7 Quy Đổi",
                        "categoryId", catId,
                        "price", 200000,
                        "status", "ACTIVE",
                        "recipeItems", List.of(Map.of("ingredientId", ingId, "quantity", 1.0))
                ))))).path("data");
        long dishId = created.path("id").asLong();
        assertThat(created.path("effectivePriceTable10").decimalValue()).isEqualByComparingTo("320000.00");
        assertThat(created.path("estimatedCostTable10").decimalValue()).isEqualByComparingTo("160000.00");

        // Override explicit priceTable10 = 300,000 VND -> price history records old=null, new=300000
        Map<String, Object> updateBody = new LinkedHashMap<>();
        updateBody.put("code", dishCode);
        updateBody.put("name", "Món P7 Quy Đổi");
        updateBody.put("categoryId", catId);
        updateBody.put("price", 200000);
        updateBody.put("priceTable10", 300000);
        updateBody.put("priceChangeReason", "Giá ưu đãi bàn 10");
        updateBody.put("status", "ACTIVE");
        updateBody.put("recipeItems", List.of(Map.of("ingredientId", ingId, "quantity", 1.0)));

        body(mvc.perform(put("/api/v1/admin/catalog/dishes/" + dishId)
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(updateBody))));

        mvc.perform(get("/api/v1/admin/catalog/dishes/" + dishId + "/price-histories")
                        .header("Authorization", "Bearer " + admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].priceTable10New").value(300000));

        // Preview bàn 6 vs bàn 10
        JsonNode p6 = body(mvc.perform(post("/api/v1/orders/preview")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "tableCount", 2,
                        "guestsPerTable", 6,
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))).path("data");
        assertThat(p6.path("totalAmount").decimalValue()).isEqualByComparingTo("400000.00");
        assertThat(p6.path("ingredientDemands").get(0).path("requiredQuantity").decimalValue()).isEqualByComparingTo("2.000");

        JsonNode p10 = body(mvc.perform(post("/api/v1/orders/preview")
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "tableCount", 2,
                        "guestsPerTable", 10,
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ))))).path("data");
        assertThat(p10.path("totalAmount").decimalValue()).isEqualByComparingTo("600000.00");
        assertThat(p10.path("ingredientDemands").get(0).path("requiredQuantity").decimalValue()).isEqualByComparingTo("3.200");

        // Place order with bàn 10 -> snapshot & reservation locked at 600,000 and 3.200 kg
        OffsetDateTime eventTime = OffsetDateTime.now(VN_ZONE).plusDays(2).withHour(18).withMinute(0).withSecond(0).withNano(0);
        Map<String, Object> orderPayload = new LinkedHashMap<>();
        orderPayload.put("customerName", "Khách P7");
        orderPayload.put("customerPhone", "0912345678");
        orderPayload.put("customerEmail", "p7-order@example.test");
        orderPayload.put("eventDateTime", eventTime.toString());
        orderPayload.put("tableCount", 2);
        orderPayload.put("guestsPerTable", 10);
        orderPayload.put("guestCount", 20);
        orderPayload.put("eventLocation", "Hà Nội");
        orderPayload.put("items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1)));

        JsonNode order = body(mvc.perform(post("/api/v1/orders")
                .header("Authorization", "Bearer " + user)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(orderPayload)))).path("data");
        long orderId = order.path("id").asLong();
        assertThat(order.path("guestsPerTable").asInt()).isEqualTo(10);
        assertThat(order.path("portionScalePercent").decimalValue()).isEqualByComparingTo("60.00");
        assertThat(order.path("totalAmount").decimalValue()).isEqualByComparingTo("600000.00");
        assertThat(order.path("reservation").path("items").get(0).path("reservedQuantity").decimalValue())
                .isEqualByComparingTo("3.200");

        // Change dish price & booking % AFTER order creation -> old order stays 100% unchanged
        updateBody.put("priceTable10", 450000);
        mvc.perform(put("/api/v1/admin/catalog/dishes/" + dishId)
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(updateBody)))
                .andExpect(status().isOk());
        mvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + admin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(baseBookingSettingsPayload(new BigDecimal("80"), new BigDecimal("80")))))
                .andExpect(status().isOk());

        JsonNode fetched = body(mvc.perform(get("/api/v1/orders/" + orderId)
                .header("Authorization", "Bearer " + user))).path("data");
        assertThat(fetched.path("totalAmount").decimalValue()).isEqualByComparingTo("600000.00");
        assertThat(fetched.path("portionScalePercent").decimalValue()).isEqualByComparingTo("60.00");
    }

    @Test
    void iss29StrictGuestBoundsValidationAndAiMultiplierStockCheck() throws Exception {
        String admin = login("admin@banquethub.vn", "Admin@123");
        String user = login("user@banquethub.vn", "User@123");
        String suffix = UUID.randomUUID().toString().substring(0, 6);

        long ingId = db.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost) VALUES (?, 'Tôm P7', 'kg', 6.000, 150000) RETURNING id",
                Long.class, "P7-ING-ST-" + suffix
        );
        long catId = db.queryForObject("SELECT id FROM dish_categories ORDER BY id LIMIT 1", Long.class);
        long dishId = body(mvc.perform(post("/api/v1/admin/catalog/dishes")
                .header("Authorization", "Bearer " + admin)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "code", "P7-DISH-ST-" + suffix,
                        "name", "Tôm Hấp P7",
                        "categoryId", catId,
                        "price", 250000,
                        "status", "ACTIVE",
                        "recipeItems", List.of(Map.of("ingredientId", ingId, "quantity", 1.0))
                ))))).path("data").path("id").asLong();

        OffsetDateTime eventTime = OffsetDateTime.now(VN_ZONE).plusDays(3).withHour(18).withMinute(0).withSecond(0).withNano(0);

        // guestsPerTable = 8 -> 400
        mvc.perform(post("/api/v1/orders/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "tableCount", 2,
                                "guestsPerTable", 8,
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("6 khách/bàn hoặc 10 khách/bàn")));

        // Explicit bàn 6 with guestCount = 20 (> 7*2=14) -> 400
        Map<String, Object> bad6 = new LinkedHashMap<>();
        bad6.put("customerName", "P7 Bad6");
        bad6.put("customerPhone", "0912345678");
        bad6.put("customerEmail", "p7-bad6@example.test");
        bad6.put("eventDateTime", eventTime.toString());
        bad6.put("tableCount", 2);
        bad6.put("guestsPerTable", 6);
        bad6.put("guestCount", 20);
        bad6.put("eventLocation", "Hà Nội");
        bad6.put("items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1)));
        mvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + user)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(bad6)))
                .andExpect(status().isBadRequest());

        // Explicit bàn 10 with guestCount = 12 (< 8*2=16) -> 400
        Map<String, Object> bad10 = new LinkedHashMap<>(bad6);
        bad10.put("guestsPerTable", 10);
        bad10.put("guestCount", 12);
        mvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + user)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(bad10)))
                .andExpect(status().isBadRequest());

        // Stock check with 6.000 kg across 5 tables: bàn 6 needs 5.000 kg (OK), bàn 10 needs 8.000 kg (insufficient)
        Dish d = dishRepository.findWithDetailsById(dishId).orElseThrow();
        assertThat(menuCandidateService.isSetMenuStockSufficient(List.of(d), 5, 6)).isTrue();
        assertThat(menuCandidateService.isSetMenuStockSufficient(List.of(d), 5, 10)).isFalse();
    }
}
