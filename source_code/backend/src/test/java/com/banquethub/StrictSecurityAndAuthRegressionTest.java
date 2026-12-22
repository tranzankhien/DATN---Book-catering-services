package com.banquethub;

import com.banquethub.common.security.JwtTokenProvider;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử nghiêm khắc về bảo mật, xác thực, phân quyền (RBAC) và ghi nhận danh tính tác nhân (audit attribution).
 */
@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class StrictSecurityAndAuthRegressionTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Autowired
    private JwtTokenProvider jwtTokenProvider;

    private final List<Long> createdUserIds = new ArrayList<>();
    private final List<Long> createdReceiptIds = new ArrayList<>();
    private final List<Long> createdExpenseIds = new ArrayList<>();

    @AfterEach
    void cleanup() {
        for (Long rid : createdReceiptIds) {
            jdbcTemplate.update("DELETE FROM stock_receipt_items WHERE receipt_id = ?", rid);
            jdbcTemplate.update("DELETE FROM stock_receipts WHERE id = ?", rid);
        }
        createdReceiptIds.clear();

        for (Long eid : createdExpenseIds) {
            jdbcTemplate.update("DELETE FROM operating_expenses WHERE id = ?", eid);
        }
        createdExpenseIds.clear();

        for (Long uid : createdUserIds) {
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", uid);
        }
        createdUserIds.clear();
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
    @DisplayName("CRITICAL SECURITY: verify-email KHÔNG được cấp JWT cho tài khoản đã xác thực mà không kiểm tra OTP/mật khẩu")
    void verifyEmailMustNotBypassAuthenticationForAlreadyVerifiedUsers() throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@banquethub.vn\",\"code\":\"000000\"}"))
                .andReturn();

        int statusCode = res.getResponse().getStatus();
        JsonNode body = objectMapper.readTree(res.getResponse().getContentAsString());
        String issuedToken = body.path("data").path("accessToken").asText("");

        assertThat(statusCode)
                .as("verify-email với tài khoản đã kích hoạt không được trả 200 OK và cấp accessToken")
                .isBetween(400, 499);
        assertThat(issuedToken)
                .as("Không bao giờ được cấp JWT token từ endpoint verify-email khi tài khoản đã xác thực")
                .isBlank();
    }

    @Test
    @DisplayName("SECURITY: reset-password không được trim mật khẩu xuống ngắn hơn 6 ký tự hoặc gây lệch mật khẩu khi đăng nhập")
    void resetPasswordMustNotAcceptWhitespacePaddedWeakPassword() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String email = "reset-trim-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";

        MvcResult created = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Reset Trim Tester",
                                "email", email,
                                "password", "Initial@123",
                                "phone", "0912345678",
                                "role", "ROLE_USER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long uid = objectMapper.readTree(created.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(uid);

        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isOk());

        String otp = jdbcTemplate.queryForObject("SELECT verification_code FROM users WHERE id = ?", String.class, uid);
        assertThat(otp).isNotBlank();

        // 6 khoảng trắng + 'a' -> length = 7, nếu trim() sẽ thành mật khẩu 1 ký tự "a"!
        MvcResult resetRes = mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "code", otp,
                                "newPassword", "      a"
                        ))))
                .andReturn();

        assertThat(resetRes.getResponse().getStatus())
                .as("Mật khẩu toàn khoảng trắng + 1 ký tự ('      a') phải bị từ chối bằng 400")
                .isEqualTo(400);
    }

    @Test
    @DisplayName("AUDIT BUG: AdminStockReceiptController phải ghi nhận đúng created_by và họ tên Admin tạo phiếu nhập")
    void adminAuditActorMustBeRecordedOnStockReceipt() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long adminId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = 'admin@banquethub.vn'", Long.class);
        String adminName = jdbcTemplate.queryForObject("SELECT full_name FROM users WHERE id = ?", String.class, adminId);

        Long supplierId = jdbcTemplate.queryForObject("SELECT id FROM suppliers WHERE active = true ORDER BY id LIMIT 1", Long.class);
        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE active = true ORDER BY id LIMIT 1", Long.class);

        MvcResult receiptRes = mockMvc.perform(post("/api/v1/admin/stock-receipts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierId", supplierId,
                                "receiptDate", LocalDate.now(VN_ZONE).toString(),
                                "confirmImmediately", false,
                                "items", List.of(Map.of(
                                        "ingredientId", ingId,
                                        "quantity", new BigDecimal("1.000"),
                                        "unitPrice", new BigDecimal("50000")
                                ))
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long receiptId = objectMapper.readTree(receiptRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdReceiptIds.add(receiptId);

        Long recordedReceiptCreatorId = jdbcTemplate.queryForObject(
                "SELECT created_by FROM stock_receipts WHERE id = ?", Long.class, receiptId);
        String recordedReceiptCreatorName = jdbcTemplate.queryForObject(
                "SELECT created_by_name FROM stock_receipts WHERE id = ?", String.class, receiptId);

        assertThat(recordedReceiptCreatorId)
                .as("Phiếu nhập kho phải lưu đúng created_by = ID của admin đang đăng nhập (không được null)")
                .isEqualTo(adminId);
        assertThat(recordedReceiptCreatorName)
                .as("Phiếu nhập kho phải lưu đúng họ tên của admin")
                .isEqualTo(adminName);
    }

    @Test
    @DisplayName("AUDIT BUG: ExpenseController phải ghi nhận đúng created_by = ID của Admin tạo chi phí")
    void adminAuditActorMustBeRecordedOnOperatingExpense() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long adminId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = 'admin@banquethub.vn'", Long.class);

        MvcResult expRes = mockMvc.perform(post("/api/v1/admin/expenses")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Chi phí kiểm thử Audit Actor",
                                "category", "UTILITIES",
                                "amount", new BigDecimal("120000"),
                                "incurredDate", LocalDate.now(VN_ZONE).toString(),
                                "paymentStatus", "UNPAID"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long expId = objectMapper.readTree(expRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdExpenseIds.add(expId);

        Long recordedExpCreatorId = jdbcTemplate.queryForObject(
                "SELECT created_by FROM operating_expenses WHERE id = ?", Long.class, expId);
        assertThat(recordedExpCreatorId)
                .as("Khoản chi phí vận hành phải lưu đúng created_by = ID của admin đang đăng nhập (không được null)")
                .isEqualTo(adminId);
    }

    @Test
    @DisplayName("RBAC & JWT: Chặn truy cập trái phép trên tất cả nhóm endpoint, token giả mạo và tài khoản bị khóa")
    void strictRbacMatrixAndTokenValidation() throws Exception {
        String userToken = loginCustomer();
        String empToken = loginInternal("employee@banquethub.vn", "Employee@123");
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        // 1. Anonymous truy cập protected endpoints -> 401
        mockMvc.perform(get("/api/v1/auth/me")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/orders/my")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/admin/users")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/employee/orders")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/customer/saved-menus")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/inventory/export-requests")).andExpect(status().isUnauthorized());

        // 2. Token sai chữ ký / rác -> 401
        mockMvc.perform(get("/api/v1/auth/me")
                        .header("Authorization", "Bearer invalid.jwt.token"))
                .andExpect(status().isUnauthorized());

        // 3. ROLE_USER bị chặn khỏi Admin, Employee, Export Requests -> 403
        mockMvc.perform(get("/api/v1/admin/users").header("Authorization", "Bearer " + userToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/reports/profit").header("Authorization", "Bearer " + userToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/orders").header("Authorization", "Bearer " + userToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/employee/orders").header("Authorization", "Bearer " + userToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/inventory/export-requests").header("Authorization", "Bearer " + userToken)).andExpect(status().isForbidden());

        // 4. ROLE_EMPLOYEE bị chặn khỏi Admin & Customer SavedMenus & Order creation -> 403
        mockMvc.perform(get("/api/v1/admin/users").header("Authorization", "Bearer " + empToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/reports/revenue").header("Authorization", "Bearer " + empToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/admin/vouchers").header("Authorization", "Bearer " + empToken)).andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/customer/saved-menus").header("Authorization", "Bearer " + empToken)).andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/admin/inventory/adjustments/1/approve")
                        .header("Authorization", "Bearer " + empToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"reviewNote\":\"test\"}"))
                .andExpect(status().isForbidden());

        // 5. ROLE_ADMIN bị chặn khỏi Customer SavedMenus & Customer Order creation -> 403
        mockMvc.perform(get("/api/v1/customer/saved-menus").header("Authorization", "Bearer " + adminToken)).andExpect(status().isForbidden());

        // 6. Portal separation: Admin/Employee không login được ở /customer/login; Customer không login được ở /internal/login -> 403
        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"admin@banquethub.vn\",\"password\":\"Admin@123\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("PORTAL_ACCESS_DENIED"));

        mockMvc.perform(post("/api/v1/auth/internal/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"user@banquethub.vn\",\"password\":\"User@123\"}"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.error").value("PORTAL_ACCESS_DENIED"));

        // 7. Tài khoản bị khóa ngay lập tức vô hiệu hóa JWT đang có
        String lockEmail = "locked-jwt-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        MvcResult createRes = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Lock JWT User",
                                "email", lockEmail,
                                "password", "Secret@123",
                                "phone", "0912345679",
                                "role", "ROLE_USER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long lockedUid = objectMapper.readTree(createRes.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(lockedUid);

        String targetToken = loginCustomerToken(lockEmail, "Secret@123");
        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + targetToken)).andExpect(status().isOk());

        mockMvc.perform(patch("/api/v1/admin/users/" + lockedUid + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false,\"reason\":\"Vi phạm\"}"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/v1/auth/me").header("Authorization", "Bearer " + targetToken))
                .andExpect(status().isUnauthorized());

        // 8. Admin không được tự hạ quyền hoặc tự khóa chính mình
        Long adminId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = 'admin@banquethub.vn'", Long.class);
        mockMvc.perform(patch("/api/v1/admin/users/" + adminId + "/status")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"active\":false,\"reason\":\"self lock\"}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/admin/users/" + adminId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Admin\",\"role\":\"ROLE_USER\",\"active\":true}"))
                .andExpect(status().isBadRequest());

        assertThat(jwtTokenProvider.validateToken(adminToken)).isTrue();
    }

    @Test
    @DisplayName("BRUTE-FORCE: Nhập sai mật khẩu 5 lần liên tiếp lưu bền vững bộ đếm, tạm khóa đăng nhập và mở khóa khi đặt lại mật khẩu")
    void failedLoginLimitPersistsAcrossTransactionsAndClearsOnPasswordReset() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String email = "bruteforce-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";

        MvcResult created = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Brute Force Tester",
                                "email", email,
                                "password", "Correct@123",
                                "phone", "0912345680",
                                "role", "ROLE_USER"
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long uid = objectMapper.readTree(created.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(uid);

        String wrongPayload = objectMapper.writeValueAsString(Map.of("email", email, "password", "Wrong@999"));
        for (int i = 1; i <= 4; i++) {
            mockMvc.perform(post("/api/v1/auth/customer/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(wrongPayload))
                    .andExpect(status().isUnauthorized());
        }
        Integer attemptsAfter4 = jdbcTemplate.queryForObject("SELECT failed_login_attempts FROM users WHERE id = ?", Integer.class, uid);
        assertThat(attemptsAfter4).isEqualTo(4);

        // Lần sai thứ 5 -> tạm khóa và thông báo đã gửi email cảnh báo
        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(wrongPayload))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("5 lần liên tiếp")));

        // Đang bị tạm khóa -> nhập đúng mật khẩu cũng bị chặn
        String rightPayload = objectMapper.writeValueAsString(Map.of("email", email, "password", "Correct@123"));
        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(rightPayload))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.message").value(org.hamcrest.Matchers.containsString("tạm khóa đăng nhập")));

        // Đặt lại mật khẩu qua OTP xóa ngay trạng thái tạm khóa
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isOk());
        String otp = jdbcTemplate.queryForObject("SELECT verification_code FROM users WHERE id = ?", String.class, uid);
        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "email", email,
                                "code", otp,
                                "newPassword", "Recovered@123",
                                "confirmPassword", "Recovered@123"
                        ))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", "Recovered@123"))))
                .andExpect(status().isOk());
    }

    private String loginCustomerToken(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }
}
