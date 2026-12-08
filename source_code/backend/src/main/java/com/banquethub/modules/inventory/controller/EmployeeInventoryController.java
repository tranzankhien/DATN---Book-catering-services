package com.banquethub.modules.inventory.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.catalog.dto.IngredientResponse;
import com.banquethub.modules.inventory.dto.StockAdjustmentRequest;
import com.banquethub.modules.inventory.dto.StockAdjustmentResponse;
import com.banquethub.modules.inventory.service.InventoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/employee/inventory")
@PreAuthorize("hasAnyAuthority('ROLE_EMPLOYEE', 'ROLE_ADMIN')")
@Tag(name = "Employee Inventory Spoilage", description = "Nhân viên lập và theo dõi phiếu báo hỏng nguyên liệu kèm ảnh minh chứng")
public class EmployeeInventoryController {

    private final InventoryService inventoryService;

    public EmployeeInventoryController(InventoryService inventoryService) {
        this.inventoryService = inventoryService;
    }

    @GetMapping("/ingredients")
    @Operation(summary = "Danh sách nguyên liệu đang hoạt động để chọn khi báo hỏng")
    public ResponseEntity<ApiResponse<List<IngredientResponse>>> getActiveIngredients() {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.searchIngredients(null, true, false)));
    }

    @GetMapping("/spoilage-reports")
    @Operation(summary = "Danh sách phiếu báo hỏng nguyên liệu và trạng thái duyệt")
    public ResponseEntity<ApiResponse<List<StockAdjustmentResponse>>> listSpoilageReports() {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.getSpoilageReports()));
    }

    @PostMapping("/spoilage-reports")
    @Operation(summary = "Gửi phiếu báo hỏng nguyên liệu kèm ảnh minh chứng (trạng thái PENDING chờ Admin duyệt)")
    public ResponseEntity<ApiResponse<StockAdjustmentResponse>> createSpoilageReport(
            @Valid @RequestBody StockAdjustmentRequest request,
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        StockAdjustmentResponse created = inventoryService.createEmployeeSpoilageReport(request, currentUser);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã gửi phiếu báo hỏng nguyên liệu thành công (chờ Admin duyệt)", created));
    }
}
