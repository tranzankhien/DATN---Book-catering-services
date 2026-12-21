package com.banquethub.modules.orders.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.modules.orders.dto.OrderPreviewRequest;
import com.banquethub.modules.orders.dto.OrderPreviewResponse;
import com.banquethub.modules.orders.dto.PublicBookingAvailabilityResponse;
import com.banquethub.modules.orders.dto.PublicBookingSettingsDto;
import com.banquethub.modules.orders.service.BookingSettingsService;
import com.banquethub.modules.orders.service.OrderPreviewService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1")
@Tag(name = "Preview Thực Đơn & Đơn Tiệc", description = "APIs tính giá và kiểm tra tồn khả dụng theo thời gian thực (không giữ kho)")
public class OrderPreviewController {

    private final OrderPreviewService previewService;
    private final BookingSettingsService bookingSettingsService;

    public OrderPreviewController(OrderPreviewService previewService, BookingSettingsService bookingSettingsService) {
        this.previewService = previewService;
        this.bookingSettingsService = bookingSettingsService;
    }

    @PostMapping("/menus/preview")
    @Operation(summary = "Xem trước giá và nguyên liệu cho thực đơn (theo số bàn)")
    public ResponseEntity<ApiResponse<OrderPreviewResponse>> previewMenu(@Valid @RequestBody OrderPreviewRequest request) {
        OrderPreviewResponse response = previewService.previewOrder(request);
        return ResponseEntity.ok(ApiResponse.ok("Tính toán xem trước thực đơn thành công", response));
    }

    @GetMapping("/menus/{id}/preview")
    @Operation(summary = "Xem trước giá và nguyên liệu cho thực đơn mẫu theo ID và số bàn")
    public ResponseEntity<ApiResponse<OrderPreviewResponse>> previewMenuById(
            @PathVariable Long id,
            @RequestParam(defaultValue = "1") int tableCount
    ) {
        if (tableCount < 1 || tableCount > 500) {
            throw new BusinessValidationException("Số lượng bàn phải từ 1 đến 500.");
        }
        OrderPreviewRequest req = new OrderPreviewRequest();
        req.setMenuId(id);
        req.setTableCount(tableCount);
        OrderPreviewResponse response = previewService.previewOrder(req);
        return ResponseEntity.ok(ApiResponse.ok("Tính toán xem trước thực đơn thành công", response));
    }

    @PostMapping("/orders/preview")
    @Operation(summary = "Xem trước tổng tiền và kiểm tra đủ nguyên liệu trước khi đặt tiệc")
    public ResponseEntity<ApiResponse<OrderPreviewResponse>> previewOrder(@Valid @RequestBody OrderPreviewRequest request) {
        OrderPreviewResponse response = previewService.previewOrder(request);
        return ResponseEntity.ok(ApiResponse.ok("Tính toán kiểm tra đơn tiệc thành công", response));
    }

    @GetMapping("/orders/booking-availability")
    @Operation(summary = "Kiểm tra tình trạng nhận đặt và khung giờ phục vụ theo ngày tổ chức")
    public ResponseEntity<ApiResponse<PublicBookingAvailabilityResponse>> getBookingAvailability(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate date
    ) {
        PublicBookingAvailabilityResponse response = bookingSettingsService.getPublicAvailabilityForDate(date);
        return ResponseEntity.ok(ApiResponse.ok("Kiểm tra lịch tiếp nhận đặt tiệc thành công", response));
    }

    @GetMapping("/orders/booking-settings")
    @Operation(summary = "Lấy thông tin cấu hình khung giờ và quy tắc tiếp nhận đặt tiệc công khai")
    public ResponseEntity<ApiResponse<PublicBookingSettingsDto>> getPublicBookingSettings() {
        return ResponseEntity.ok(ApiResponse.ok(bookingSettingsService.getPublicSettings()));
    }
}
