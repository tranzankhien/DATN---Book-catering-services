package com.banquethub;

import com.banquethub.modules.notifications.service.EmailTemplate;
import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.fasterxml.jackson.databind.JsonNode;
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

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class OrderSetupTimeIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private OrderRepository orderRepository;

    private final List<Long> createdOrderIds = new ArrayList<>();

    @AfterEach
    void cleanup() {
        for (Long orderId : createdOrderIds) {
            jdbcTemplate.update("DELETE FROM stock_reservation_items WHERE reservation_id IN (SELECT id FROM stock_reservations WHERE order_id = ?)", orderId);
            jdbcTemplate.update("DELETE FROM stock_reservations WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_status_histories WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM order_items WHERE order_id = ?", orderId);
            jdbcTemplate.update("DELETE FROM orders WHERE id = ?", orderId);
        }
        createdOrderIds.clear();
    }

    private String loginCustomer() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"user@banquethub.vn\",\"password\":\"User@123\"}"))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private OffsetDateTime futureMorningEventInFutureWeek() {
        LocalDate targetDate = LocalDate.now(VN_ZONE).plusDays(7).with(TemporalAdjusters.nextOrSame(DayOfWeek.SATURDAY));
        return targetDate.atTime(8, 0).atZone(VN_ZONE).toOffsetDateTime();
    }

    private Map<String, Object> baseOrderPayload(OffsetDateTime eventDateTime) {
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);
        Map<String, Object> body = new HashMap<>();
        body.put("customerName", "Setup Time Test");
        body.put("customerPhone", "0912345678");
        body.put("customerEmail", "user@banquethub.vn");
        body.put("eventDateTime", eventDateTime.toString());
        body.put("tableCount", 1);
        body.put("guestCount", 6);
        body.put("guestsPerTable", 6);
        body.put("eventLocation", "Sảnh Test Setup");
        body.put("items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1)));
        return body;
    }

    @Test
    @DisplayName("Setup time defaults to 2h before event, accepts previous-day setup, rejects <30m or past, and enters payloadHash + email")
    void setupDateTimeValidationDefaultsAndContracts() throws Exception {
        String token = loginCustomer();
        OffsetDateTime eventDt = futureMorningEventInFutureWeek();

        // 1. Omitted setupDateTime -> defaults to eventDt - 2h
        Map<String, Object> defaultReq = baseOrderPayload(eventDt);
        MvcResult defaultRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(defaultReq)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode defaultData = objectMapper.readTree(defaultRes.getResponse().getContentAsString()).path("data");
        long defaultOrderId = defaultData.path("id").asLong();
        createdOrderIds.add(defaultOrderId);
        OffsetDateTime returnedDefaultSetup = OffsetDateTime.parse(defaultData.path("setupDateTime").asText());
        assertThat(returnedDefaultSetup.toInstant()).isEqualTo(eventDt.minusHours(2).toInstant());

        // 2. Explicit cross-day previous-evening setup (20:00 the day before an 08:00 morning banquet)
        OffsetDateTime prevEveningSetup = eventDt.toLocalDate().minusDays(1).atTime(20, 0).atZone(VN_ZONE).toOffsetDateTime();
        String idemKey = "setup-idem-" + UUID.randomUUID();
        Map<String, Object> crossDayReq = baseOrderPayload(eventDt);
        crossDayReq.put("setupDateTime", prevEveningSetup.toString());
        crossDayReq.put("idempotencyKey", idemKey);

        MvcResult crossDayRes = mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(crossDayReq)))
                .andExpect(status().isCreated())
                .andReturn();

        JsonNode crossDayData = objectMapper.readTree(crossDayRes.getResponse().getContentAsString()).path("data");
        long crossDayOrderId = crossDayData.path("id").asLong();
        createdOrderIds.add(crossDayOrderId);
        OffsetDateTime returnedCrossDaySetup = OffsetDateTime.parse(crossDayData.path("setupDateTime").asText());
        assertThat(returnedCrossDaySetup.toInstant()).isEqualTo(prevEveningSetup.toInstant());

        // Verify EmailTemplate includes Giờ vào setup row
        Order persisted = orderRepository.findByIdempotencyKey(idemKey).orElseThrow();
        String html = EmailTemplate.render(persisted, "PAYMENT_CONFIRMED", "http://localhost:5173");
        assertThat(html).contains("Giờ vào setup:");
        assertThat(html).contains("20:00");

        // 3. Reusing same Idempotency-Key with different setupDateTime must reject (400 BUSINESS_RULE_VIOLATION)
        Map<String, Object> alteredSetupReq = baseOrderPayload(eventDt);
        alteredSetupReq.put("setupDateTime", eventDt.minusMinutes(45).toString());
        alteredSetupReq.put("idempotencyKey", idemKey);
        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + token)
                        .header("Idempotency-Key", idemKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(alteredSetupReq)))
                .andExpect(status().isBadRequest());

        // 4. Reject setup less than 30 minutes before event
        Map<String, Object> tooCloseReq = baseOrderPayload(eventDt);
        tooCloseReq.put("setupDateTime", eventDt.minusMinutes(29).toString());
        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(tooCloseReq)))
                .andExpect(status().isBadRequest());

        // 5. Reject setup in the past
        Map<String, Object> pastReq = baseOrderPayload(eventDt);
        pastReq.put("setupDateTime", OffsetDateTime.now(VN_ZONE).minusMinutes(5).toString());
        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(pastReq)))
                .andExpect(status().isBadRequest());
    }
}
