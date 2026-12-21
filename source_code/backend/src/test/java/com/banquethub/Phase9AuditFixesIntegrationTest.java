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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.blob.enabled=false"
})
@AutoConfigureMockMvc
class Phase9AuditFixesIntegrationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private Long createdReceiptId;
    private Long createdExportReqId;
    private Long touchedIngredientId;
    private BigDecimal originalStock;

    @AfterEach
    void cleanup() {
        if (createdExportReqId != null) {
            String code = jdbcTemplate.queryForObject("SELECT code FROM stock_export_requests WHERE id = ?", String.class, createdExportReqId);
            if (code != null) {
                jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_type = 'STOCK_EXPORT_REQUEST' AND reference_id = ?", createdExportReqId);
            }
            jdbcTemplate.update("DELETE FROM stock_export_requests WHERE id = ?", createdExportReqId);
            createdExportReqId = null;
        }
        if (createdReceiptId != null) {
            jdbcTemplate.update("DELETE FROM stock_movements WHERE reference_id = ? AND reference_type IN ('STOCK_RECEIPT', 'STOCK_RECEIPT_CANCEL')", createdReceiptId);
            jdbcTemplate.update("DELETE FROM stock_adjustments WHERE code LIKE ?", "ADJ-HPN-" + createdReceiptId + "-%");
            jdbcTemplate.update("DELETE FROM stock_receipts WHERE id = ?", createdReceiptId);
            createdReceiptId = null;
        }
        if (touchedIngredientId != null && originalStock != null) {
            jdbcTemplate.update("UPDATE ingredients SET current_stock = ? WHERE id = ?", originalStock, touchedIngredientId);
            touchedIngredientId = null;
            originalStock = null;
        }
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

    @Test
    @DisplayName("Voucher Wallet: Khách xem danh sách mã khả dụng theo tài khoản và lịch sử sử dụng")
    void customerVoucherWalletWorks() throws Exception {
        String custToken = loginCustomer();

        mockMvc.perform(get("/api/v1/vouchers/available")
                        .header("Authorization", "Bearer " + custToken)
                        .param("orderAmount", "15000000"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray())
                .andExpect(jsonPath("$.data[0].code").isNotEmpty());

        mockMvc.perform(get("/api/v1/vouchers/my-usages"))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(get("/api/v1/vouchers/my-usages")
                        .header("Authorization", "Bearer " + custToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data").isArray());
    }

    @Test
    @DisplayName("Upload & Cancel Stock Receipt: Bắt buộc ảnh minh chứng và hoàn trừ tồn kho khi hủy phiếu đã nhập")
    void uploadImageAndCancelConfirmedStockReceiptWorks() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        // 1. Upload valid PNG & reject invalid file
        MockMultipartFile validPng = new MockMultipartFile("file", "damage.png", "image/png", new byte[]{1, 2, 3, 4});
        MvcResult uploadRes = mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(validPng)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.url").isNotEmpty())
                .andReturn();
        String evidenceUrl = objectMapper.readTree(uploadRes.getResponse().getContentAsString()).path("data").path("url").asText();
        assertThat(evidenceUrl).startsWith("/uploads/evidence/");

        MockMultipartFile badFile = new MockMultipartFile("file", "evil.txt", "text/plain", "hello".getBytes());
        mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(badFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        // 2. Create & confirm receipt
        Long supplierId = jdbcTemplate.queryForObject("SELECT id FROM suppliers WHERE active = TRUE ORDER BY id LIMIT 1", Long.class);
        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE active = TRUE ORDER BY id LIMIT 1", Long.class);
        touchedIngredientId = ingId;
        originalStock = jdbcTemplate.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", BigDecimal.class, ingId);

        MvcResult createRes = mockMvc.perform(post("/api/v1/admin/stock-receipts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierId", supplierId,
                                "receiptDate", LocalDate.now(VN_ZONE).toString(),
                                "confirmImmediately", true,
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", 5, "unitPrice", 100000))
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED"))
                .andReturn();
        createdReceiptId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        BigDecimal afterConfirm = jdbcTemplate.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", BigDecimal.class, ingId);
        assertThat(afterConfirm).isEqualByComparingTo(originalStock.add(new BigDecimal("5.000")));

        // 3. Missing evidenceImageUrl -> 400
        mockMvc.perform(post("/api/v1/admin/stock-receipts/{id}/cancel", createdReceiptId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reasonCategory\":\"DAMAGED\",\"reasonDetail\":\"Hàng bị ôi thiu\",\"evidenceImageUrl\":\"\"}"))
                .andExpect(status().isBadRequest());

        // 4. Valid cancellation -> CANCELLED & stock restored
        mockMvc.perform(post("/api/v1/admin/stock-receipts/{id}/cancel", createdReceiptId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reasonCategory", "DAMAGED",
                                "reasonDetail", "Thịt có mùi lạ khi kiểm tra lại",
                                "evidenceImageUrl", evidenceUrl
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CANCELLED"))
                .andExpect(jsonPath("$.data.cancelReasonCategory").value("DAMAGED"))
                .andExpect(jsonPath("$.data.cancelEvidenceImageUrl").value(evidenceUrl));

        BigDecimal afterCancel = jdbcTemplate.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", BigDecimal.class, ingId);
        assertThat(afterCancel).isEqualByComparingTo(originalStock);

        // 5. Cannot cancel twice -> 400
        mockMvc.perform(post("/api/v1/admin/stock-receipts/{id}/cancel", createdReceiptId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "reasonCategory", "DAMAGED",
                                "reasonDetail", "Hủy lại",
                                "evidenceImageUrl", evidenceUrl
                        ))))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Controlled Stock Export Request: Tạo yêu cầu -> Xuất nhiều đợt -> Chốt thiếu/đủ -> Nhân viên xác nhận")
    void controlledMultiBatchStockExportWorkflow() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String empToken = loginInternal("employee@banquethub.vn", "Employee@123");

        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE active = TRUE AND current_stock >= 20 ORDER BY id LIMIT 1", Long.class);
        touchedIngredientId = ingId;
        originalStock = jdbcTemplate.queryForObject("SELECT current_stock FROM ingredients WHERE id = ?", BigDecimal.class, ingId);

        // 1. Employee creates request for 10 units
        MvcResult createRes = mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "recipientName", "Điều Phối Viên Tiệc",
                                "recipientRole", "Bếp nóng",
                                "purpose", "Xuất nguyên liệu nấu tiệc Test Phase 9",
                                "neededAt", OffsetDateTime.now(VN_ZONE).plusHours(3).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "requestedQuantity", 10, "note", "Chia 2 đợt"))
                        ))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.status").value("PENDING"))
                .andExpect(jsonPath("$.data.exportBatchCount").value(0))
                .andReturn();
        createdExportReqId = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();

        // 2. Admin issues Batch #1 (4 units)
        mockMvc.perform(post("/api/v1/admin/inventory/export-requests/{id}/batches", createdExportReqId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "handedOverTo", "Nguyễn Văn Bếp",
                                "note", "Đợt 1 sơ chế sáng",
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", 4))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.data.exportBatchCount").value(1))
                .andExpect(jsonPath("$.data.items[0].issuedQuantity").value(4));

        // 3. Admin issues Batch #2 (4 units, total 8/10)
        mockMvc.perform(post("/api/v1/admin/inventory/export-requests/{id}/batches", createdExportReqId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "handedOverTo", "Nguyễn Văn Bếp",
                                "note", "Đợt 2 chiều",
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", 4))
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.exportBatchCount").value(2))
                .andExpect(jsonPath("$.data.items[0].issuedQuantity").value(8));

        // 4. Completing with shortage WITHOUT shortageReason -> 400
        mockMvc.perform(post("/api/v1/admin/inventory/export-requests/{id}/complete", createdExportReqId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fulfillmentNote\":\"Xong\"}"))
                .andExpect(status().isBadRequest());

        // 5. Completing WITH shortageReason -> ISSUED_SHORT
        mockMvc.perform(post("/api/v1/admin/inventory/export-requests/{id}/complete", createdExportReqId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fulfillmentNote\":\"Tạm chốt đợt 2\",\"shortageReason\":\"Kho chỉ còn đủ 8kg đạt chuẩn\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("ISSUED_SHORT"));

        // 6. Employee confirms receipt (CONFIRMED_SHORT)
        mockMvc.perform(post("/api/v1/inventory/export-requests/{id}/confirm-receipt", createdExportReqId)
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"confirmedStatus\":\"CONFIRMED_SHORT\",\"confirmNote\":\"Đã nhận đủ 8kg theo 2 đợt, xác nhận thiếu 2kg\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.status").value("CONFIRMED_SHORT"))
                .andExpect(jsonPath("$.data.employeeConfirmedStatus").value("CONFIRMED_SHORT"));
    }

    @Test
    @DisplayName("Dashboard & Revenue Summary trả về đầy đủ AOV, Công nợ và Kỳ trước")
    void dashboardAndRevenueSummaryFieldsPopulated() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String start = LocalDate.now(VN_ZONE).withDayOfMonth(1).toString();
        String end = LocalDate.now(VN_ZONE).toString();

        mockMvc.perform(get("/api/v1/admin/dashboard/overview")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", start)
                        .param("endDate", end))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.averageOrderValue").isNumber())
                .andExpect(jsonPath("$.data.outstandingSupplierDebt").isNumber())
                .andExpect(jsonPath("$.data.unpaidPayrollDebt").isNumber());

        mockMvc.perform(get("/api/v1/admin/reports/revenue/summary")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", start)
                        .param("endDate", end))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.totalRevenue").isNumber())
                .andExpect(jsonPath("$.data.previousPeriodRevenue").isNumber());
    }

    @Test
    @DisplayName("Profit Report khớp A - B - C - D kể cả khi có hao hụt & CSV cash-flow/expenses trả 200 UTF-8 BOM")
    void profitAccuracyWithSpoilageAndCsvExports() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        String profitBody = mockMvc.perform(get("/api/v1/admin/reports/profit")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", "2026-01-01")
                        .param("endDate", "2026-12-31"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();

        var data = objectMapper.readTree(profitBody).path("data");
        BigDecimal rev = data.path("paidRevenue").decimalValue();
        BigDecimal mat = data.path("materialCost").decimalValue();
        BigDecimal pay = data.path("internalPayrollCost").decimalValue();
        BigDecimal exp = data.path("operatingExpenses").decimalValue();
        BigDecimal est = data.path("estimatedProfit").decimalValue();

        assertThat(est).isEqualByComparingTo(rev.subtract(mat).subtract(pay).subtract(exp));

        for (String exportPath : List.of("/api/v1/admin/reports/export/cash-flow", "/api/v1/admin/reports/export/expenses")) {
            byte[] csv = mockMvc.perform(get(exportPath)
                            .header("Authorization", "Bearer " + adminToken)
                            .param("startDate", "2026-01-01")
                            .param("endDate", "2026-12-31"))
                    .andExpect(status().isOk())
                    .andReturn().getResponse().getContentAsByteArray();
            assertThat(csv.length).isGreaterThan(3);
            assertThat(csv[0] & 0xFF).isEqualTo(0xEF);
            assertThat(csv[1] & 0xFF).isEqualTo(0xBB);
            assertThat(csv[2] & 0xFF).isEqualTo(0xBF);
        }

        String trendBody = mockMvc.perform(get("/api/v1/admin/reports/revenue/trend")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", "2026-01-01")
                        .param("endDate", "2026-12-31")
                        .param("groupBy", "MONTH"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        var trendData = objectMapper.readTree(trendBody).path("data");
        assertThat(trendData.size()).isEqualTo(12);
    }
}
