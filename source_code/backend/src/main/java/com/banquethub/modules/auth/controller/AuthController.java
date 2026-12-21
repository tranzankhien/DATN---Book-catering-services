package com.banquethub.modules.auth.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.auth.dto.AuthResponse;
import com.banquethub.modules.auth.dto.LoginRequest;
import com.banquethub.modules.auth.dto.RegisterRequest;
import com.banquethub.modules.auth.service.AuthService;
import com.banquethub.modules.users.dto.UserResponse;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
@Tag(name = "Authentication", description = "Đăng ký, đăng nhập và lấy thông tin tài khoản hiện tại")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @Operation(summary = "Đăng ký tài khoản khách hàng (ROLE_USER)")
    public ResponseEntity<ApiResponse<AuthResponse>> register(@Valid @RequestBody RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Đăng ký tài khoản thành công! Vui lòng nhập mã xác thực email.", response));
    }

    @PostMapping("/verify-email")
    @Operation(summary = "Xác thực địa chỉ email qua mã OTP 6 số")
    public ResponseEntity<ApiResponse<AuthResponse>> verifyEmail(@Valid @RequestBody com.banquethub.modules.auth.dto.VerifyEmailRequest request) {
        AuthResponse response = authService.verifyEmail(request);
        return ResponseEntity.ok(ApiResponse.ok("Xác thực email thành công! Đăng nhập hoàn tất.", response));
    }

    @PostMapping("/resend-verification")
    @Operation(summary = "Gửi lại mã OTP xác thực email")
    public ResponseEntity<ApiResponse<Void>> resendVerification(@Valid @RequestBody com.banquethub.modules.auth.dto.ResendVerificationRequest request) {
        String msg = authService.resendVerification(request);
        return ResponseEntity.ok(ApiResponse.ok(msg, null));
    }

    @PostMapping("/login")
    @Operation(summary = "Đăng nhập bằng email và mật khẩu")
    public ResponseEntity<ApiResponse<AuthResponse>> login(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập thành công", response));
    }

    @PostMapping("/customer/login")
    @Operation(summary = "Đăng nhập cổng Khách hàng (chỉ cho phép ROLE_USER)")
    public ResponseEntity<ApiResponse<AuthResponse>> loginCustomer(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.loginCustomer(request);
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập thành công", response));
    }

    @PostMapping("/internal/login")
    @Operation(summary = "Đăng nhập cổng Nội bộ (chỉ cho phép ROLE_ADMIN và ROLE_EMPLOYEE)")
    public ResponseEntity<ApiResponse<AuthResponse>> loginInternal(@Valid @RequestBody LoginRequest request) {
        AuthResponse response = authService.loginInternal(request);
        return ResponseEntity.ok(ApiResponse.ok("Đăng nhập cổng nội bộ thành công", response));
    }

    @PostMapping("/forgot-password")
    @Operation(summary = "Gửi yêu cầu quên mật khẩu và nhận mã OTP 6 số qua email")
    public ResponseEntity<ApiResponse<Void>> forgotPassword(@Valid @RequestBody com.banquethub.modules.auth.dto.ForgotPasswordRequest request) {
        String msg = authService.forgotPassword(request);
        return ResponseEntity.ok(ApiResponse.ok(msg, null));
    }

    @PostMapping("/verify-reset-otp")
    @Operation(summary = "Kiểm tra và xác thực mã OTP đặt lại mật khẩu trước khi nhập mật khẩu mới")
    public ResponseEntity<ApiResponse<Void>> verifyResetOtp(@Valid @RequestBody com.banquethub.modules.auth.dto.VerifyResetOtpRequest request) {
        String msg = authService.verifyResetOtp(request);
        return ResponseEntity.ok(ApiResponse.ok(msg, null));
    }

    @PostMapping("/reset-password")
    @Operation(summary = "Đặt lại mật khẩu mới qua mã OTP")
    public ResponseEntity<ApiResponse<Void>> resetPassword(@Valid @RequestBody com.banquethub.modules.auth.dto.ResetPasswordRequest request) {
        String msg = authService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.ok(msg, null));
    }

    @GetMapping("/me")
    @Operation(summary = "Lấy thông tin tài khoản đang đăng nhập")
    public ResponseEntity<ApiResponse<UserResponse>> getCurrentUser(
            @AuthenticationPrincipal CustomUserDetails currentUser
    ) {
        UserResponse response = authService.getCurrentUser(currentUser.getEmail());
        return ResponseEntity.ok(ApiResponse.ok(response));
    }
}
