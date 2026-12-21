package com.banquethub;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.assertj.core.api.SoftAssertions;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

import java.util.Map;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Kiểm thử nghiêm khắc biên dữ liệu đầu vào, tham số phân trang/sắp xếp, ngày tháng và xử lý lỗi HTTP (tránh lỗi 500).
 */
@SpringBootTest(properties = {
        "SEPAY_MERCHANT_ID=TESTMERCHANT",
        "SEPAY_SECRET_KEY=checkout-test-secret",
        "SEPAY_IPN_SECRET=ipn-test-secret",
        "app.email.worker-enabled=false",
        "app.blob.enabled=false"
})
@AutoConfigureMockMvc
class StrictInputBoundaryAndErrorHandlingTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    private String loginInternal(String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/v1/auth/internal/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    @Test
    @DisplayName("ERROR HANDLING BUG: Tham số sortBy không hợp lệ trên Users/Orders/Menus/Expenses không được gây lỗi 500")
    void invalidSortByMustReturn400Not500() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        String[] endpoints = {
                "/api/v1/admin/users?sortBy=nonExistentField123",
                "/api/v1/admin/orders?sortBy=nonExistentField123",
                "/api/v1/admin/menus?sortBy=nonExistentField123",
                "/api/v1/admin/expenses?sortBy=nonExistentField123"
        };

        SoftAssertions softly = new SoftAssertions();
        for (String url : endpoints) {
            MvcResult res = mockMvc.perform(get(url)
                            .header("Authorization", "Bearer " + adminToken))
                    .andReturn();
            softly.assertThat(res.getResponse().getStatus())
                    .as("Endpoint %s với sortBy không hợp lệ phải trả về 400 Bad Request, không được trả 500!", url)
                    .isEqualTo(400);
        }
        softly.assertAll();
    }

    @Test
    @DisplayName("ERROR HANDLING BUG: Tham số limit/months âm trên báo cáo phải trả 400 Bad Request")
    void negativeLimitAndMonthsOnReportsMustReturn400Not500() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        SoftAssertions softly = new SoftAssertions();
        MvcResult topDishesRes = mockMvc.perform(get("/api/v1/admin/reports/revenue/top-dishes")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("limit", "-1"))
                .andReturn();
        softly.assertThat(topDishesRes.getResponse().getStatus())
                .as("top-dishes với limit=-1 phải trả về 400 Bad Request")
                .isEqualTo(400);

        MvcResult payrollTrendRes = mockMvc.perform(get("/api/v1/admin/reports/payroll/trend")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("months", "-1"))
                .andReturn();
        softly.assertThat(payrollTrendRes.getResponse().getStatus())
                .as("payroll/trend với months=-1 phải trả về 400 Bad Request")
                .isEqualTo(400);

        MvcResult profitTrendRes = mockMvc.perform(get("/api/v1/admin/reports/profit/trend")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("months", "-1"))
                .andReturn();
        softly.assertThat(profitTrendRes.getResponse().getStatus())
                .as("profit/trend với months=-1 phải trả về 400 Bad Request")
                .isEqualTo(400);
        softly.assertAll();
    }

    @Test
    @DisplayName("VALIDATION BUG: Toàn bộ endpoint báo cáo phải chặn startDate > endDate bằng 400 Bad Request")
    void allReportEndpointsMustRejectReversedDateRange() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        String[] reportEndpoints = {
                "/api/v1/admin/reports/revenue",
                "/api/v1/admin/reports/revenue/trend",
                "/api/v1/admin/reports/revenue/top-dishes",
                "/api/v1/admin/reports/revenue/orders",
                "/api/v1/admin/reports/inventory",
                "/api/v1/admin/reports/inventory/purchases",
                "/api/v1/admin/reports/payroll",
                "/api/v1/admin/reports/payroll/trend",
                "/api/v1/admin/reports/profit",
                "/api/v1/admin/reports/profit/trend",
                "/api/v1/admin/reports/cashflow"
        };

        SoftAssertions softly = new SoftAssertions();
        for (String url : reportEndpoints) {
            MvcResult res = mockMvc.perform(get(url)
                            .header("Authorization", "Bearer " + adminToken)
                            .param("startDate", "2026-12-31")
                            .param("endDate", "2026-01-01"))
                    .andReturn();
            softly.assertThat(res.getResponse().getStatus())
                    .as("Report endpoint %s với startDate > endDate phải trả về 400 Bad Request", url)
                    .isEqualTo(400);
        }
        softly.assertAll();
    }

    @Test
    @DisplayName("INPUT BOUNDARY: Tìm kiếm SQLi-like, upload file sai định dạng/rỗng, tạo nguyên liệu/món ăn/voucher giá trị biên")
    void boundaryInputsAndFileUploadStrictlyValidated() throws Exception {
        String adminToken = loginInternal("admin@banquethub.vn", "Admin@123");

        String injectionLike = "'; DROP TABLE users; -- %_\\";
        mockMvc.perform(get("/api/v1/catalog/dishes")
                        .param("keyword", injectionLike))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("search", injectionLike))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/v1/admin/orders")
                        .header("Authorization", "Bearer " + adminToken)
                        .param("keyword", injectionLike))
                .andExpect(status().isOk());

        MockMultipartFile emptyFile = new MockMultipartFile("file", "empty.png", "image/png", new byte[0]);
        mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(emptyFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        MockMultipartFile badMimeFile = new MockMultipartFile("file", "script.html", "text/html", "<script>alert(1)</script>".getBytes());
        mockMvc.perform(multipart("/api/v1/uploads/images")
                        .file(badMimeFile)
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/admin/catalog/dishes")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"BAD_PRICE\",\"name\":\"Bad\",\"price\":500,\"categoryId\":1,\"recipeItems\":[]}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/admin/catalog/ingredients")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"name\":\"Test Neg\",\"unit\":\"kg\",\"minStockThreshold\":-1}"))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/admin/vouchers")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"code\":\"OVER100\",\"name\":\"Over\",\"discountType\":\"PERCENTAGE\",\"discountValue\":150}"))
                .andExpect(status().isBadRequest());
    }
}
