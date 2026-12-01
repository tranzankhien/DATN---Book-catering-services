package com.banquethub.modules.savedmenus.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.savedmenus.dto.SavedMenuResponse;
import com.banquethub.modules.savedmenus.dto.UpsertSavedMenuRequest;
import com.banquethub.modules.savedmenus.service.CustomerSavedMenuService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/customer/saved-menus")
@PreAuthorize("hasAuthority('ROLE_USER')")
@Tag(name = "Customer Saved Menus", description = "Quản lý thực đơn cá nhân do khách hàng tự phối và lưu lại")
public class CustomerSavedMenuController {

    private final CustomerSavedMenuService savedMenuService;

    public CustomerSavedMenuController(CustomerSavedMenuService savedMenuService) {
        this.savedMenuService = savedMenuService;
    }

    @GetMapping
    @Operation(summary = "Lấy danh sách thực đơn cá nhân của khách hàng đang đăng nhập")
    public ResponseEntity<ApiResponse<List<SavedMenuResponse>>> getMySavedMenus(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(savedMenuService.getMySavedMenus(currentUser.getId())));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Xem chi tiết thực đơn cá nhân (tính giá và trạng thái món theo thời gian thực)")
    public ResponseEntity<ApiResponse<SavedMenuResponse>> getMySavedMenuById(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        return ResponseEntity.ok(ApiResponse.ok(savedMenuService.getMySavedMenuById(id, currentUser.getId())));
    }

    @PostMapping
    @Operation(summary = "Lưu thực đơn tự phối hoặc thực đơn gợi ý AI mới")
    public ResponseEntity<ApiResponse<SavedMenuResponse>> createSavedMenu(
            @Valid @RequestBody UpsertSavedMenuRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        SavedMenuResponse created = savedMenuService.createSavedMenu(request, currentUser.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã lưu thực đơn cá nhân thành công", created));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Cập nhật tên, ghi chú hoặc danh sách món của thực đơn cá nhân")
    public ResponseEntity<ApiResponse<SavedMenuResponse>> updateSavedMenu(
            @PathVariable Long id,
            @Valid @RequestBody UpsertSavedMenuRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        SavedMenuResponse updated = savedMenuService.updateSavedMenu(id, request, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật thực đơn cá nhân thành công", updated));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Xóa thực đơn cá nhân")
    public ResponseEntity<ApiResponse<Void>> deleteSavedMenu(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        savedMenuService.deleteSavedMenu(id, currentUser.getId());
        return ResponseEntity.ok(ApiResponse.ok("Đã xóa thực đơn cá nhân", null));
    }
}
