package com.banquethub;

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
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"app.email.worker-enabled=false"})
@AutoConfigureMockMvc
class FavoriteDishesIntegrationTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    private final List<Long> createdDishIds = new ArrayList<>();
    private final List<Long> createdCategoryIds = new ArrayList<>();
    private final List<Long> createdIngredientIds = new ArrayList<>();
    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanup() {
        for (Long dishId : createdDishIds) {
            jdbcTemplate.update("DELETE FROM customer_favorite_dishes WHERE dish_id = ?", dishId);
            jdbcTemplate.update("DELETE FROM recipe_items WHERE dish_id = ?", dishId);
            jdbcTemplate.update("DELETE FROM dish_price_histories WHERE dish_id = ?", dishId);
            jdbcTemplate.update("DELETE FROM dishes WHERE id = ?", dishId);
        }
        createdDishIds.clear();

        for (Long catId : createdCategoryIds) {
            jdbcTemplate.update("DELETE FROM dish_categories WHERE id = ?", catId);
        }
        createdCategoryIds.clear();

        for (Long ingId : createdIngredientIds) {
            jdbcTemplate.update("DELETE FROM ingredients WHERE id = ?", ingId);
        }
        createdIngredientIds.clear();

        for (Long uid : createdUserIds) {
            jdbcTemplate.update("DELETE FROM customer_favorite_dishes WHERE user_id = ?", uid);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", uid);
        }
        createdUserIds.clear();
    }

    private String login(String endpoint, String email, String password) throws Exception {
        MvcResult res = mockMvc.perform(post(endpoint)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of("email", email, "password", password))))
                .andExpect(status().isOk())
                .andReturn();
        return objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("accessToken").asText();
    }

    private String createTempUserAndLogin(String adminToken, String role) throws Exception {
        String email = "fav_" + role.toLowerCase() + "_" + UUID.randomUUID().toString().substring(0, 8) + "@banquethub.vn";
        MvcResult res = mockMvc.perform(post("/api/v1/admin/users")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(Map.of(
                                "fullName", "Fav Test " + role,
                                "email", email,
                                "phone", "0988111222",
                                "password", "FavTest@123",
                                "role", role
                        ))))
                .andExpect(status().isCreated())
                .andReturn();
        Long uid = objectMapper.readTree(res.getResponse().getContentAsString()).path("data").path("id").asLong();
        createdUserIds.add(uid);
        String loginUrl = "ROLE_USER".equals(role) ? "/api/v1/auth/customer/login" : "/api/v1/auth/internal/login";
        return login(loginUrl, email, "FavTest@123");
    }

    private record DishFixture(long dishId, long categoryId) {}

    private DishFixture createTestDish(String status, boolean categoryActive, BigDecimal price) {
        String suffix = UUID.randomUUID().toString().substring(0, 8).toUpperCase();
        Long catId = jdbcTemplate.queryForObject(
                "INSERT INTO dish_categories(code, name, display_order, active) VALUES (?, ?, 99, ?) RETURNING id",
                Long.class, "FAVCAT_" + suffix, "Danh mục Fav " + suffix, categoryActive
        );
        createdCategoryIds.add(catId);

        Long ingId = jdbcTemplate.queryForObject(
                "INSERT INTO ingredients(code, name, unit, current_stock, avg_unit_cost) VALUES (?, ?, 'kg', 50.000, 50000) RETURNING id",
                Long.class, "FAVING_" + suffix, "Nguyên liệu Fav " + suffix
        );
        createdIngredientIds.add(ingId);

        Long dishId = jdbcTemplate.queryForObject(
                "INSERT INTO dishes(category_id, code, name, description, price, status) VALUES (?, ?, ?, ?, ?, ?) RETURNING id",
                Long.class, catId, "FAVDISH_" + suffix, "Món Yêu Thích " + suffix, "Mô tả món thử nghiệm", price, status
        );
        createdDishIds.add(dishId);

        jdbcTemplate.update("INSERT INTO recipe_items(dish_id, ingredient_id, quantity) VALUES (?, ?, 0.500)", dishId, ingId);
        return new DishFixture(dishId, catId);
    }

    @Test
    @DisplayName("RBAC: Unauthenticated nhận 401; ROLE_ADMIN và ROLE_EMPLOYEE nhận 403 trên /api/v1/customer/favorites")
    void accessControlGuardsCustomerFavorites() throws Exception {
        String adminToken = login("/api/v1/auth/internal/login", "admin@banquethub.vn", "Admin@123");
        String employeeToken = createTempUserAndLogin(adminToken, "ROLE_EMPLOYEE");
        DishFixture dish = createTestDish("ACTIVE", true, new BigDecimal("200000"));

        // Chưa đăng nhập -> 401
        mockMvc.perform(get("/api/v1/customer/favorites"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/customer/favorites/" + dish.dishId()))
                .andExpect(status().isUnauthorized());

        // ROLE_ADMIN -> 403
        mockMvc.perform(get("/api/v1/customer/favorites")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/customer/favorites/" + dish.dishId() + "/toggle")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isForbidden());

        // ROLE_EMPLOYEE -> 403
        mockMvc.perform(get("/api/v1/customer/favorites/ids")
                        .header("Authorization", "Bearer " + employeeToken))
                .andExpect(status().isForbidden());
    }

    @Test
    @DisplayName("CRUD & Idempotency: ROLE_USER thêm, thêm trùng không lỗi, lấy danh sách + giá bàn 10, toggle và xóa")
    void customerCanAddListToggleAndRemoveFavoritesIdempotently() throws Exception {
        String adminToken = login("/api/v1/auth/internal/login", "admin@banquethub.vn", "Admin@123");
        String customerToken = createTempUserAndLogin(adminToken, "ROLE_USER");
        DishFixture dish = createTestDish("ACTIVE", true, new BigDecimal("250000"));

        // 1. Thêm lần 1 -> 201
        mockMvc.perform(post("/api/v1/customer/favorites/" + dish.dishId())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.data.dishId").value(dish.dishId()))
                .andExpect(jsonPath("$.data.available").value(true))
                .andExpect(jsonPath("$.data.price").value(250000));

        // 2. Thêm trùng lần 2 -> vẫn 201 idempotent, DB chỉ có đúng 1 dòng
        mockMvc.perform(post("/api/v1/customer/favorites/" + dish.dishId())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isCreated());

        Integer rowCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM customer_favorite_dishes WHERE dish_id = ?",
                Integer.class, dish.dishId()
        );
        assertThat(rowCount).isEqualTo(1);

        // 3. Lấy danh sách IDs và chi tiết đầy đủ
        mockMvc.perform(get("/api/v1/customer/favorites/ids")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0]").value(dish.dishId()));

        MvcResult listRes = mockMvc.perform(get("/api/v1/customer/favorites")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].available").value(true))
                .andReturn();
        JsonNode firstItem = objectMapper.readTree(listRes.getResponse().getContentAsString()).path("data").get(0);
        assertThat(firstItem.path("effectivePriceTable10").decimalValue()).isGreaterThan(new BigDecimal("250000"));

        // 4. Toggle -> bỏ yêu thích (favorited = false, totalFavorites = 0)
        mockMvc.perform(post("/api/v1/customer/favorites/" + dish.dishId() + "/toggle")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.favorited").value(false))
                .andExpect(jsonPath("$.data.totalFavorites").value(0));

        // 5. Toggle lần nữa -> thêm lại (favorited = true, totalFavorites = 1)
        mockMvc.perform(post("/api/v1/customer/favorites/" + dish.dishId() + "/toggle")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.favorited").value(true))
                .andExpect(jsonPath("$.data.totalFavorites").value(1));

        // 6. Xóa bằng DELETE -> 200; gọi DELETE lần nữa khi không còn trong danh sách -> 404
        mockMvc.perform(delete("/api/v1/customer/favorites/" + dish.dishId())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk());

        mockMvc.perform(delete("/api/v1/customer/favorites/" + dish.dishId())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isNotFound());

        // 7. Dish không tồn tại -> 404; ID âm -> 400
        mockMvc.perform(post("/api/v1/customer/favorites/999999999")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isNotFound());

        mockMvc.perform(post("/api/v1/customer/favorites/-5")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isBadRequest());
    }

    @Test
    @DisplayName("Trạng thái món HIDDEN / ẩn danh mục: Chặn thêm mới (400), nhưng món đã lưu vẫn hiện cảnh báo và cho phép xóa")
    void hiddenDishOrInactiveCategoryBlocksNewFavoriteButAllowsViewingWarningAndRemoval() throws Exception {
        String adminToken = login("/api/v1/auth/internal/login", "admin@banquethub.vn", "Admin@123");
        String customerToken = createTempUserAndLogin(adminToken, "ROLE_USER");

        DishFixture hiddenDish = createTestDish("HIDDEN", true, new BigDecimal("180000"));
        DishFixture inactiveCatDish = createTestDish("ACTIVE", false, new BigDecimal("180000"));
        DishFixture activeThenHidden = createTestDish("ACTIVE", true, new BigDecimal("220000"));

        // Chặn thêm mới món HIDDEN hoặc món thuộc danh mục ngừng hoạt động -> 400
        mockMvc.perform(post("/api/v1/customer/favorites/" + hiddenDish.dishId())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isBadRequest());

        mockMvc.perform(post("/api/v1/customer/favorites/" + inactiveCatDish.dishId() + "/toggle")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isBadRequest());

        // Lưu món khi đang ACTIVE -> thành công
        mockMvc.perform(post("/api/v1/customer/favorites/" + activeThenHidden.dishId())
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isCreated());

        // Admin ẩn món sau khi khách đã lưu
        jdbcTemplate.update("UPDATE dishes SET status = 'HIDDEN' WHERE id = ?", activeThenHidden.dishId());

        // Khách xem danh sách vẫn thấy món với available = false và warningMessage rõ ràng
        mockMvc.perform(get("/api/v1/customer/favorites")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data[0].dishId").value(activeThenHidden.dishId()))
                .andExpect(jsonPath("$.data[0].available").value(false))
                .andExpect(jsonPath("$.data[0].dishStatus").value("HIDDEN"))
                .andExpect(jsonPath("$.data[0].warningMessage").isNotEmpty());

        // Khách vẫn bỏ yêu thích được món đã bị ẩn
        mockMvc.perform(post("/api/v1/customer/favorites/" + activeThenHidden.dishId() + "/toggle")
                        .header("Authorization", "Bearer " + customerToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.favorited").value(false));
    }
}
