package com.banquethub.modules.orders.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.orders.dto.AdminCancelAndRefundRequest;
import com.banquethub.modules.orders.dto.ApproveCancellationRequest;
import com.banquethub.modules.orders.dto.CancellationRequestResponse;
import com.banquethub.modules.orders.dto.CreateCancellationRequest;
import com.banquethub.modules.orders.dto.MarkRefundedRequest;
import com.banquethub.modules.orders.dto.RejectCancellationRequest;
import com.banquethub.modules.orders.entity.CancellationRequestStatus;
import com.banquethub.modules.orders.service.OrderCancellationService;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Order Cancellation & Refunds", description = "Quản lý yêu cầu hủy đơn và hoàn tiền")
public class OrderCancellationController {

    private final OrderCancellationService cancellationService;
    private final UserRepository userRepository;

    public OrderCancellationController(OrderCancellationService cancellationService, UserRepository userRepository) {
        this.cancellationService = cancellationService;
        this.userRepository = userRepository;
    }

    private User resolveUser(CustomUserDetails details) {
        if (details == null) return null;
        return userRepository.findById(details.getId()).orElse(null);
    }

    @PostMapping("/orders/{id}/cancellation-requests")
    @PreAuthorize("hasAuthority('ROLE_USER')")
    @Operation(summary = "Khách hàng gửi yêu cầu hủy đơn đã thanh toán")
    public ResponseEntity<ApiResponse<CancellationRequestResponse>> submitRequest(
            @PathVariable Long id,
            @Valid @RequestBody CreateCancellationRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        CancellationRequestResponse resp = cancellationService.submitCustomerRequest(id, request, resolveUser(principal));
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã gửi yêu cầu hủy đơn, tiến độ phục vụ tạm dừng để chờ duyệt.", resp));
    }

    @GetMapping("/orders/{id}/cancellation-requests")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Xem lịch sử yêu cầu hủy của đơn hàng")
    public ResponseEntity<ApiResponse<List<CancellationRequestResponse>>> getOrderRequests(
            @PathVariable Long id,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        return ResponseEntity.ok(ApiResponse.ok(cancellationService.getOrderRequests(id, resolveUser(principal))));
    }

    @GetMapping("/admin/cancellation-requests")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Operation(summary = "Quản trị viên xem danh sách yêu cầu hủy đơn")
    public ResponseEntity<ApiResponse<Page<CancellationRequestResponse>>> listAdminRequests(
            @RequestParam(required = false) CancellationRequestStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)));
        return ResponseEntity.ok(ApiResponse.ok(cancellationService.searchAdmin(status, pageable)));
    }

    @PostMapping("/admin/cancellation-requests/{reqId}/approve")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Operation(summary = "Quản trị viên duyệt hủy đơn và hoàn tiền")
    public ResponseEntity<ApiResponse<CancellationRequestResponse>> approve(
            @PathVariable Long reqId,
            @Valid @RequestBody ApproveCancellationRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        CancellationRequestResponse resp = cancellationService.approveRequest(reqId, request, resolveUser(principal));
        return ResponseEntity.ok(ApiResponse.ok("Đã duyệt hủy đơn hàng thành công.", resp));
    }

    @PostMapping("/admin/cancellation-requests/{reqId}/reject")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Operation(summary = "Quản trị viên từ chối yêu cầu hủy đơn")
    public ResponseEntity<ApiResponse<CancellationRequestResponse>> reject(
            @PathVariable Long reqId,
            @Valid @RequestBody RejectCancellationRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        CancellationRequestResponse resp = cancellationService.rejectRequest(reqId, request, resolveUser(principal));
        return ResponseEntity.ok(ApiResponse.ok("Đã từ chối yêu cầu hủy đơn.", resp));
    }

    @PostMapping("/admin/cancellation-requests/{reqId}/mark-refunded")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Operation(summary = "Quản trị viên xác nhận đã hoàn tiền cho yêu cầu hủy")
    public ResponseEntity<ApiResponse<CancellationRequestResponse>> markRefunded(
            @PathVariable Long reqId,
            @Valid @RequestBody MarkRefundedRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        CancellationRequestResponse resp = cancellationService.markRefunded(reqId, request, resolveUser(principal));
        return ResponseEntity.ok(ApiResponse.ok("Đã xác nhận hoàn tiền thành công.", resp));
    }

    @PostMapping("/admin/orders/{id}/cancel-and-refund")
    @PreAuthorize("hasAuthority('ROLE_ADMIN')")
    @Operation(summary = "Quản trị viên chủ động hủy và hoàn tiền đơn hàng")
    public ResponseEntity<ApiResponse<CancellationRequestResponse>> adminCancelAndRefund(
            @PathVariable Long id,
            @Valid @RequestBody AdminCancelAndRefundRequest request,
            @AuthenticationPrincipal CustomUserDetails principal
    ) {
        CancellationRequestResponse resp = cancellationService.adminCancelAndRefund(id, request, resolveUser(principal));
        return ResponseEntity.ok(ApiResponse.ok("Đã hủy đơn hàng thành công.", resp));
    }
}
