package com.banquethub.modules.orders.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.orders.dto.BookingAvailabilityResponse;
import com.banquethub.modules.orders.dto.BookingSettingsDto;
import com.banquethub.modules.orders.dto.UpdateBookingSettingsRequest;
import com.banquethub.modules.orders.service.BookingSettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/admin/booking-settings")
@PreAuthorize("hasAuthority('ROLE_ADMIN')")
@Tag(name = "Admin Booking Settings", description = "Quản trị cấu hình giới hạn tiếp nhận đơn và khung giờ phục vụ tiệc")
public class AdminBookingSettingsController {

    private final BookingSettingsService bookingSettingsService;

    public AdminBookingSettingsController(BookingSettingsService bookingSettingsService) {
        this.bookingSettingsService = bookingSettingsService;
    }

    @GetMapping
    @Operation(summary = "Lấy cấu hình nhận đặt tiệc hiện hành")
    public ResponseEntity<ApiResponse<BookingSettingsDto>> getSettings() {
        return ResponseEntity.ok(ApiResponse.ok(bookingSettingsService.getSettings()));
    }

    @GetMapping("/availability")
    @Operation(summary = "Kiểm tra công suất đặt tiệc chi tiết theo ngày cho Quản trị viên")
    public ResponseEntity<ApiResponse<BookingAvailabilityResponse>> getAdminAvailability(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                "Kiểm tra công suất tiếp nhận đặt tiệc thành công",
                bookingSettingsService.getAvailabilityForDate(date)
        ));
    }

    @PutMapping
    @Operation(summary = "Cập nhật cấu hình giới hạn đơn theo ngày/ca và khung giờ phục vụ")
    public ResponseEntity<ApiResponse<BookingSettingsDto>> updateSettings(
            @Valid @RequestBody UpdateBookingSettingsRequest request,
            @AuthenticationPrincipal CustomUserDetails admin
    ) {
        String adminName = admin != null ? admin.getFullName() : "Admin";
        BookingSettingsDto updated = bookingSettingsService.updateSettings(request, adminName);
        return ResponseEntity.ok(ApiResponse.ok("Cập nhật cấu hình nhận đặt tiệc thành công", updated));
    }
}
