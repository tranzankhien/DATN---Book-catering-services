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
import java.time.ZoneId;
import java.util.List;
import java.util.Map;

import static org.hamcrest.Matchers.isOneOf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Bộ kiểm thử toàn dự án chuyên bắt lỗi dữ liệu sai, sai kiểu, vượt biên, sai chữ ký và phân quyền trên tất cả phân hệ.
 */
@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false"
})
@AutoConfigureMockMvc
class ProjectWideInvalidDataValidationTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @AfterEach
    void cleanup() {
        jdbcTemplate.update("DELETE FROM menu_items WHERE menu_id IN (SELECT id FROM menus WHERE code = 'MENU-BAD-01')");
        jdbcTemplate.update("DELETE FROM menus WHERE code = 'MENU-BAD-01'");
        jdbcTemplate.update("DELETE FROM users WHERE email = 'unverified-badotp-test@example.com'");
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
    @DisplayName("Global HTTP & Reporting: JSON hỏng, sai Content-Type, sai Method, sai định dạng ngày và path ID")
    void globalMalformedJsonTypeMismatchAndReportInvalidDates() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        // 1. JSON hỏng -> 400 INVALID_JSON
        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"user@banquethub.vn\",\"password\":"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_JSON"));

        // 2. Sai Content-Type text/plain -> 415
        mockMvc.perform(post("/api/v1/auth/customer/login")
                        .contentType(MediaType.TEXT_PLAIN)
                        .content("hello"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.error").value("UNSUPPORTED_MEDIA_TYPE"));

        // 3. Sai HTTP method DELETE trên endpoint đã đăng nhập -> 405 METHOD_NOT_ALLOWED
        mockMvc.perform(delete("/api/v1/orders/booking-settings")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(jsonPath("$.error").value("METHOD_NOT_ALLOWED"));

        // 4. Path ID không phải số -> 400 INVALID_PARAMETER_FORMAT
        mockMvc.perform(get("/api/v1/catalog/dishes/not-a-number"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_PARAMETER_FORMAT"));

        // 5. Báo cáo thiếu tham số / ngày ngược (startDate > endDate) / sai định dạng -> 400
        mockMvc.perform(get("/api/v1/admin/reports/profit")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", "2026-12-31")
                        .param("endDate", "2026-01-01"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(get("/api/v1/admin/reports/revenue")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("startDate", "2026-02-31")
                        .param("endDate", "2026-03-01"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Auth & Users: Email sai định dạng, mật khẩu ngắn, OTP rác và đổi vai trò không hợp lệ")
    void authAndUserInvalidDataRejected() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        // Đăng ký email sai định dạng & mật khẩu < 6 ký tự
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"A\",\"email\":\"khong-hop-le\",\"password\":\"123\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));

        // Đăng ký tài khoản hợp lệ chưa xác thực, sau đó gửi OTP sai -> 400 hoặc 401
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Unverified Tester\",\"email\":\"unverified-badotp-test@example.com\",\"password\":\"Secret123\"}"))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"unverified-badotp-test@example.com\",\"code\":\"000000\"}"))
                .andExpect(status().is(isOneOf(400, 401)));

        // Forgot password với định dạng email sai -> 400 VALIDATION_ERROR; reset-password với email không tồn tại -> 400/404
        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"khong-hop-le\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("VALIDATION_ERROR"));

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"khongtontai_xyz@example.com\",\"code\":\"000000\",\"newPassword\":\"NewPass123\"}"))
                .andExpect(status().is(isOneOf(400, 401, 404)));

        // Admin tạo user mới thiếu password / email lỗi -> 400
        mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"\",\"email\":\"bad-email\",\"password\":\"123\",\"role\":\"ROLE_EMPLOYEE\"}"))
                .andExpect(status().isBadRequest());

        // Admin cập nhật role không hợp lệ (INVALID_ROLE) -> 400 INVALID_JSON
        Long userId = jdbcTemplate.queryForObject("SELECT id FROM users WHERE email = 'user@banquethub.vn'", Long.class);
        mockMvc.perform(put("/api/v1/admin/users/{id}", userId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"fullName\":\"Nguyen Van User\",\"role\":\"SUPER_HACKER\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("INVALID_JSON"));
    }

    @Test
    @DisplayName("Catalog & Menus & Vouchers: Món giá âm, công thức rỗng, voucher > 100% hoặc số tiền âm")
    void catalogMenuAndVoucherInvalidDataRejected() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String userToken = loginCustomer();
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);

        // Tạo món thiếu tên hoặc đơn giá âm -> 400
        mockMvc.perform(post("/api/v1/admin/catalog/dishes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", "DISH-BAD-01",
                                "name", "",
                                "price", -50000
                        ))))
                .andExpect(status().isBadRequest());

        // Cập nhật công thức món bằng danh sách rỗng hoặc nguyên liệu 999999 -> 400/404
        mockMvc.perform(put("/api/v1/admin/catalog/dishes/{id}/recipe", dishId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipeItems\":[]}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(put("/api/v1/admin/catalog/dishes/{id}/recipe", dishId)
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipeItems\":[{\"ingredientId\":999999,\"quantity\":2.5}]}"))
                .andExpect(status().is(isOneOf(400, 404)));

        // Tạo thực đơn mẫu có quantityPerTable = 0 hoặc tên rỗng -> 400
        mockMvc.perform(post("/api/v1/admin/menus")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", "MENU-BAD-01",
                                "name", "",
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 0))
                        ))))
                .andExpect(status().isBadRequest());

        // Tạo voucher PERCENTAGE = 150 hoặc giá trị âm -> 400
        mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "code", "BADPCT",
                                "name", "Voucher lỗi %",
                                "discountType", "PERCENTAGE",
                                "discountValue", 150,
                                "validFrom", OffsetDateTime.now(VN_ZONE),
                                "validTo", OffsetDateTime.now(VN_ZONE).plusDays(5)
                        ))))
                .andExpect(status().isBadRequest());

        // Áp dụng voucher không tồn tại trả valid=false; orderAmount <= 0 -> 400
        mockMvc.perform(post("/api/v1/vouchers/apply")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"NO_SUCH_VOUCHER_XYZ\",\"orderAmount\":1000000}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.valid").value(false));

        mockMvc.perform(post("/api/v1/vouchers/apply")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"WELCOME\",\"orderAmount\":-100}"))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Orders, SavedMenus & BookingSettings: Sai tỷ lệ khách/bàn, ngày quá khứ, sai giờ mở cửa")
    void ordersSavedMenusAndBookingSettingsInvalidDataRejected() throws Exception {
        String userToken = loginCustomer();
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE status = 'ACTIVE' ORDER BY id LIMIT 1", Long.class);

        // Preview đơn bàn = 0 hoặc ngày tổ chức trong quá khứ -> 400
        mockMvc.perform(post("/api/v1/orders/preview")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "tableCount", 0,
                                "eventDateTime", OffsetDateTime.now(VN_ZONE).plusDays(5),
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isBadRequest());

        // Đặt tiệc thiếu địa chỉ & khách vượt 15/bàn -> 400
        mockMvc.perform(post("/api/v1/orders")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "contactName", "Khách",
                                "contactPhone", "0901234567",
                                "contactEmail", "user@banquethub.vn",
                                "deliveryAddress", "",
                                "eventDateTime", OffsetDateTime.now(VN_ZONE).plusDays(3),
                                "tableCount", 2,
                                "guestCount", 40,
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isBadRequest());

        // Thực đơn cá nhân tỷ lệ sai (2 bàn chỉ 2 khách < 4*2) -> 400
        mockMvc.perform(post("/api/v1/customer/saved-menus")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "name", "Menu sai tỷ lệ",
                                "defaultTableCount", 2,
                                "defaultGuestCount", 2,
                                "items", List.of(Map.of("dishId", dishId, "quantityPerTable", 1))
                        ))))
                .andExpect(status().isBadRequest());

        // Booking settings: serviceStartTime >= serviceEndTime hoặc maxOrdersPerSlot > maxOrdersPerDay -> 400
        mockMvc.perform(put("/api/v1/admin/booking-settings")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "dailyLimitEnabled", true,
                                "maxOrdersPerDay", 5,
                                "slotLimitEnabled", true,
                                "maxOrdersPerSlot", 10,
                                "minLeadTimeHours", 24,
                                "serviceHoursEnabled", true,
                                "serviceStartTime", "18:00",
                                "serviceEndTime", "08:00",
                                "countedStatuses", List.of("PENDING_PAYMENT", "PAID", "PREPARING"),
                                "serviceSlots", List.of(Map.of("code", "S1", "label", "Ca 1", "startTime", "07:30", "endTime", "21:30", "enabled", true))
                        ))))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Inventory Receipts, Exports, Payments, HR & AI: Dữ liệu âm, sai chữ ký IPN, AI ngân sách âm")
    void inventoryReceiptsPaymentsHrAndAiInvalidDataRejected() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");
        String userToken = loginCustomer();
        Long supplierId = jdbcTemplate.queryForObject("SELECT id FROM suppliers WHERE active = TRUE ORDER BY id LIMIT 1", Long.class);
        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE active = TRUE ORDER BY id LIMIT 1", Long.class);

        // Phiếu nhập kho items rỗng hoặc số lượng âm -> 400
        mockMvc.perform(post("/api/v1/admin/stock-receipts")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "supplierId", supplierId,
                                "receiptDate", LocalDate.now(VN_ZONE).toString(),
                                "items", List.of(Map.of("ingredientId", ingId, "quantity", -5, "unitPrice", -1000))
                        ))))
                .andExpect(status().isBadRequest());

        // Tạo phiếu xuất kho rỗng hoặc người nhận trống -> 400
        mockMvc.perform(post("/api/v1/inventory/export-requests")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"recipientName\":\"\",\"purpose\":\"\",\"neededAt\":\"invalid-date\",\"items\":[]}"))
                .andExpect(status().isBadRequest());

        // SePay IPN giả mạo chữ ký -> 401/403/400 (không bao giờ 200)
        mockMvc.perform(post("/api/v1/payments/sepay/ipn")
                        .contentType(MediaType.APPLICATION_JSON)
                        .header("X-Secret-Key", "WRONG-SIGNATURE-XYZ")
                        .content("{\"notification_type\":\"ORDER_PAID\",\"order\":{\"order_invoice_number\":\"NON-EXISTENT\"}}"))
                .andExpect(status().is4xxClientError());

        // Tra cứu payment reference không tồn tại -> 404
        mockMvc.perform(get("/api/v1/payments/reference/REF-NOT-EXIST-9999"))
                .andExpect(status().isNotFound());

        // Tạo kỳ lương tháng = 13 -> 400
        mockMvc.perform(post("/api/v1/admin/payroll-periods")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"month\":13,\"year\":2026,\"name\":\"Tháng sai\"}"))
                .andExpect(status().isBadRequest());

        // AI gợi ý thực đơn: requestText trống, tableCount = 0, ngân sách âm -> 400
        mockMvc.perform(post("/api/v1/ai/menu/recommendations")
                        .header("Authorization", "Bearer " + userToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "requestText", "",
                                "tableCount", 0,
                                "guestsPerTable", 10,
                                "budgetAmount", -500000
                        ))))
                .andExpect(status().isBadRequest());
    }
}
