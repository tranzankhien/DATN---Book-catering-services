package com.banquethub;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.blob.enabled=false"
})
@AutoConfigureMockMvc
class Phase1R2ComplianceIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdSavedMenuIds = new ArrayList<>();
    private Long dishToRestoreActive = null;

    @AfterEach
    void cleanup() {
        String defaultSlotsJson = "[{\"code\":\"MORNING\",\"name\":\"Ca Sáng\",\"startTime\":\"07:30\",\"endTime\":\"10:30\",\"enabled\":true},"
                + "{\"code\":\"LUNCH\",\"name\":\"Ca Trưa\",\"startTime\":\"10:30\",\"endTime\":\"14:30\",\"enabled\":true},"
                + "{\"code\":\"AFTERNOON\",\"name\":\"Ca Chiều\",\"startTime\":\"14:30\",\"endTime\":\"17:30\",\"enabled\":true},"
                + "{\"code\":\"DINNER\",\"name\":\"Ca Tối\",\"startTime\":\"17:30\",\"endTime\":\"21:30\",\"enabled\":true}]";
        jdbcTemplate.update(
                "UPDATE catering_booking_settings SET daily_limit_enabled = TRUE, max_orders_per_day = 15, " +
                        "slot_limit_enabled = TRUE, max_orders_per_slot = 6, " +
                        "counted_statuses = 'PENDING_PAYMENT,PAID,PREPARING', " +
                        "service_hours_enabled = TRUE, service_start_time = '07:30:00', service_end_time = '21:30:00', " +
                        "min_lead_time_hours = 24, service_slots_json = CAST(? AS jsonb) WHERE id = 1",
                defaultSlotsJson
        );
        if (dishToRestoreActive != null) {
            jdbcTemplate.update("UPDATE dishes SET status = 'ACTIVE' WHERE id = ?", dishToRestoreActive);
            dishToRestoreActive = null;
        }
        for (Long smId : createdSavedMenuIds) {
            jdbcTemplate.update("DELETE FROM customer_saved_menus WHERE id = ?", smId);
        }
        createdSavedMenuIds.clear();
        for (Long orderId : createdOrderIds) {
            jdbcTemplate.update("DELETE FROM email_outbox WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM payment_transactions WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_ingredient_consumptions WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_status_histories WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id = ?)", orderId);
            jdbcTemplate.update("DELETE FROM stock_reservations WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_items WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM orders WHERE id = ?", orderId);
        }
        createdOrderIds.clear();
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
    @DisplayName("TC-STD-01 & TC-STD-07: Public booking endpoints hide capacity counts; Admin availability requires ROLE_ADMIN")
    void publicBookingEndpointsHideCapacityAndAdminRequiresRole() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        String userToken = login("user@banquethub.vn", "User@123");

        String dateStr = OffsetDateTime.now(VN_ZONE).plusDays(5).toLocalDate().toString();

        mockMvc.perform(get("/api/v1/orders/booking-settings"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.minLeadTimeHours").value(24))
                .andExpect(jsonPath("$.data.maxOrdersPerDay").doesNotExist())
                .andExpect(jsonPath("$.data.dailyLimitEnabled").doesNotExist())
                .andExpect(jsonPath("$.data.slotLimitEnabled").doesNotExist());

        mockMvc.perform(get("/api/v1/orders/booking-availability").param("date", dateStr))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.dateFull").value(false))
                .andExpect(jsonPath("$.data.maxOrdersPerDay").doesNotExist())
                .andExpect(jsonPath("$.data.dailyRemainingCount").doesNotExist())
                .andExpect(jsonPath("$.data.slots[0].remainingCount").doesNotExist())
                .andExpect(jsonPath("$.data.slots[0].bookedCount").doesNotExist());

        mockMvc.perform(get("/api/v1/admin/booking-settings/availability")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("date", dateStr))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.maxOrdersPerDay").exists())
                .andExpect(jsonPath("$.data.dailyRemainingCount").exists());

        mockMvc.perform(get("/api/v1/admin/booking-settings/availability")
                        .header("Authorization", "Bearer " + userToken)
                        .param("date", dateStr))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("TC-STD-02: serviceHoursEnabled=false with slotLimitEnabled=true rejects time outside enabled slots")
    void slotLimitRejectsOutsideEnabledSlotsEvenWhenServiceHoursDisabled() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        String userToken = login("user@banquethub.vn", "User@123");
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);

        Map<String, Object> settings = Map.of(
                "dailyLimitEnabled", true,
                "maxOrdersPerDay", 15,
                "slotLimitEnabled", true,
                "maxOrdersPerSlot", 6,
                "countedStatuses", List.of("PENDING_PAYMENT", "PAID", "PREPARING"),
                "serviceHoursEnabled", false,
                "serviceStartTime", "07:30",
                "serviceEndTime", "21:30",
                "minLeadTimeHours", 24,
                "serviceSlots", List.of(
                        Map.of("code", "DINNER", "name", "Ca Tối", "startTime", "17:30", "endTime", "21:30", "enabled", true)
                )
        );
        mockMvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(settings)))
                .andExpect(status().isOk());

        OffsetDateTime outsideSlot = OffsetDateTime.now(VN_ZONE).plusDays(3).withHour(11).withMinute(0).withSecond(0).withNano(0);
        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách Test R2",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", outsideSlot.toString(),
                                "tableCount", 2,
                                "guestCount", 20,
                                "eventLocation", "Sảnh A",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").exists());
    }

    @Test
    @DisplayName("TC-STD-45: SavedMenu metadata update succeeds with existing HIDDEN dish; partial null guestCount validates ratio")
    void savedMenuEdgeCases() throws Exception {
        String userToken = login("user@banquethub.vn", "User@123");
        List<Long> activeDishIds = jdbcTemplate.queryForList(
                "SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 2", Long.class);
        Long dish1 = activeDishIds.get(0);
        Long dish2 = activeDishIds.get(1);

        // Create saved menu with null defaultGuestCount (defaults to tableCount * 6 = 12 in Phase 7)
        Map<String, Object> createPayload = new HashMap<>();
        createPayload.put("name", "Tiệc Gia Đình Test");
        createPayload.put("defaultTableCount", 2);
        createPayload.put("defaultGuestCount", null);
        createPayload.put("source", "MANUAL");
        createPayload.put("items", List.of(Map.of("dishId", dish1, "quantityPerTable", 1)));

        MvcResult createRes = mockMvc.perform(post("/api/v1/customer/saved-menus")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(createPayload)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.defaultGuestCount").value(12))
                .andExpect(jsonPath("$.data.defaultGuestsPerTable").value(6))
                .andReturn();
        Long smId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdSavedMenuIds.add(smId);

        // Hide dish1 and verify metadata update still succeeds when keeping dish1
        jdbcTemplate.update("UPDATE dishes SET status = 'HIDDEN' WHERE id = ?", dish1);
        dishToRestoreActive = dish1;

        mockMvc.perform(put("/api/v1/customer/saved-menus/" + smId)
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Tiệc Gia Đình Đã Sửa Tên",
                                "note", "Ghi chú mới",
                                "defaultTableCount", 2,
                                "defaultGuestCount", 20,
                                "source", "MANUAL",
                                "items", List.of(
                                        Map.of("dishId", dish1, "quantityPerTable", 1),
                                        Map.of("dishId", dish2, "quantityPerTable", 1)
                                )
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.name").value("Tiệc Gia Đình Đã Sửa Tên"))
                .andExpect(jsonPath("$.data.hasHiddenDishes").value(true));
    }

    @Test
    @DisplayName("ISS-10 (Q5) & MediaUpload: Anonymous reference polling omits reservation/histories; ROLE_USER blocked on /uploads/images")
    void anonymousReferencePayloadAndUploadAuthorization() throws Exception {
        String userToken = login("user@banquethub.vn", "User@123");

        MockMultipartFile file = new MockMultipartFile("file", "test.png", "image/png", new byte[]{1, 2, 3, 4});
        mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(file)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        OffsetDateTime eventTime = OffsetDateTime.now(VN_ZONE).plusDays(4).withHour(18).withMinute(0).withSecond(0).withNano(0);
        MvcResult orderRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách Reference Q5",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", eventTime.toString(),
                                "tableCount", 2,
                                "guestCount", 20,
                                "eventLocation", "Sảnh B",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long orderId = objectMapper.readTree(orderRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(orderId);

        MvcResult payRes = mockMvc.perform(post("/api/v1/payments/sepay/create")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("orderId", orderId))))
                .andExpect(status().isOk())
                .andReturn();
        String ref = objectMapper.readTree(payRes.getResponse().getContentAsString()).path("data").path("transactionReference").asText();

        // Anonymous polling returns minimal payload
        mockMvc.perform(get("/api/v1/payments/reference/" + ref))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.orderId").value(orderId))
                .andExpect(jsonPath("$.data.reservation").doesNotExist())
                .andExpect(jsonPath("$.data.statusHistories").isEmpty());
    }
}
