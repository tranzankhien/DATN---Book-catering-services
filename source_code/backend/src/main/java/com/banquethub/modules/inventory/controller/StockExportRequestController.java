package com.banquethub.modules.inventory.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.catalog.dto.IngredientResponse;
import com.banquethub.modules.inventory.dto.CompleteStockExportDto;
import com.banquethub.modules.inventory.dto.CreateStockExportRequestDto;
import com.banquethub.modules.inventory.dto.EligibleOrderForExportDto;
import com.banquethub.modules.inventory.dto.EmployeeConfirmStockExportDto;
import com.banquethub.modules.inventory.dto.IssueStockExportBatchDto;
import com.banquethub.modules.inventory.dto.StockExportRequestResponse;
import com.banquethub.modules.inventory.entity.StockExportRequestStatus;
import com.banquethub.modules.inventory.service.InventoryService;
import com.banquethub.modules.inventory.service.StockExportRequestService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@Tag(name = "Stock Export Requests", description = "Quản lý yêu cầu xuất kho có kiểm soát (Admin & Nhân viên)")
public class StockExportRequestController {

    private final StockExportRequestService exportRequestService;
    private final InventoryService inventoryService;

    public StockExportRequestController(
            StockExportRequestService exportRequestService,
            InventoryService inventoryService
    ) {
        this.exportRequestService = exportRequestService;
        this.inventoryService = inventoryService;
    }

    @GetMapping("/api/v1/inventory/export-requests/ingredients")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")
    @Operation(summary = "Danh sách nguyên liệu đang hoạt động để chọn khi lập phiếu xuất kho")
    public ResponseEntity<ApiResponse<List<IngredientResponse>>> getActiveIngredients() {
        return ResponseEntity.ok(ApiResponse.ok(inventoryService.searchIngredients(null, true, false)));
    }

    @GetMapping("/api/v1/inventory/export-requests/eligible-orders")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")
    @Operation(summary = "Danh sách đơn đặt tiệc đủ điều kiện lập phiếu xuất kho kèm định lượng còn lại")
    public ResponseEntity<ApiResponse<List<EligibleOrderForExportDto>>> getEligibleOrders() {
        return ResponseEntity.ok(ApiResponse.ok(exportRequestService.listEligibleOrdersForExport()));
    }

    @GetMapping("/api/v1/inventory/export-requests")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")
    @Operation(summary = "Danh sách phiếu yêu cầu xuất kho (Admin & Nhân viên)")
    public ResponseEntity<ApiResponse<List<StockExportRequestResponse>>> listRequests(
            @RequestParam(required = false) StockExportRequestStatus status,
            @RequestParam(required = false) String keyword
    ) {
        return ResponseEntity.ok(ApiResponse.ok(exportRequestService.listRequests(status, keyword)));
    }

    @GetMapping("/api/v1/inventory/export-requests/{id}")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")
    @Operation(summary = "Xem chi tiết phiếu yêu cầu xuất kho kèm lịch sử các đợt xuất")
    public ResponseEntity<ApiResponse<StockExportRequestResponse>> getById(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(exportRequestService.getById(id)));
    }

    @PostMapping("/api/v1/inventory/export-requests")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")
    @Operation(summary = "Tạo phiếu yêu cầu xuất kho mới (xuất cho ai, khi nào, định lượng)")
    public ResponseEntity<ApiResponse<StockExportRequestResponse>> createRequest(
            @Valid @RequestBody CreateStockExportRequestDto request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        StockExportRequestResponse created = exportRequestService.createRequest(request, userDetails);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã tạo phiếu yêu cầu xuất kho thành công", created));
    }

    @PostMapping("/api/v1/inventory/export-requests/{id}/confirm-receipt")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")
    @Operation(summary = "Nhân viên/Người nhận xác nhận đã nhận đủ hàng hay nhận thiếu")
    public ResponseEntity<ApiResponse<StockExportRequestResponse>> confirmReceipt(
            @PathVariable Long id,
            @Valid @RequestBody EmployeeConfirmStockExportDto request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        StockExportRequestResponse res = exportRequestService.confirmReceiptByStaff(id, request, userDetails);
        return ResponseEntity.ok(ApiResponse.ok("Đã ghi nhận xác nhận tình trạng nhận hàng xuất kho", res));
    }

    @PostMapping("/api/v1/admin/inventory/export-requests/{id}/batches")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Operation(summary = "Admin/Thủ kho ghi nhận một đợt xuất kho (hỗ trợ xuất nhiều lần)")
    public ResponseEntity<ApiResponse<StockExportRequestResponse>> issueBatch(
            @PathVariable Long id,
            @Valid @RequestBody IssueStockExportBatchDto request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        StockExportRequestResponse res = exportRequestService.issueBatch(id, request, userDetails);
        return ResponseEntity.ok(ApiResponse.ok("Đã ghi nhận đợt xuất kho và trừ tồn kho thành công", res));
    }

    @PostMapping("/api/v1/admin/inventory/export-requests/{id}/complete")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Operation(summary = "Admin chốt hoàn tất phiếu xuất kho (tự động phân loại Đủ hoặc Thiếu)")
    public ResponseEntity<ApiResponse<StockExportRequestResponse>> completeIssuance(
            @PathVariable Long id,
            @RequestBody(required = false) CompleteStockExportDto request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        StockExportRequestResponse res = exportRequestService.completeIssuance(id, request, userDetails);
        return ResponseEntity.ok(ApiResponse.ok("Đã chốt hoàn tất phiếu yêu cầu xuất kho", res));
    }

    @PostMapping("/api/v1/admin/inventory/export-requests/{id}/reject")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Operation(summary = "Admin từ chối phiếu yêu cầu xuất kho chưa xuất")
    public ResponseEntity<ApiResponse<StockExportRequestResponse>> rejectRequest(
            @PathVariable Long id,
            @RequestBody(required = false) CompleteStockExportDto request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        String reason = request != null ? request.getRejectReason() : null;
        StockExportRequestResponse res = exportRequestService.rejectRequest(id, reason, userDetails);
        return ResponseEntity.ok(ApiResponse.ok("Đã từ chối phiếu yêu cầu xuất kho", res));
    }
}
