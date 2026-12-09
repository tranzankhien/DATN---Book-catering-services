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
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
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
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class Phase8ExtensionIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final List<Long> createdOrderIds = new ArrayList<>();
    private final List<Long> createdSavedMenuIds = new ArrayList<>();
    private Long hiddenDishIdToRestore = null;

    @AfterEach
    void restoreDefaultsAndCleanup() {
        String defaultSlotsJson = "[{\"code\":\"MORNING\",\"name\":\"Ca Sáng\",\"startTime\":\"07:30\",\"endTime\":\"10:30\",\"enabled\":true},"
                + "{\"code\":\"LUNCH\",\"name\":\"Ca Trưa\",\"startTime\":\"10:30\",\"endTime\":\"14:30\",\"enabled\":true},"
                + "{\"code\":\"AFTERNOON\",\"name\":\"Ca Chiều\",\"startTime\":\"14:30\",\"endTime\":\"17:30\",\"enabled\":true},"
                + "{\"code\":\"DINNER\",\"name\":\"Ca Tối\",\"startTime\":\"17:30\",\"endTime\":\"21:30\",\"enabled\":true}]";
        jdbcTemplate.update(
                "UPDATE catering_booking_settings SET daily_limit_enabled = TRUE, max_orders_per_day = 15, " +
                "slot_limit_enabled = TRUE, max_orders_per_slot = 6, " +
                "counted_statuses = 'PENDING_PAYMENT,PAID,PREPARING', " +
                "service_hours_enabled = TRUE, service_start_time = '07:30:00', service_end_time = '21:30:00', " +
                "min_lead_time_hours = 24, service_slots_json = ? WHERE id = 1",
                defaultSlotsJson
        );

        if (hiddenDishIdToRestore != null) {
            jdbcTemplate.update("UPDATE dishes SET status = 'ACTIVE' WHERE id = ?", hiddenDishIdToRestore);
            hiddenDishIdToRestore = null;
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

    @Test
    @DisplayName("Portal Auth Split: Customer không thể đăng nhập cổng nội bộ và Admin/Staff không thể đăng nhập cổng khách hàng")
    void portalLoginSeparationWorks() throws Exception {
        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "admin@banquethub.vn", "password", "Admin@123"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "employee@banquethub.vn", "password", "Employee@123"))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/auth/internal/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "user@banquethub.vn", "password", "User@123"))))
                .andExpect(status().isForbidden());

        assertThat(loginCustomer("user@banquethub.vn", "User@123")).isNotBlank();
        assertThat(loginInternal("admin@banquethub.vn", "Admin@123")).isNotBlank();
        assertThat(loginInternal("employee@banquethub.vn", "Employee@123")).isNotBlank();
    }

    @Test
    @DisplayName("ISS-01 & ISS-02: Cấu hình giới hạn đơn, kiểm tra đồng thời pessimistic lock, hoàn quota khi hủy và chặn ngoài giờ phục vụ")
    void bookingSettingsCapacityAndServiceHoursEnforced() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String userToken = loginCustomer("user@banquethub.vn", "User@123");
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);

        // Customer cannot read/update admin booking settings
        mockMvc.perform(get("/api/v1/admin/booking-settings").header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        // Invalid slot (endTime <= startTime) returns 400
        Map<String, Object> badPayload = Map.of(
                "dailyLimitEnabled", true,
                "maxOrdersPerDay", 2,
                "slotLimitEnabled", true,
                "maxOrdersPerSlot", 1,
                "countedStatuses", List.of("PENDING_PAYMENT", "PAID", "PREPARING", "COMPLETED"),
                "serviceHoursEnabled", true,
                "serviceStartTime", "07:30",
                "serviceEndTime", "21:30",
                "minLeadTimeHours", 24,
                "serviceSlots", List.of(Map.of("code", "EVENING", "name", "Ca Tối", "startTime", "20:00", "endTime", "18:00", "enabled", true))
        );
        mockMvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(badPayload)))
                .andExpect(status().isBadRequest());

        // Valid config: max 2/day, max 1/slot, NOON disabled, EVENING enabled
        Map<String, Object> validSettings = Map.of(
                "dailyLimitEnabled", true,
                "maxOrdersPerDay", 2,
                "slotLimitEnabled", true,
                "maxOrdersPerSlot", 1,
                "countedStatuses", List.of("PENDING_PAYMENT", "PAID", "PREPARING", "COMPLETED"),
                "serviceHoursEnabled", true,
                "serviceStartTime", "07:30",
                "serviceEndTime", "21:30",
                "minLeadTimeHours", 24,
                "serviceSlots", List.of(
                        Map.of("code", "NOON", "name", "Ca Trưa", "startTime", "10:30", "endTime", "14:30", "enabled", false),
                        Map.of("code", "EVENING", "name", "Ca Tối", "startTime", "16:00", "endTime", "21:30", "enabled", true)
                )
        );
        mockMvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validSettings)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.maxOrdersPerDay").value(2));

        OffsetDateTime targetDay = OffsetDateTime.now(VN_ZONE).plusDays(15);
        while (jdbcTemplate.queryForObject(
                "SELECT count(*) FROM orders WHERE DATE(event_date_time AT TIME ZONE 'Asia/Ho_Chi_Minh') = ? AND order_status IN ('PENDING_PAYMENT','PAID','PREPARING','COMPLETED')",
                Long.class, targetDay.toLocalDate()) > 0) {
            targetDay = targetDay.plusDays(1);
        }
        String targetDateStr = targetDay.toLocalDate().toString();

        // Check public availability endpoint (R2: hides numeric capacity counts)
        mockMvc.perform(get("/api/v1/orders/booking-availability").param("date", targetDateStr))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.dateFull").value(false))
                .andExpect(jsonPath("$.data.dailyRemainingCount").doesNotExist())
                .andExpect(jsonPath("$.data.maxOrdersPerDay").doesNotExist());

        // Check admin availability endpoint returns full numeric capacity
        mockMvc.perform(get("/api/v1/admin/booking-settings/availability")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("date", targetDateStr))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.dailyRemainingCount").value(2));

        // ISS-02: Outside service hours (23:00) flagged on preview (canProceed=false) & rejected (400) on create even though > 24h
        OffsetDateTime outsideHours = targetDay.withHour(23).withMinute(0).withSecond(0).withNano(0);
        mockMvc.perform(post("/api/v1/orders/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "tableCount", 2,
                                "guestCount", 20,
                                "eventDateTime", outsideHours.toString(),
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.canProceed").value(false))
                .andExpect(jsonPath("$.data.validationMessages").isNotEmpty());

        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách Ngoài Giờ",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", outsideHours.toString(),
                                "tableCount", 2,
                                "guestCount", 20,
                                "eventLocation", "Sảnh A",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isBadRequest());

        // ISS-02: Disabled slot (12:00 in NOON) rejected
        OffsetDateTime disabledSlotTime = targetDay.withHour(12).withMinute(0).withSecond(0).withNano(0);
        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "customerName", "Khách Test Slot",
                                "customerPhone", "0912345678",
                                "customerEmail", "user@banquethub.vn",
                                "eventDateTime", disabledSlotTime.toString(),
                                "tableCount", 2,
                                "guestCount", 20,
                                "eventLocation", "Sảnh A",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isBadRequest());

        // ISS-01: Concurrent booking into EVENING slot (maxOrdersPerSlot = 1) -> only 1 succeeds, 1 rejected
        OffsetDateTime eveningTime = targetDay.withHour(18).withMinute(0).withSecond(0).withNano(0);
        String orderBody = objectMapper.writeValueAsString(Map.of(
                "customerName", "Khách Test Đồng Thời",
                "customerPhone", "0912345678",
                "customerEmail", "user@banquethub.vn",
                "eventDateTime", eveningTime.toString(),
                "tableCount", 2,
                "guestCount", 20,
                "eventLocation", "Sảnh B",
                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
        ));

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        Callable<Integer> task = () -> {
            ready.countDown();
            start.await();
            MvcResult res = mockMvc.perform(post("/api/v1/orders")
                            .header("Authorization", "Bearer " + userToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(orderBody))
                    .andReturn();
            if (res.getResponse().getStatus() == 201) {
                long id = objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
                synchronized (createdOrderIds) {
                    createdOrderIds.add(id);
                }
            }
            return res.getResponse().getStatus();
        };
        Future<Integer> f1 = pool.submit(task);
        Future<Integer> f2 = pool.submit(task);
        ready.await();
        start.countDown();
        int s1 = f1.get();
        int s2 = f2.get();
        pool.shutdown();

        assertThat(List.of(s1, s2)).containsExactlyInAnyOrder(201, 400);
        assertThat(createdOrderIds).hasSize(1);
        Long survivingOrderId = createdOrderIds.get(0);

        // Cancel order -> releases slot quota so another booking succeeds
        mockMvc.perform(post("/api/v1/orders/{id}/cancel", survivingOrderId)
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reason\":\"Đổi kế hoạch\"}"))
                .andExpect(status().isOk());

        MvcResult rebookRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(orderBody))
                .andExpect(status().isCreated())
                .andReturn();
        Long rebookId = objectMapper.readTree(rebookRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdOrderIds.add(rebookId);

        // Changing service hours later must NOT break existing order retrieval
        Map<String, Object> narrowedSettings = Map.of(
                "dailyLimitEnabled", true,
                "maxOrdersPerDay", 12,
                "slotLimitEnabled", true,
                "maxOrdersPerSlot", 6,
                "countedStatuses", List.of("PENDING_PAYMENT", "PAID", "PREPARING", "COMPLETED"),
                "serviceHoursEnabled", true,
                "serviceStartTime", "09:00",
                "serviceEndTime", "17:00",
                "minLeadTimeHours", 24,
                "serviceSlots", List.of(
                        Map.of("code", "NOON", "name", "Ca Trưa", "startTime", "10:30", "endTime", "14:30", "enabled", true)
                )
        );
        mockMvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(narrowedSettings)))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/orders/{id}", rebookId)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.id").value(rebookId));
    }

    @Test
    @DisplayName("ISS-03: Thực đơn tự tạo của khách hàng cách ly theo userId, không lẫn với template menus và cảnh báo khi món bị ẩn")
    void customerSavedMenusCrudOwnershipAndHiddenDishWarning() throws Exception {
        String userAToken = loginCustomer("user@banquethub.vn", "User@123");
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String userBToken = loginCustomer("khachvip@banquethub.vn", "User@123");

        List<Long> dishIds = jdbcTemplate.queryForList("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 2", Long.class);
        assertThat(dishIds).hasSize(2);
        Long dish1 = dishIds.get(0);
        Long dish2 = dishIds.get(1);

        String uniqueMenuName = "Menu Riêng P8 " + UUID.randomUUID().toString().substring(0, 6);
        MvcResult createRes = mockMvc.perform(post("/api/v1/customer/saved-menus")
                        .header("Authorization", "Bearer " + userAToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", uniqueMenuName,
                                "note", "Ghi chú riêng",
                                "defaultTableCount", 6,
                                "defaultGuestCount", 60,
                                "source", "MANUAL",
                                "items", List.of(
                                        Map.of("dishId", dish1, "quantityPerTable", 1),
                                        Map.of("dishId", dish2, "quantityPerTable", 1)
                                )
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.hasHiddenDishes").value(false))
                .andReturn();

        Long savedMenuId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdSavedMenuIds.add(savedMenuId);

        // User B cannot access/delete User A's saved menu (403)
        mockMvc.perform(get("/api/v1/customer/saved-menus/{id}", savedMenuId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/v1/customer/saved-menus/{id}", savedMenuId)
                        .header("Authorization", "Bearer " + userBToken))
                .andExpect(status().isForbidden());

        // Public /api/v1/menus must NOT include customer's personal saved menu
        MvcResult publicMenus = mockMvc.perform(get("/api/v1/menus")).andExpect(status().isOk()).andReturn();
        assertThat(publicMenus.getResponse().getContentAsString()).doesNotContain(uniqueMenuName);

        // Admin hides dish1 -> saved menu shows hasHiddenDishes = true and excludes dish1 from activePricePerTable
        hiddenDishIdToRestore = dish1;
        mockMvc.perform(patch("/api/v1/admin/catalog/dishes/{id}/status", dish1)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"HIDDEN\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/customer/saved-menus/{id}", savedMenuId)
                        .header("Authorization", "Bearer " + userAToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.hasHiddenDishes").value(true))
                .andExpect(jsonPath("$.data.activeItemsCount").value(1))
                .andExpect(jsonPath("$.data.warnings").isNotEmpty());
    }

    @Test
    @DisplayName("Chặn chấm công/tạo kỳ lương tương lai & xử lý ngoại lệ toàn cục trả về 400/404 JSON chuẩn")
    void futureAttendanceBlockedAndGlobalExceptionHandledCleanly() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long empId = jdbcTemplate.queryForObject("SELECT id FROM employees ORDER BY id LIMIT 1", Long.class);

        // Future date attendance -> 400
        String tomorrow = LocalDate.now(VN_ZONE).plusDays(1).toString();
        mockMvc.perform(put("/api/v1/admin/attendance/{empId}/{date}", empId, tomorrow)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"attendanceStatus\":\"PRESENT\",\"note\":\"test\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        // Non-existent payroll period with valid body -> 404
        mockMvc.perform(put("/api/v1/admin/payroll-periods/{id}", 999999L)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"standardWorkdays\":26,\"note\":\"test\"}"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.success").value(false));

        // Future month attendance summary -> 400
        YearMonth nextMonth = YearMonth.now(VN_ZONE).plusMonths(1);
        mockMvc.perform(get("/api/v1/admin/attendance/summary")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("year", String.valueOf(nextMonth.getYear()))
                        .param("month", String.valueOf(nextMonth.getMonthValue())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        // Future month payroll period creation -> 400
        mockMvc.perform(post("/api/v1/admin/payroll-periods")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "year", nextMonth.getYear(),
                                "month", nextMonth.getMonthValue(),
                                "standardWorkdays", 26
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        // Report invalid date range -> 400 JSON (not 500)
        mockMvc.perform(get("/api/v1/admin/reports/revenue")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", "2026-12-31")
                        .param("endDate", "2026-01-01"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));

        // Type mismatch path variable -> 400 JSON (not 500)
        mockMvc.perform(get("/api/v1/admin/orders/not-a-number")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false));
    }
}
