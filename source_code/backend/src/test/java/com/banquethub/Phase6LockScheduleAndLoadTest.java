package com.banquethub;

import com.banquethub.modules.ai.service.AiRateLimiterService;
import com.banquethub.modules.payments.config.SePayConfig;
import com.banquethub.modules.users.entity.UserLockScheduleActionType;
import com.banquethub.modules.users.service.UserLockScheduleScheduler;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.server.ResponseStatusException;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.atomic.AtomicInteger;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class Phase6LockScheduleAndLoadTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    MockMvc mvc;
    @Autowired
    ObjectMapper json;
    @Autowired
    JdbcTemplate db;
    @Autowired
    UserLockScheduleScheduler lockScheduleScheduler;
    @Autowired
    SePayConfig sePayConfig;
    @Autowired
    AiRateLimiterService aiRateLimiterService;

    @AfterEach
    void cleanup() {
        db.update("UPDATE users SET active = TRUE, lock_reason = NULL, locked_at = NULL, locked_by = NULL WHERE email = 'admin@banquethub.vn'");
        db.update("DELETE FROM user_lock_schedules WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'p6-%@example.test')");
        db.update("DELETE FROM ai_recommendation_usage WHERE user_id IN (SELECT id FROM users WHERE email LIKE 'p6-%@example.test')");
        db.update("DELETE FROM order_ingredient_consumptions WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p6-%@example.test' OR user_id IN (SELECT id FROM users WHERE email LIKE 'p6-%@example.test'))");
        db.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p6-%@example.test' OR user_id IN (SELECT id FROM users WHERE email LIKE 'p6-%@example.test')))");
        db.update("DELETE FROM stock_reservations WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p6-%@example.test' OR user_id IN (SELECT id FROM users WHERE email LIKE 'p6-%@example.test'))");
        db.update("DELETE FROM order_status_histories WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p6-%@example.test' OR user_id IN (SELECT id FROM users WHERE email LIKE 'p6-%@example.test'))");
        db.update("DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE customer_email LIKE 'p6-%@example.test' OR user_id IN (SELECT id FROM users WHERE email LIKE 'p6-%@example.test'))");
        db.update("DELETE FROM orders WHERE customer_email LIKE 'p6-%@example.test' OR user_id IN (SELECT id FROM users WHERE email LIKE 'p6-%@example.test')");
        db.update("DELETE FROM users WHERE email LIKE 'p6-%@example.test'");

        db.update("DELETE FROM recipe_items WHERE dish_id IN (SELECT id FROM dishes WHERE code LIKE 'P6-%')");
        db.update("DELETE FROM recipe_items WHERE ingredient_id IN (SELECT id FROM ingredients WHERE code LIKE 'P6-%')");
        db.update("DELETE FROM dishes WHERE code LIKE 'P6-%'");
        db.update("DELETE FROM ingredients WHERE code LIKE 'P6-%'");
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

    @Test
    void iss12UserLockSchedulesLastAdminProtectionAndAuthOtpBlockWorkEndToEnd() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        Long primaryAdminId = db.queryForObject("SELECT id FROM users WHERE email = 'admin@banquethub.vn'", Long.class);

        // 1. Self-lock blocked (400)
        mvc.perform(patch("/api/v1/admin/users/" + primaryAdminId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("active", false, "reason", "Self test"))))
                .andExpect(status().isBadRequest());

        // 2. Create customer user + second admin
        String custEmail = "p6-user-" + UUID.randomUUID().toString().substring(0, 6) + "@example.test";
        JsonNode createdUser = body(mvc.perform(post("/api/v1/admin/users")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "fullName", "P6 Customer",
                        "email", custEmail,
                        "password", "User@1234",
                        "phone", "0901234567",
                        "role", "ROLE_USER",
                        "active", true
                ))))).path("data");
        long custId = createdUser.path("id").asLong();
        String custToken = login(custEmail, "User@1234");

        // Mark unverified OTP state to test OTP lockout bypass guard
        db.update("UPDATE users SET email_verified = FALSE, verification_code = '654321', verification_expires_at = NOW() + interval '15 minutes' WHERE id = ?", custId);

        OffsetDateTime lockAt = OffsetDateTime.now(VN_ZONE).plusHours(2);
        OffsetDateTime unlockAt = OffsetDateTime.now(VN_ZONE).plusHours(5);

        // 3. Create scheduled lock & optional unlock -> duplicate rejected with 409 -> cancel -> 200 CANCELLED
        JsonNode scheduleNode = body(mvc.perform(post("/api/v1/admin/users/" + custId + "/lock-schedules")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "actionType", UserLockScheduleActionType.LOCK_AND_OPTIONAL_UNLOCK.name(),
                        "scheduledLockAt", lockAt.toString(),
                        "scheduledUnlockAt", unlockAt.toString(),
                        "reason", "Tạm khóa kiểm tra"
                ))))).path("data");
        long scheduleId = scheduleNode.path("id").asLong();
        assertThat(scheduleNode.path("status").asText()).isEqualTo("PENDING");

        mvc.perform(post("/api/v1/admin/users/" + custId + "/lock-schedules")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "actionType", "LOCK_AND_OPTIONAL_UNLOCK",
                                "scheduledLockAt", lockAt.plusMinutes(5).toString()
                        ))))
                .andExpect(status().isConflict());

        mvc.perform(get("/api/v1/admin/users/" + custId + "/lock-schedules")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].id").value(scheduleId));

        mvc.perform(post("/api/v1/admin/users/" + custId + "/lock-schedules/" + scheduleId + "/cancel")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("cancelReason", "Hủy thử"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"));

        // 4. Create new schedule, make lock due -> scheduler locks user -> JWT gets 401 & OTP verify/resend blocked
        JsonNode activeSchedule = body(mvc.perform(post("/api/v1/admin/users/" + custId + "/lock-schedules")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "actionType", "LOCK_AND_OPTIONAL_UNLOCK",
                        "scheduledLockAt", lockAt.toString(),
                        "scheduledUnlockAt", unlockAt.toString(),
                        "reason", "Khóa tự động đến hạn"
                ))))).path("data");
        long activeScheduleId = activeSchedule.path("id").asLong();

        db.update("UPDATE user_lock_schedules SET scheduled_lock_at = NOW() - interval '2 minutes' WHERE id = ?", activeScheduleId);
        lockScheduleScheduler.processDueSchedules();

        Boolean custActiveAfterLock = db.queryForObject("SELECT active FROM users WHERE id = ?", Boolean.class, custId);
        String schStatusAfterLock = db.queryForObject("SELECT status FROM user_lock_schedules WHERE id = ?", String.class, activeScheduleId);
        assertThat(custActiveAfterLock).isFalse();
        assertThat(schStatusAfterLock).isEqualTo("LOCKED_WAITING_UNLOCK");

        mvc.perform(get("/api/v1/users/profile").header("Authorization", "Bearer " + custToken))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", custEmail, "code", "654321"))))
                .andExpect(status().isUnauthorized());
        mvc.perform(post("/api/v1/auth/resend-verification")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", custEmail))))
                .andExpect(status().isUnauthorized());

        // 5. Make unlock due -> scheduler unlocks user -> JWT/profile works again
        db.update("UPDATE user_lock_schedules SET scheduled_unlock_at = NOW() - interval '1 minute' WHERE id = ?", activeScheduleId);
        lockScheduleScheduler.processDueSchedules();

        Boolean custActiveAfterUnlock = db.queryForObject("SELECT active FROM users WHERE id = ?", Boolean.class, custId);
        String schStatusAfterUnlock = db.queryForObject("SELECT status FROM user_lock_schedules WHERE id = ?", String.class, activeScheduleId);
        assertThat(custActiveAfterUnlock).isTrue();
        assertThat(schStatusAfterUnlock).isEqualTo("EXECUTED");

        mvc.perform(get("/api/v1/users/profile").header("Authorization", "Bearer " + custToken))
                .andExpect(status().isOk());

        // 6. Scheduler re-checks last-active-admin rule at execution time
        String admin2Email = "p6-admin2-" + UUID.randomUUID().toString().substring(0, 6) + "@example.test";
        long admin2Id = body(mvc.perform(post("/api/v1/admin/users")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "fullName", "P6 Admin 2",
                        "email", admin2Email,
                        "password", "Admin@1234",
                        "role", "ROLE_ADMIN",
                        "active", true
                ))))).path("data").path("id").asLong();

        long admin2SchId = body(mvc.perform(post("/api/v1/admin/users/" + admin2Id + "/lock-schedules")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "actionType", "LOCK_AND_OPTIONAL_UNLOCK",
                        "scheduledLockAt", OffsetDateTime.now(VN_ZONE).plusHours(1).toString(),
                        "reason", "Should auto-cancel if last admin"
                ))))).path("data").path("id").asLong();

        // Simulate primary admin becoming inactive before scheduler runs
        db.update("UPDATE users SET active = FALSE WHERE id = ?", primaryAdminId);
        db.update("UPDATE user_lock_schedules SET scheduled_lock_at = NOW() - interval '1 minute' WHERE id = ?", admin2SchId);
        lockScheduleScheduler.processDueSchedules();
        db.update("UPDATE users SET active = TRUE WHERE id = ?", primaryAdminId);

        assertThat(db.queryForObject("SELECT active FROM users WHERE id = ?", Boolean.class, admin2Id)).isTrue();
        assertThat(db.queryForObject("SELECT status FROM user_lock_schedules WHERE id = ?", String.class, admin2SchId)).isEqualTo("CANCELLED");

        // 7. UNLOCK_ONLY schedule on immediately locked user
        mvc.perform(patch("/api/v1/admin/users/" + custId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("active", false, "reason", "Khóa tức thì"))))
                .andExpect(status().isOk());

        mvc.perform(post("/api/v1/admin/users/" + custId + "/lock-schedules")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "actionType", "UNLOCK_ONLY",
                                "scheduledUnlockAt", OffsetDateTime.now(VN_ZONE).plusHours(1).toString(),
                                "reason", "Mở lại sau 1 giờ"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("LOCKED_WAITING_UNLOCK"));
    }

    @Test
    void iss07HealthEndpointAndSePayExternalizedConfigWork() throws Exception {
        assertThat(sePayConfig.checkoutUrl).isNotBlank();
        assertThat(sePayConfig.apiUrl).isNotBlank();

        mvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("UP"))
                .andExpect(jsonPath("$.data.database").value("PostgreSQL Connected"));
    }

    @Test
    void iss06ConcurrentBookingAndAiRateLimiterAndSemaphoreLoadTest() throws Exception {
        String adminToken = login("admin@banquethub.vn", "Admin@123");
        String userToken = login("user@banquethub.vn", "User@123");
        long userId = db.queryForObject("SELECT id FROM users WHERE email = 'user@banquethub.vn'", Long.class);

        // AI rate limiter enforces 429 TOO_MANY_REQUESTS when exceeding maxPerHour
        String aiTestEmail = "p6-ai-" + UUID.randomUUID().toString().substring(0, 6) + "@example.test";
        long aiUserId = body(mvc.perform(post("/api/v1/admin/users")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "fullName", "P6 AI User",
                        "email", aiTestEmail,
                        "password", "User@1234",
                        "role", "ROLE_USER",
                        "active", true
                ))))).path("data").path("id").asLong();
        String aiUserToken = login(aiTestEmail, "User@1234");

        aiRateLimiterService.acquireUsageSlot(aiUserId, "gemini-flash-lite-latest", "GEMINI", 2);
        aiRateLimiterService.acquireUsageSlot(aiUserId, "gemini-flash-lite-latest", "GEMINI", 2);
        assertThatThrownBy(() -> aiRateLimiterService.acquireUsageSlot(aiUserId, "gemini-flash-lite-latest", "GEMINI", 2))
                .isInstanceOf(ResponseStatusException.class)
                .satisfies(ex -> assertThat(((ResponseStatusException) ex).getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));

        // 12 concurrent AI menu recommendation HTTP calls -> zero 5xx responses
        ExecutorService aiPool = Executors.newFixedThreadPool(12);
        CountDownLatch aiLatch = new CountDownLatch(1);
        List<Future<Integer>> aiFutures = new ArrayList<>();
        String aiPayload = json.writeValueAsString(Map.of(
                "tableCount", 2,
                "guestsPerTable", 10,
                "budgetAmount", 5000000,
                "requestText", "Tiệc gia đình truyền thống"
        ));
        for (int i = 0; i < 12; i++) {
            aiFutures.add(aiPool.submit(() -> {
                aiLatch.await();
                MvcResult res = mvc.perform(post("/api/v1/ai/menu/recommendations")
                                .header("Authorization", "Bearer " + aiUserToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(aiPayload))
                        .andReturn();
                return res.getResponse().getStatus();
            }));
        }
        aiLatch.countDown();
        for (Future<Integer> f : aiFutures) {
            int code = f.get();
            assertThat(code).isIn(200, 429);
        }
        aiPool.shutdown();

        // 20-thread concurrency booking test on limited stock (10 kg total, 2 kg per 1-table order -> max 5 orders)
        String suffix = UUID.randomUUID().toString().substring(0, 6);
        long ingId = db.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost) VALUES (?, 'Nguyên liệu P6', 'kg', 10.000, 100000) RETURNING id",
                Long.class, "P6-ING-" + suffix
        );
        long catId = db.queryForObject("SELECT id FROM dish_categories ORDER BY id LIMIT 1", Long.class);
        long dishId = body(mvc.perform(post("/api/v1/admin/catalog/dishes")
                .header("Authorization", "Bearer " + adminToken)
                .contentType(MediaType.APPLICATION_JSON)
                .content(json.writeValueAsString(Map.of(
                        "code", "P6-DISH-" + suffix,
                        "name", "Món P6 Load",
                        "categoryId", catId,
                        "price", 300000,
                        "status", "ACTIVE",
                        "recipeItems", List.of(Map.of("ingredientId", ingId, "quantity", 2.0))
                ))))).path("data").path("id").asLong();

        OffsetDateTime eventTime = OffsetDateTime.now(VN_ZONE).plusDays(2).withHour(18).withMinute(0).withSecond(0).withNano(0);
        ExecutorService orderPool = Executors.newFixedThreadPool(20);
        CountDownLatch orderLatch = new CountDownLatch(1);
        AtomicInteger createdCount = new AtomicInteger(0);
        AtomicInteger serverErrorCount = new AtomicInteger(0);
        List<Integer> statuses = Collections.synchronizedList(new ArrayList<>());

        List<Future<?>> orderFutures = new ArrayList<>();
        for (int i = 0; i < 20; i++) {
            final int idx = i;
            orderFutures.add(orderPool.submit(() -> {
                orderLatch.await();
                String payload = json.writeValueAsString(Map.of(
                        "customerName", "P6 Load " + idx,
                        "customerPhone", "0912345678",
                        "customerEmail", "p6-load-" + idx + "@example.test",
                        "eventDateTime", eventTime.toString(),
                        "tableCount", 1,
                        "guestCount", 10,
                        "eventLocation", "Hà Nội",
                        "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                ));
                MvcResult res = mvc.perform(post("/api/v1/orders")
                                .header("Authorization", "Bearer " + userToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content(payload))
                        .andReturn();
                int st = res.getResponse().getStatus();
                statuses.add(st);
                if (st == 201) {
                    createdCount.incrementAndGet();
                } else if (st >= 500) {
                    serverErrorCount.incrementAndGet();
                }
                return null;
            }));
        }
        orderLatch.countDown();
        for (Future<?> f : orderFutures) {
            f.get();
        }
        orderPool.shutdown();

        assertThat(serverErrorCount.get()).isZero();
        assertThat(createdCount.get()).isBetween(1, 5);
        assertThat(statuses).allMatch(s -> s == 201 || s == 400 || s == 409);
        assertThat(db.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", java.math.BigDecimal.class, ingId))
                .isGreaterThanOrEqualTo(java.math.BigDecimal.ZERO);
    }
}
