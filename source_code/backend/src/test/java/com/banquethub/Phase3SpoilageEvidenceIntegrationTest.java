package com.banquethub;

import com.banquethub.modules.catalog.entity.Ingredient;
import com.banquethub.modules.catalog.repository.IngredientRepository;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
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
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class Phase3SpoilageEvidenceIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private IngredientRepository ingredientRepository;

    private final List<Long> createdIngredientIds = new ArrayList<>();
    private final List<Long> createdReceiptIds = new ArrayList<>();
    private final List<Long> createdOrderIds = new ArrayList<>();

    @AfterEach
    void cleanup() {
        for (Long receiptId : createdReceiptIds) {
            jdbcTemplate.update(
                    "DELETE FROM stock_movements WHERE reference_id = ? AND reference_type IN ('STOCK_RECEIPT', 'STOCK_RECEIPT_CANCEL')",
                    receiptId);
            jdbcTemplate.update("DELETE FROM stock_receipt_items WHERE receipt_id = ?", receiptId);
            jdbcTemplate.update("DELETE FROM stock_receipts WHERE id = ?", receiptId);
        }
        createdReceiptIds.clear();

        for (Long orderId : createdOrderIds) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_id = ? AND reference_type = 'ORDER'", orderId);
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

        for (Long ingId : createdIngredientIds) {
            jdbcTemplate.update("DELETE FROM stock_reservation_items WHERE ingredient_id = ?", ingId);
            jdbcTemplate.update("DELETE FROM stock_movements WHERE ingredient_id = ?", ingId);
            jdbcTemplate.update("DELETE FROM stock_adjustments WHERE ingredient_id = ?", ingId);
            jdbcTemplate.update("DELETE FROM stock_receipt_items WHERE ingredient_id = ?", ingId);
            jdbcTemplate.update("DELETE FROM ingredients WHERE id = ?", ingId);
        }
        createdIngredientIds.clear();
    }

    private String loginInternal(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/internal/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private String loginCustomer() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", "user@banquethub.vn", "password", "User@123"))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private Ingredient createTestIngredient(BigDecimal stock, BigDecimal avgCost) {
        Ingredient ing = new Ingredient();
        ing.setCode("ING-V27-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase());
        ing.setName("Nguyên liệu test V27 " + UUID.randomUUID().toString().substring(0, 4));
        ing.setUnit("kg");
        ing.setCurrentStock(stock);
        ing.setAvgUnitCost(avgCost);
        ing.setMinStockThreshold(new BigDecimal("1.000"));
        ing.setActive(true);
        Ingredient saved = ingredientRepository.save(ing);
        createdIngredientIds.add(saved.getId());
        return saved;
    }

    @Test
    @DisplayName("TC-STD-21: PENDING chưa trừ kho & chưa vào P&L; APPROVED chụp unit_cost_snapshot bất biến trước khi nhập lô giá mới")
    void tc01_pendingDoesNotDeductAndApproveSnapshotsCostBeforeNewReceipt() throws Exception {
        String empToken = loginInternal("employee@banquethub.vn", "Employee@123");
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        Ingredient ing = createTestIngredient(new BigDecimal("20.000"), new BigDecimal("100000.0000"));
        String today = LocalDate.now(VN_ZONE).toString();

        BigDecimal baselineMaterialCost = queryMaterialCost(adminToken, today, today);

        // 1. Employee upload ảnh minh chứng
        MockMultipartFile png = new MockMultipartFile("file", "spoil.png", "image/png", new byte[]{1, 2, 3, 4});
        MvcResult upRes = mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(png)
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isOk())
                .andReturn();
        String evidenceUrl = objectMapper.readTree(upRes.getResponse().getContentAsString()).path("data").path("url").asText();
        assertThat(evidenceUrl).startsWith("/uploads/evidence/");

        // 2. Employee gửi phiếu báo hỏng -5 kg -> PENDING, chưa trừ kho, chưa chụp giá, chưa vào P&L
        MvcResult createRes = mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", -5.0,
                                "reason", "Hư hỏng do rò rỉ tủ mát bảo quản",
                                "evidenceImageUrl", evidenceUrl
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.adjustmentCategory").value("SPOILAGE"))
                .andExpect(jsonPath("$.data.approvalStatus").value("PENDING"))
                .andExpect(jsonPath("$.data.evidenceImageUrl").value(evidenceUrl))
                .andExpect(jsonPath("$.data.unitCostSnapshot").doesNotExist())
                .andReturn();

        long adjId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        Ingredient afterPending = ingredientRepository.findById(ing.getId()).orElseThrow();
        assertThat(afterPending.getCurrentStock()).isEqualByComparingTo("20.000");
        assertThat(queryMaterialCost(adminToken, today, today)).isEqualByComparingTo(baselineMaterialCost);

        // 3. Admin duyệt APPROVED tại thời điểm avg_unit_cost = 100.000
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments/{id}/approve", adjId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("reviewNote", "Đã kiểm ảnh thực tế"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.approvalStatus").value("APPROVED"))
                .andExpect(jsonPath("$.data.unitCostSnapshot").value(100000.0))
                .andExpect(jsonPath("$.data.reviewedByName").isNotEmpty())
                .andExpect(jsonPath("$.data.reviewNote").value("Đã kiểm ảnh thực tế"));

        Ingredient afterApprove = ingredientRepository.findById(ing.getId()).orElseThrow();
        assertThat(afterApprove.getCurrentStock()).isEqualByComparingTo("15.000");

        // Tổn thất tăng đúng 5 * 100.000 = 500.000đ
        BigDecimal materialCostAfterApprove = queryMaterialCost(adminToken, today, today);
        assertThat(materialCostAfterApprove).isEqualByComparingTo(baselineMaterialCost.add(new BigDecimal("500000")));

        // 4. Nhập lô mới 15 kg giá 200.000đ làm avg_unit_cost đổi sang 150.000đ
        Long supplierId = jdbcTemplate.queryForObject("SELECT id FROM suppliers WHERE active = TRUE ORDER BY id LIMIT 1", Long.class);
        MvcResult receiptRes = mockMvc.perform(post("/api/v1/admin/stock-receipts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierId", supplierId,
                                "receiptDate", today,
                                "confirmImmediately", true,
                                "items", List.of(Map.of("ingredientId", ing.getId(), "quantity", 15, "unitPrice", 200000))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        createdReceiptIds.add(objectMapper.readTree(receiptRes.getResponse().getContentAsString()).path("data").path("id").asLong());

        // Snapshot và P&L tổn thất lịch sử giữ nguyên 100.000đ/kg (500.000đ), không bị đội theo giá nhập mới
        BigDecimal snapshotInDb = jdbcTemplate.queryForObject(
                "SELECT unit_cost_snapshot FROM stock_adjustments WHERE id = ?", BigDecimal.class, adjId);
        assertThat(snapshotInDb).isEqualByComparingTo("100000.0000");
        assertThat(queryMaterialCost(adminToken, today, today)).isEqualByComparingTo(materialCostAfterApprove);
    }

    @Test
    @DisplayName("TC-STD-48a: Từ chối REJECTED bắt buộc reviewNote, giữ nguyên tồn kho & không tính vào P&L")
    void tc02_rejectRequiresNoteAndDoesNotMutateStock() throws Exception {
        String empToken = loginInternal("employee@banquethub.vn", "Employee@123");
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        Ingredient ing = createTestIngredient(new BigDecimal("12.000"), new BigDecimal("80000.0000"));
        String today = LocalDate.now(VN_ZONE).toString();
        BigDecimal baselineMaterialCost = queryMaterialCost(adminToken, today, today);

        MvcResult createRes = mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", -3.0,
                                "reason", "Nghi vấn hư hỏng bao bì",
                                "evidenceImageUrl", "/uploads/evidence/sample.png"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long adjId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // Thiếu reviewNote -> 400
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments/{id}/reject", adjId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewNote\":\"   \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("lý do từ chối")));

        // Từ chối hợp lệ
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments/{id}/reject", adjId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewNote\":\"Ảnh mờ, nguyên liệu vẫn sử dụng được\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.approvalStatus").value("REJECTED"))
                .andExpect(jsonPath("$.data.unitCostSnapshot").doesNotExist());

        assertThat(ingredientRepository.findById(ing.getId()).orElseThrow().getCurrentStock()).isEqualByComparingTo("12.000");
        assertThat(queryMaterialCost(adminToken, today, today)).isEqualByComparingTo(baselineMaterialCost);

        // Không cho phép duyệt phiếu đã REJECTED -> 400
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments/{id}/approve", adjId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("TC-STD-38: Chặn dữ liệu sai, ảnh >5MB (413), sai MIME (400), sai phân quyền (403) và ID không tồn tại (404)")
    void tc03_validationAndAuthorizationAndFileLimitChecks() throws Exception {
        String userToken = loginCustomer();
        String empToken = loginInternal("employee@banquethub.vn", "Employee@123");
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        Ingredient ing = createTestIngredient(new BigDecimal("10.000"), new BigDecimal("50000.0000"));

        // ROLE_USER bị chặn ở upload và spoilage-reports -> 403
        MockMultipartFile smallPng = new MockMultipartFile("file", "test.png", "image/png", new byte[]{1, 2, 3});
        mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(smallPng)
                        .header("Authorization", "Bearer " + userToken))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", -1.0,
                                "reason", "Khách tự gọi",
                                "evidenceImageUrl", "/uploads/evidence/x.png"
                        ))))
                .andExpect(status().isForbidden());

        // ROLE_EMPLOYEE gửi MANUAL_CORRECTION hoặc gọi endpoint Admin -> 403
        mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "adjustmentCategory", "MANUAL_CORRECTION",
                                "quantityChange", -1.0,
                                "reason", "Cố gửi manual",
                                "evidenceImageUrl", "/uploads/evidence/x.png"
                        ))))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/v1/admin/inventory/adjustments")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", 2.0,
                                "reason", "Nhân viên gọi endpoint admin"
                        ))))
                .andExpect(status().isForbidden());

        // Upload ảnh > 5MB -> 413 FILE_TOO_LARGE
        byte[] over5Mb = new byte[5 * 1024 * 1024 + 64];
        MockMultipartFile giantPng = new MockMultipartFile("file", "huge.png", "image/png", over5Mb);
        mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(giantPng)
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isPayloadTooLarge())
                .andExpect(jsonPath("$.error").value("FILE_TOO_LARGE"));

        // Upload sai MIME -> 400
        MockMultipartFile pdfFile = new MockMultipartFile("file", "bad.pdf", "application/pdf", new byte[]{1, 2, 3});
        mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(pdfFile)
                        .header("Authorization", "Bearer " + empToken))
                .andExpect(status().isBadRequest());

        // Thiếu ảnh minh chứng khi SPOILAGE -> 400
        mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", -1.0,
                                "reason", "Thiếu ảnh",
                                "evidenceImageUrl", ""
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("ảnh minh chứng")));

        // Đường dẫn ảnh độc hại / path traversal -> 400
        mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", -1.0,
                                "reason", "Link xấu",
                                "evidenceImageUrl", "javascript:alert(1)"
                        ))))
                .andExpect(status().isBadRequest());

        // Số lượng >= 0 hoặc quá nhỏ (< 0.001) cho SPOILAGE -> 400
        for (double badQty : List.of(0.0, 5.0, -0.0004)) {
            mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                            .header("Authorization", "Bearer " + empToken)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(Map.of(
                                    "ingredientId", ing.getId(),
                                    "quantityChange", badQty,
                                    "reason", "Số lượng sai chuẩn",
                                    "evidenceImageUrl", "/uploads/evidence/ok.png"
                            ))))
                    .andExpect(status().isBadRequest());
        }

        // Nguyên liệu không tồn tại -> 404
        mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", 999999L,
                                "quantityChange", -1.0,
                                "reason", "Không tồn tại",
                                "evidenceImageUrl", "/uploads/evidence/ok.png"
                        ))))
                .andExpect(status().isNotFound());

        // Chặn tạo tay RECEIPT_CANCEL_LOSS từ endpoint điều chỉnh -> 400
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "adjustmentCategory", "RECEIPT_CANCEL_LOSS",
                                "quantityChange", -1.0,
                                "reason", "Giả mạo loại hủy nhập"
                        ))))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("TC-STD-48b: Tương thích ngược MANUAL_CORRECTION (kể cả tăng dương khi tồn < giữ chỗ) và chặn duyệt âm quá mức")
    void tc04_backwardCompatibleManualCorrectionAllowsPositiveBelowReserved() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Ingredient ing = createTestIngredient(new BigDecimal("3.000"), new BigDecimal("90000.0000"));

        // Tạo 1 stock_reservation ACTIVE giữ 5.000 kg (lớn hơn currentStock 3.000) để kiểm biên điều chỉnh dương
        Long customerId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = 'user@banquethub.vn'", Long.class);
        String code = "ORD-V27-" + UUID.randomUUID().toString().substring(0, 6).toUpperCase();
        OffsetDateTime eventTime = OffsetDateTime.now(VN_ZONE).plusDays(2);
        OffsetDateTime expiresAt = OffsetDateTime.now(VN_ZONE).plusMinutes(15);
        Long orderId = jdbcTemplate.queryForObject(
                "INSERT INTO orders (order_code, user_id, customer_name, customer_phone, customer_email, event_location, " +
                        "event_date_time, table_count, guest_count, order_status, payment_status, payment_expires_at, subtotal_amount, discount_amount, total_amount) " +
                        "VALUES (?, ?, 'Test', '0901234567', 'user@banquethub.vn', 'HN', ?, 5, 50, 'PENDING_PAYMENT', 'UNPAID', ?, 1000000, 0, 1000000) RETURNING id",
                Long.class, code, customerId, eventTime, expiresAt);
        createdOrderIds.add(orderId);

        Long resId = jdbcTemplate.queryForObject(
                "INSERT INTO stock_reservations (order_id, status, expires_at) VALUES (?, 'ACTIVE', ?) RETURNING id",
                Long.class, orderId, expiresAt);
        jdbcTemplate.update(
                "INSERT INTO stock_reservation_items (reservation_id, ingredient_id, reserved_quantity, unit) VALUES (?, ?, 5.000, 'kg')",
                resId, ing.getId());

        // 1. Điều chỉnh DƯƠNG khi currentStock (3 + 1 = 4) vẫn < activeReserved (5) -> PHẢI HỢP LỆ (201)
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", 1.0,
                                "reason", "Nhập bù kiểm kê không truyền adjustmentCategory"
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.adjustmentCategory").value("MANUAL_CORRECTION"))
                .andExpect(jsonPath("$.data.approvalStatus").value("APPROVED"))
                .andExpect(jsonPath("$.data.unitCostSnapshot").value(90000.0));

        // 2. Điều chỉnh ÂM làm tụt dưới activeReserved -> 400
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", -0.5,
                                "reason", "Thử trừ dưới sàn giữ chỗ"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.message").value(containsString("được giữ bởi các đơn đặt tiệc")));
    }

    @Test
    @DisplayName("TC-STD-48c: Hai Admin duyệt đồng thời 1 phiếu SPOILAGE PENDING -> chỉ 1 luồng thành công, tồn chỉ trừ 1 lần")
    void tc05_concurrentAdminApproveOnlyOneSucceeds() throws Exception {
        String empToken = loginInternal("employee@banquethub.vn", "Employee@123");
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Ingredient ing = createTestIngredient(new BigDecimal("10.000"), new BigDecimal("75000.0000"));

        MvcResult createRes = mockMvc.perform(post("/api/v1/employee/inventory/spoilage-reports")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "ingredientId", ing.getId(),
                                "quantityChange", -2.0,
                                "reason", "Kiểm thử đồng thời 2 Admin duyệt",
                                "evidenceImageUrl", "/uploads/evidence/race.png"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        long adjId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService pool = Executors.newFixedThreadPool(2);
        try {
            Callable<Integer> task = () -> {
                ready.countDown();
                start.await();
                return mockMvc.perform(post("/api/v1/admin/inventory/adjustments/{id}/approve", adjId)
                                .header("Authorization", "Bearer " + adminToken)
                                .contentType(MediaType.APPLICATION_JSON)
                                .content("{\"reviewNote\":\"Duyệt đồng thời\"}"))
                        .andReturn()
                        .getResponse()
                        .getStatus();
            };
            Future<Integer> f1 = pool.submit(task);
            Future<Integer> f2 = pool.submit(task);
            ready.await();
            start.countDown();

            List<Integer> statuses = List.of(f1.get(), f2.get());
            assertThat(statuses.stream().filter(s -> s == 200).count()).isEqualTo(1L);
            assertThat(statuses.stream().filter(s -> s == 400 || s == 409).count()).isEqualTo(1L);
        } finally {
            pool.shutdownNow();
        }

        // Tồn kho chỉ bị trừ đúng 1 lần (10 - 2 = 8)
        assertThat(ingredientRepository.findById(ing.getId()).orElseThrow().getCurrentStock()).isEqualByComparingTo("8.000");
    }

    private BigDecimal queryMaterialCost(String adminToken, String startDate, String endDate) throws Exception {
        MvcResult res = mockMvc.perform(get("/api/v1/admin/reports/profit")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", startDate)
                        .param("endDate", endDate))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode data = objectMapper.readTree(res.getResponse().getContentAsString()).path("data");
        return data.path("materialCost").decimalValue();
    }
}
