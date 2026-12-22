package com.banquethub;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.modules.auth.dto.ForgotPasswordRequest;
import com.banquethub.modules.auth.dto.ResetPasswordRequest;
import com.banquethub.modules.auth.dto.VerifyResetOtpRequest;
import com.banquethub.modules.auth.service.AuthService;
import com.banquethub.modules.catalog.repository.DishRepository;
import com.banquethub.modules.menus.repository.MenuRepository;
import com.banquethub.modules.orders.dto.CreateOrderRequest;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.banquethub.modules.orders.repository.OrderStatusHistoryRepository;
import com.banquethub.modules.orders.service.OrderService;
import com.banquethub.modules.payments.config.SePayConfig;
import com.banquethub.modules.payments.repository.PaymentTransactionRepository;
import com.banquethub.modules.reservations.service.StockReservationService;
import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import com.banquethub.modules.vouchers.entity.DiscountType;
import com.banquethub.modules.vouchers.entity.Voucher;
import com.banquethub.modules.vouchers.repository.VoucherRepository;
import com.banquethub.modules.vouchers.repository.VoucherUsageRepository;
import com.banquethub.modules.vouchers.service.VoucherService;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.PlatformTransactionManager;

import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class BugFixesUnitTest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Test
    @DisplayName("1. Voucher percentage discount làm tròn số nguyên VND và luôn chừa tối thiểu 1.000đ thanh toán")
    void voucherPercentageRoundingAndMinimumPayable() {
        VoucherRepository voucherRepo = mock(VoucherRepository.class);
        VoucherUsageRepository usageRepo = mock(VoucherUsageRepository.class);
        VoucherService voucherService = new VoucherService(voucherRepo, usageRepo);

        Voucher voucher10Percent = new Voucher();
        voucher10Percent.setId(10L);
        voucher10Percent.setCode("SALE10");
        voucher10Percent.setDiscountType(DiscountType.PERCENTAGE);
        voucher10Percent.setDiscountValue(new BigDecimal("10")); // 10%
        voucher10Percent.setMinOrderAmount(BigDecimal.ZERO);
        voucher10Percent.setUsedCount(0);
        voucher10Percent.setUsageLimit(100);
        voucher10Percent.setLimitPerUser(1);
        voucher10Percent.setIsActive(true);

        when(voucherRepo.findByCodeIgnoreCase("SALE10")).thenReturn(Optional.of(voucher10Percent));
        when(usageRepo.countByVoucherIdAndUserId(eq(10L), any())).thenReturn(0L);

        // 15,555đ giảm 10% = 1,555.5đ -> Phải làm tròn xuống 1,555đ (nguyên VND, scale = 0)
        var response = voucherService.validateAndCalculate("SALE10", new BigDecimal("15555"), 1L);
        assertThat(response.isValid()).isTrue();
        assertThat(response.getDiscountAmount()).isEqualByComparingTo(new BigDecimal("1555"));
        assertThat(response.getDiscountAmount().scale()).isEqualTo(0);

        // Đơn 1,000,000đ áp voucher 100% -> Chiết khấu tối đa 999,000đ để khách vẫn trả 1,000đ (thỏa mãn SePay)
        Voucher voucher100Percent = new Voucher();
        voucher100Percent.setId(100L);
        voucher100Percent.setCode("FREE100");
        voucher100Percent.setDiscountType(DiscountType.PERCENTAGE);
        voucher100Percent.setDiscountValue(new BigDecimal("100"));
        voucher100Percent.setMinOrderAmount(BigDecimal.ZERO);
        voucher100Percent.setIsActive(true);

        when(voucherRepo.findByCodeIgnoreCase("FREE100")).thenReturn(Optional.of(voucher100Percent));
        when(usageRepo.countByVoucherIdAndUserId(eq(100L), any())).thenReturn(0L);

        var responseFree = voucherService.validateAndCalculate("FREE100", new BigDecimal("1000000"), 1L);
        assertThat(responseFree.isValid()).isTrue();
        assertThat(responseFree.getDiscountAmount()).isEqualByComparingTo(new BigDecimal("999000"));
        BigDecimal finalPayable = new BigDecimal("1000000").subtract(responseFree.getDiscountAmount());
        assertThat(finalPayable).isEqualByComparingTo(new BigDecimal("1000"));
    }

    @Test
    @DisplayName("2. Kiểm tra Lead Time tối thiểu 24 giờ cho sự kiện đặt tiệc")
    void eventLeadTimeMustBeAtLeast24Hours() {
        OrderRepository orderRepo = mock(OrderRepository.class);
        OrderStatusHistoryRepository historyRepo = mock(OrderStatusHistoryRepository.class);
        DishRepository dishRepo = mock(DishRepository.class);
        MenuRepository menuRepo = mock(MenuRepository.class);
        StockReservationService reservationService = mock(StockReservationService.class);
        PlatformTransactionManager txManager = mock(PlatformTransactionManager.class);
        SePayConfig sePayConfig = new SePayConfig();
        PaymentTransactionRepository paymentRepo = mock(PaymentTransactionRepository.class);
        VoucherService voucherService = mock(VoucherService.class);

        OrderService orderService = new OrderService(
                orderRepo, historyRepo, dishRepo, menuRepo, reservationService,
                txManager, sePayConfig, paymentRepo, voucherService
        );

        User customer = new User();
        customer.setId(1L);
        customer.setRole(Role.ROLE_USER);

        CreateOrderRequest request = new CreateOrderRequest();
        request.setCustomerName("Khách Hàng Test");
        request.setCustomerPhone("0912345678");
        request.setCustomerEmail("user@test.com");
        request.setEventLocation("Sảnh Tiệc Hoàng Gia");
        request.setTableCount(5);
        request.setGuestCount(50);
        // Đặt tiệc sau 2 giờ (ít hơn 24 giờ) -> Phải bị chặn
        request.setEventDateTime(OffsetDateTime.now(VN_ZONE).plusHours(2));

        assertThatThrownBy(() -> orderService.createOrder(request, customer))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("tối thiểu 24 giờ");
    }

    @Test
    @DisplayName("3. Kiểm tra tính hợp lý của tỷ lệ số khách và số bàn (Quy chuẩn F&B)")
    void guestCountAndTableCountRatioCheck() {
        OrderRepository orderRepo = mock(OrderRepository.class);
        OrderStatusHistoryRepository historyRepo = mock(OrderStatusHistoryRepository.class);
        DishRepository dishRepo = mock(DishRepository.class);
        MenuRepository menuRepo = mock(MenuRepository.class);
        StockReservationService reservationService = mock(StockReservationService.class);
        PlatformTransactionManager txManager = mock(PlatformTransactionManager.class);
        SePayConfig sePayConfig = new SePayConfig();
        PaymentTransactionRepository paymentRepo = mock(PaymentTransactionRepository.class);
        VoucherService voucherService = mock(VoucherService.class);

        OrderService orderService = new OrderService(
                orderRepo, historyRepo, dishRepo, menuRepo, reservationService,
                txManager, sePayConfig, paymentRepo, voucherService
        );

        User customer = new User();
        customer.setId(1L);
        customer.setRole(Role.ROLE_USER);

        // Trường hợp 1: 1 bàn mà 200 khách -> Bất thường
        CreateOrderRequest req1 = new CreateOrderRequest();
        req1.setCustomerName("Khách Test 1");
        req1.setCustomerPhone("0912345678");
        req1.setCustomerEmail("test1@test.com");
        req1.setEventLocation("Sảnh Tiệc");
        req1.setTableCount(1);
        req1.setGuestCount(200);
        req1.setEventDateTime(OffsetDateTime.now(VN_ZONE).plusDays(5));

        assertThatThrownBy(() -> orderService.createOrder(req1, customer))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("không phù hợp với quy mô 1 bàn tiệc");

        // Trường hợp 2: 10 bàn mà chỉ có 1 khách -> Bất thường
        CreateOrderRequest req2 = new CreateOrderRequest();
        req2.setCustomerName("Khách Test 2");
        req2.setCustomerPhone("0912345678");
        req2.setCustomerEmail("test2@test.com");
        req2.setEventLocation("Sảnh Tiệc");
        req2.setTableCount(10);
        req2.setGuestCount(1);
        req2.setEventDateTime(OffsetDateTime.now(VN_ZONE).plusDays(5));

        assertThatThrownBy(() -> orderService.createOrder(req2, customer))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("không phù hợp với quy mô 10 bàn tiệc");
    }

    @Test
    @DisplayName("4. Luồng quên mật khẩu và đặt lại mật khẩu với mã OTP")
    void forgotPasswordAndResetPasswordFlow() {
        UserRepository userRepo = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        com.banquethub.common.security.JwtTokenProvider jwtProvider = mock(com.banquethub.common.security.JwtTokenProvider.class);

        AuthService authService = new AuthService(userRepo, encoder, jwtProvider, null, null);

        // Quên mật khẩu: email không tồn tại phải báo lỗi riêng (404 ResourceNotFoundException)
        when(userRepo.findByEmailIgnoreCase("nonexistent@banquethub.vn")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> authService.forgotPassword(new ForgotPasswordRequest("nonexistent@banquethub.vn")))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessageContaining("Email chưa được đăng ký trong hệ thống");

        // Email tồn tại -> gửi OTP và trả thông báo xác nhận trực tiếp
        User user = new User();
        user.setEmail("user@banquethub.vn");
        user.setActive(true);
        when(userRepo.findByEmailIgnoreCase("user@banquethub.vn")).thenReturn(Optional.of(user));
        String forgotMsg = authService.forgotPassword(new ForgotPasswordRequest("user@banquethub.vn"));
        assertThat(forgotMsg).contains("user@banquethub.vn").doesNotContain("Nếu địa chỉ email tồn tại");

        user.setVerificationCode("999999");
        user.setVerificationExpiresAt(OffsetDateTime.now(VN_ZONE).plusMinutes(15));

        // Xác thực OTP bước 2 trước khi sang bước đặt lại mật khẩu
        assertThatThrownBy(() -> authService.verifyResetOtp(new VerifyResetOtpRequest("user@banquethub.vn", "000000")))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessageContaining("Mã xác thực OTP không chính xác");

        String verifyMsg = authService.verifyResetOtp(new VerifyResetOtpRequest("user@banquethub.vn", "999999"));
        assertThat(verifyMsg).contains("Xác thực mã OTP thành công");
        assertThat(user.getVerificationCode()).isEqualTo("999999");

        // Đặt lại mật khẩu bước 3: kiểm tra xác nhận mật khẩu không khớp & thành công
        assertThatThrownBy(() -> authService.resetPassword(
                new ResetPasswordRequest("user@banquethub.vn", "999999", "NewPass@123", "Mismatch@123")))
                .isInstanceOf(BusinessValidationException.class)
                .hasMessageContaining("Xác nhận mật khẩu mới không khớp");

        when(encoder.encode("NewPass@123")).thenReturn("hashedPassword123");
        String resetSuccessMsg = authService.resetPassword(
                new ResetPasswordRequest("user@banquethub.vn", "999999", "NewPass@123", "NewPass@123"));
        assertThat(resetSuccessMsg).contains("Đặt lại mật khẩu thành công");
        assertThat(user.getPasswordHash()).isEqualTo("hashedPassword123");
        assertThat(user.getVerificationCode()).isNull();
    }

    @Test
    @DisplayName("5. Giới hạn đăng nhập sai 5 lần liên tiếp: tạm khóa 15 phút và gửi email cảnh báo")
    void loginLockoutAfterFiveFailedAttemptsAndEmailAlert() throws Exception {
        UserRepository userRepo = mock(UserRepository.class);
        PasswordEncoder encoder = mock(PasswordEncoder.class);
        com.banquethub.common.security.JwtTokenProvider jwtProvider = mock(com.banquethub.common.security.JwtTokenProvider.class);
        org.springframework.mail.javamail.JavaMailSender mailSender = mock(org.springframework.mail.javamail.JavaMailSender.class);
        jakarta.mail.internet.MimeMessage mimeMessage = new jakarta.mail.internet.MimeMessage((jakarta.mail.Session) null);
        when(mailSender.createMimeMessage()).thenReturn(mimeMessage);

        AuthService authService = new AuthService(userRepo, encoder, jwtProvider, mailSender, "noreply@banquethub.vn");

        User user = new User();
        user.setFullName("Khách Kiểm Thử");
        user.setEmail("locktest@banquethub.vn");
        user.setPasswordHash("hashed");
        user.setActive(true);
        user.setEmailVerified(true);

        when(userRepo.findByEmailIgnoreCase("locktest@banquethub.vn")).thenReturn(Optional.of(user));
        when(encoder.matches("WrongPass", "hashed")).thenReturn(false);
        when(encoder.matches("RightPass", "hashed")).thenReturn(true);
        when(jwtProvider.generateToken(org.mockito.ArgumentMatchers.any())).thenReturn("jwt-token");

        com.banquethub.modules.auth.dto.LoginRequest wrongReq = new com.banquethub.modules.auth.dto.LoginRequest();
        wrongReq.setEmail("locktest@banquethub.vn");
        wrongReq.setPassword("WrongPass");

        for (int i = 1; i <= 4; i++) {
            assertThatThrownBy(() -> authService.loginCustomer(wrongReq))
                    .isInstanceOf(BadCredentialsException.class)
                    .hasMessage("Email hoặc mật khẩu không chính xác");
            assertThat(user.getFailedLoginAttempts()).isEqualTo(i);
            assertThat(user.getLoginLockedUntil()).isNull();
        }
        org.mockito.Mockito.verify(mailSender, org.mockito.Mockito.never()).send(org.mockito.ArgumentMatchers.any(jakarta.mail.internet.MimeMessage.class));

        // Lần sai thứ 5: chạm ngưỡng -> khóa tạm 15 phút và gửi email cảnh báo
        assertThatThrownBy(() -> authService.loginCustomer(wrongReq))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessageContaining("5 lần liên tiếp")
                .hasMessageContaining("gửi email cảnh báo");
        assertThat(user.getFailedLoginAttempts()).isEqualTo(5);
        assertThat(user.getLoginLockedUntil()).isAfter(OffsetDateTime.now(VN_ZONE));
        org.mockito.Mockito.verify(mailSender, org.mockito.Mockito.timeout(2000).times(1))
                .send(org.mockito.ArgumentMatchers.any(jakarta.mail.internet.MimeMessage.class));
        assertThat(mimeMessage.getSubject()).contains("Cảnh báo bảo mật");

        // Lần thứ 6 (kể cả nhập đúng mật khẩu trong thời gian tạm khóa) vẫn bị chặn và không gửi lặp email
        com.banquethub.modules.auth.dto.LoginRequest rightReq = new com.banquethub.modules.auth.dto.LoginRequest();
        rightReq.setEmail("locktest@banquethub.vn");
        rightReq.setPassword("RightPass");
        assertThatThrownBy(() -> authService.loginCustomer(rightReq))
                .isInstanceOf(BadCredentialsException.class)
                .hasMessageContaining("tạm khóa đăng nhập");

        // Hết thời gian tạm khóa -> đăng nhập đúng thành công và reset bộ đếm về 0
        user.setLoginLockedUntil(OffsetDateTime.now(VN_ZONE).minusSeconds(1));
        authService.loginCustomer(rightReq);
        assertThat(user.getFailedLoginAttempts()).isZero();
        assertThat(user.getLoginLockedUntil()).isNull();
    }
}
