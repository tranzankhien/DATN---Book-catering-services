package com.banquethub.modules.vouchers.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.vouchers.dto.ApplyVoucherRequest;
import com.banquethub.modules.vouchers.dto.CustomerVoucherDto;
import com.banquethub.modules.vouchers.dto.CustomerVoucherUsageDto;
import com.banquethub.modules.vouchers.dto.VoucherValidationResponse;
import com.banquethub.modules.vouchers.service.VoucherService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/v1/vouchers")
@Tag(name = "Voucher Customer API", description = "Kiểm tra, xem kho ưu đãi và áp dụng mã voucher giảm giá cho đơn tiệc")
public class VoucherController {

    private final VoucherService voucherService;

    public VoucherController(VoucherService voucherService) {
        this.voucherService = voucherService;
    }

    @GetMapping("/available")
    @Operation(summary = "Lấy danh sách mã giảm giá khả dụng cho tài khoản khách hàng hiện tại")
    public ResponseEntity<ApiResponse<List<CustomerVoucherDto>>> getAvailableVouchers(
            @RequestParam(required = false) BigDecimal orderAmount,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        return ResponseEntity.ok(ApiResponse.success(voucherService.getAvailableVouchersForCustomer(userId, orderAmount)));
    }

    @GetMapping("/my-usages")
    @PreAuthorize("isAuthenticated()")
    @Operation(summary = "Lịch sử sử dụng mã giảm giá của tài khoản khách hàng")
    public ResponseEntity<ApiResponse<List<CustomerVoucherUsageDto>>> getMyVoucherUsages(
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        return ResponseEntity.ok(ApiResponse.success(voucherService.getCustomerVoucherUsages(userDetails.getId())));
    }

    @PostMapping("/apply")
    @Operation(summary = "Kiểm tra tính hợp lệ và tính số tiền giảm của mã voucher")
    public ResponseEntity<ApiResponse<VoucherValidationResponse>> applyVoucher(
            @Valid @RequestBody ApplyVoucherRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        Long userId = userDetails != null ? userDetails.getId() : null;
        VoucherValidationResponse response = voucherService.validateAndCalculate(
                request.getCode(),
                request.getOrderAmount(),
                userId
        );
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
