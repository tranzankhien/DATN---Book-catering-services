package com.banquethub.modules.reservations.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.inventory.dto.StockReceiptResponse;
import com.banquethub.modules.reservations.dto.StockAvailabilityResponse;
import com.banquethub.modules.reservations.dto.StockReservationResponse;
import com.banquethub.modules.reservations.dto.WeeklyPurchaseScheduleRequest;
import com.banquethub.modules.reservations.entity.ReservationStatus;
import com.banquethub.modules.reservations.service.StockReservationService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/v1/admin/inventory")
@PreAuthorize("hasRole('ADMIN')")
@Tag(name = "Admin - Giữ Kho & Tồn Khả Dụng", description = "APIs theo dõi lượng nguyên liệu được giữ cho các đơn tiệc")
public class AdminReservationController {

    private final StockReservationService reservationService;

    public AdminReservationController(StockReservationService reservationService) {
        this.reservationService = reservationService;
    }

    @GetMapping("/reservations")
    @Operation(summary = "Danh sách các lượt giữ nguyên liệu đơn tiệc")
    public ResponseEntity<ApiResponse<Page<StockReservationResponse>>> getReservations(
            @RequestParam(required = false) String keyword,
            @RequestParam(required = false) ReservationStatus status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size
    ) {
        Page<StockReservationResponse> result = reservationService.searchAdminReservations(
                keyword, status, weekStart, PageRequest.of(page, size, Sort.by("createdAt").descending())
        );
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách giữ kho thành công", result));
    }

    @GetMapping({"/availability", "/reservations/availability"})
    @Operation(summary = "Xem tổng quan tồn kho khả dụng (theo tuần thực tế hoặc tuần tương lai)")
    public ResponseEntity<ApiResponse<List<StockAvailabilityResponse>>> getStockAvailability(
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate weekStart
    ) {
        List<StockAvailabilityResponse> list = reservationService.getStockAvailabilityList(weekStart);
        return ResponseEntity.ok(ApiResponse.ok("Lấy danh sách tồn khả dụng thành công", list));
    }

    @PostMapping("/reservations/schedule-purchase")
    @Operation(summary = "Lập phiếu nhập nháp dự kiến cho tuần từ phần nguyên liệu cần mua thêm")
    public ResponseEntity<ApiResponse<StockReceiptResponse>> scheduleWeeklyPurchase(
            @Valid @RequestBody WeeklyPurchaseScheduleRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        StockReceiptResponse created = reservationService.schedulePurchaseForWeek(request, userDetails);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đã lập lịch nhập kho tuần (phiếu nháp) thành công", created));
    }
}
