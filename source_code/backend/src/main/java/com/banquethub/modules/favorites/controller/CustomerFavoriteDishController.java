package com.banquethub.modules.favorites.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.favorites.dto.FavoriteDishResponse;
import com.banquethub.modules.favorites.dto.FavoriteToggleResponse;
import com.banquethub.modules.favorites.service.CustomerFavoriteDishService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/customer/favorites")
@PreAuthorize("hasAuthority('ROLE_USER')")
@Tag(name = "Customer Favorite Dishes", description = "Quản lý danh sách món ăn yêu thích của khách hàng")
public class CustomerFavoriteDishController {

    private final CustomerFavoriteDishService favoriteService;

    public CustomerFavoriteDishController(CustomerFavoriteDishService favoriteService) {
        this.favoriteService = favoriteService;
    }

    @GetMapping
    @Operation(summary = "Lấy danh sách món ăn yêu thích của khách hàng đang đăng nhập")
    public ResponseEntity<ApiResponse<List<FavoriteDishResponse>>> getMyFavoriteDishes(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(favoriteService.getMyFavoriteDishes(currentUser.getId())));
    }

    @GetMapping("/ids")
    @Operation(summary = "Lấy danh sách ID các món ăn đã yêu thích")
    public ResponseEntity<ApiResponse<List<Long>>> getMyFavoriteDishIds(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(favoriteService.getMyFavoriteDishIds(currentUser.getId())));
    }

    @PostMapping("/{dishId}")
    @Operation(summary = "Thêm món ăn vào danh sách yêu thích")
    public ResponseEntity<ApiResponse<FavoriteDishResponse>> addFavorite(
            @PathVariable Long dishId,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        FavoriteDishResponse created = favoriteService.addFavorite(dishId, currentUser.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã thêm vào danh sách món yêu thích", created));
    }

    @PostMapping("/{dishId}/toggle")
    @Operation(summary = "Bật hoặc tắt trạng thái yêu thích cho món ăn")
    public ResponseEntity<ApiResponse<FavoriteToggleResponse>> toggleFavorite(
            @PathVariable Long dishId,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        FavoriteToggleResponse result = favoriteService.toggleFavorite(dishId, currentUser.getId());
        String msg = result.isFavorited()
                ? "Đã thêm vào danh sách món yêu thích"
                : "Đã bỏ khỏi danh sách món yêu thích";
        return ResponseEntity.ok(ApiResponse.ok(msg, result));
    }

    @DeleteMapping("/{dishId}")
    @Operation(summary = "Xóa món ăn khỏi danh sách yêu thích")
    public ResponseEntity<ApiResponse<Void>> removeFavorite(
            @PathVariable Long dishId,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        favoriteService.removeFavorite(dishId, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa khỏi danh sách món yêu thích", null));
    }
}
