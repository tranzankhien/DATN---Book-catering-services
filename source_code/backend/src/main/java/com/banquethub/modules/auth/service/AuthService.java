package com.banquethub.modules.auth.service;

import com.banquethub.common.enums.SecurityMessage;
import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.DuplicateResourceException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.common.security.JwtTokenProvider;
import com.banquethub.modules.auth.dto.AuthResponse;
import com.banquethub.modules.auth.dto.LoginRequest;
import com.banquethub.modules.auth.dto.RegisterRequest;
import com.banquethub.modules.users.dto.UserResponse;
import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private static final org.slf4j.Logger log = org.slf4j.LoggerFactory.getLogger(AuthService.class);

    public static final int MAX_FAILED_LOGIN_ATTEMPTS = 5;
    public static final int LOGIN_LOCK_MINUTES = 15;

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtTokenProvider jwtTokenProvider;
    private final org.springframework.mail.javamail.JavaMailSender mailSender;
    private final String mailFrom;

    private static final java.time.ZoneId VN_ZONE = java.time.ZoneId.of("Asia/Ho_Chi_Minh");

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtTokenProvider jwtTokenProvider,
            @org.springframework.beans.factory.annotation.Autowired(required = false) org.springframework.mail.javamail.JavaMailSender mailSender,
            @org.springframework.beans.factory.annotation.Value("${spring.mail.username:${app.email.from:noreply@banquethub.vn}}") String mailFrom
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtTokenProvider = jwtTokenProvider;
        this.mailSender = mailSender;
        this.mailFrom = mailFrom;
    }

    private void sendVerificationEmail(String toEmail, String fullName, String code) {
        log.info("Khởi tạo gửi email xác thực tài khoản tới: [{}], OTP code: [{}]", toEmail, code);
        if (mailSender == null) {
            log.warn("JavaMailSender chưa được cấu hình. Bỏ qua gửi SMTP thực tế.");
            return;
        }

        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                jakarta.mail.internet.MimeMessage message = mailSender.createMimeMessage();
                org.springframework.mail.javamail.MimeMessageHelper helper =
                        new org.springframework.mail.javamail.MimeMessageHelper(message, true, "UTF-8");

                String from = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom : "vuhoainammmm2k3@gmail.com";
                helper.setFrom(from, "BanquetHub - Ẩm Thực Yến Tiệc");
                helper.setTo(toEmail);

                String timeStr = java.time.LocalTime.now(VN_ZONE).format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss"));
                helper.setSubject(String.format("[BanquetHub] Mã xác thực OTP: %s (Lúc %s)", code, timeStr));

                helper.setPriority(1);
                message.addHeader("X-Priority", "1");
                message.addHeader("X-MSMail-Priority", "High");
                message.addHeader("Importance", "High");

                String safeName = (fullName != null && !fullName.isBlank()) ? org.springframework.web.util.HtmlUtils.htmlEscape(fullName) : "Quý khách";
                String html = """
                    <!doctype html>
                    <html lang="vi">
                    <head>
                        <meta charset="utf-8" />
                        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
                        <title>Mã xác thực tài khoản BanquetHub</title>
                        <style>
                            @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
                        </style>
                    </head>
                    <body style="margin: 0; padding: 0; background-color: #fafaf9; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; color: #1c1917; -webkit-font-smoothing: antialiased;">
                        <!-- Preheader snippet -->
                        <div style="display: none; max-height: 0px; overflow: hidden; opacity: 0;">
                            [BanquetHub] Mã xác thực tài khoản thành viên của bạn: %s. Hiệu lực trong 15 phút.
                        </div>

                        <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="background-color: #fafaf9; padding: 40px 12px;">
                            <tr>
                                <td align="center">
                                    <table role="presentation" width="100%%" cellpadding="0" cellspacing="0" style="max-width: 580px; background-color: #ffffff; border-radius: 16px; overflow: hidden; border: 1px solid #e7e5e4; box-shadow: 0 10px 25px -5px rgba(28, 25, 23, 0.05), 0 8px 10px -6px rgba(28, 25, 23, 0.02);">
                                        
                                        <!-- Top Accent Gold Bar -->
                                        <tr>
                                            <td height="4" style="background: linear-gradient(90deg, #b45309 0%%, #d97706 50%%, #78350f 100%%); font-size: 0; line-height: 0;">&nbsp;</td>
                                        </tr>

                                        <!-- BanquetHub Brand Header -->
                                        <tr>
                                            <td style="padding: 28px 36px 20px 36px; text-align: center; border-bottom: 1px solid #f5f5f4;">
                                                <table role="presentation" align="center" cellpadding="0" cellspacing="0">
                                                    <tr>
                                                        <td valign="middle" style="padding-right: 10px;">
                                                            <div style="width: 38px; height: 38px; background: linear-gradient(135deg, #b45309 0%%, #78350f 100%%); border-radius: 10px; text-align: center; line-height: 38px; color: #ffffff; font-size: 20px; font-weight: 800; box-shadow: 0 2px 6px rgba(180, 83, 9, 0.25);">B</div>
                                                        </td>
                                                        <td valign="middle" align="left">
                                                            <div style="line-height: 1.1;">
                                                                <span style="font-size: 22px; font-weight: 800; color: #1c1917; letter-spacing: -0.5px;">Banquet</span><span style="font-size: 22px; font-weight: 800; color: #b45309; letter-spacing: -0.5px;">Hub</span>
                                                            </div>
                                                            <div style="font-size: 10px; font-weight: 600; color: #78716c; letter-spacing: 1.5px; text-transform: uppercase; margin-top: 3px;">Ẩm thực yến tiệc</div>
                                                        </td>
                                                    </tr>
                                                </table>
                                            </td>
                                        </tr>

                                        <!-- Hero Content -->
                                        <tr>
                                            <td style="padding: 30px 36px 10px 36px; text-align: center;">
                                                <div style="margin-bottom: 14px;">
                                                    <span style="display: inline-block; background-color: #fef3c7; color: #92400e; border: 1px solid #fde68a; padding: 5px 14px; border-radius: 9999px; font-size: 11px; font-weight: 700; letter-spacing: 0.5px; text-transform: uppercase;">
                                                        Bảo mật &bull; Xác thực tài khoản
                                                    </span>
                                                </div>
                                                <h1 style="font-size: 22px; font-weight: 800; color: #1c1917; margin: 0 0 12px 0; letter-spacing: -0.5px;">
                                                    Mã kích hoạt tài khoản
                                                </h1>
                                                <p style="font-size: 13.5px; color: #57534e; line-height: 1.6; margin: 0 0 24px 0;">
                                                    Kính chào <strong>%s</strong>, cảm ơn bạn đã đăng ký tài khoản thành viên tại BanquetHub. Vui lòng nhập mã OTP xác thực 6 số dưới đây để kích hoạt tài khoản:
                                                </p>
                                            </td>
                                        </tr>

                                        <!-- OTP Code Box -->
                                        <tr>
                                            <td style="padding: 0 36px;">
                                                <div style="background-color: #fffbeb; border: 1.5px solid #fde68a; border-radius: 14px; padding: 24px; text-align: center; margin-bottom: 24px;">
                                                    <div style="font-size: 40px; font-weight: 800; letter-spacing: 12px; color: #b45309; font-family: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, monospace; padding-left: 12px;">%s</div>
                                                    <div style="display: inline-block; margin-top: 10px; background-color: #fef3c7; color: #92400e; font-size: 11.5px; font-weight: 600; padding: 3px 12px; border-radius: 9999px;">
                                                        Hiệu lực trong vòng 15 phút
                                                    </div>
                                                </div>

                                                <!-- Security Notice Box -->
                                                <div style="background-color: #fafaf9; border: 1px solid #e7e5e4; border-radius: 12px; padding: 14px 18px; margin-bottom: 28px; font-size: 12.5px; color: #57534e; line-height: 1.6;">
                                                    <strong style="color: #b45309;">Lưu ý an toàn:</strong><br />
                                                    &bull; Tuyệt đối không chia sẻ mã xác thực này cho bất kỳ ai, kể cả nhân viên BanquetHub.<br />
                                                    &bull; Nếu bạn không thực hiện yêu cầu đăng ký này, vui lòng bỏ qua thư điện tử này.
                                                </div>
                                            </td>
                                        </tr>

                                        <!-- BanquetHub Footer -->
                                        <tr>
                                            <td style="background-color: #fafaf9; padding: 24px 36px; text-align: center; border-top: 1px solid #e7e5e4; font-size: 11.5px; color: #78716c; line-height: 1.6;">
                                                <div style="font-weight: 700; color: #1c1917; margin-bottom: 4px; font-size: 12px;">Công ty Cổ phần Công nghệ Yến tiệc BanquetHub</div>
                                                <div style="margin-bottom: 4px;">Tòa nhà BanquetHub, 120 Nguyễn Thị Minh Khai, Phường Võ Thị Sáu, Quận 3, TP.HCM</div>
                                                <div>Hotline CSKH: <strong style="color: #b45309;">1900 8888</strong> &bull; Email: <a href="mailto:cskh@banquethub.vn" style="color: #b45309; text-decoration: none; font-weight: 600;">cskh@banquethub.vn</a></div>
                                                <div style="margin-top: 10px; font-size: 10.5px; color: #a8a29e;">&copy; 2026 BanquetHub Corporation. All rights reserved. Tiên phong giải pháp công nghệ yến tiệc &amp; catering minh bạch tại Việt Nam.</div>
                                            </td>
                                        </tr>

                                    </table>
                                </td>
                            </tr>
                        </table>
                    </body>
                    </html>
                """.formatted(code, safeName, code);
                helper.setText(html, true);
                mailSender.send(message);
                log.info("Đã gửi email xác thực tài khoản thành công tới {}", toEmail);
            } catch (Exception ex) {
                log.error("Lỗi khi gửi email xác thực tới {}: {}", toEmail, ex.getMessage(), ex);
            }
        });
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        validateStrictRegistrationPassword(request.getPassword());
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        java.util.Optional<User> existingUserOpt = userRepository.findByEmailIgnoreCase(normalizedEmail);
        if (existingUserOpt.isPresent()) {
            User existing = existingUserOpt.get();
            if (existing.isEmailVerified()) {
                throw new DuplicateResourceException("Email '" + normalizedEmail + "' đã được đăng ký và kích hoạt trong hệ thống. Vui lòng đăng nhập.");
            }
            // User registered previously but never completed OTP email verification -> Update info and resend new OTP
            String verificationCode = String.format("%06d", new java.security.SecureRandom().nextInt(1000000));
            java.time.OffsetDateTime expiresAt = java.time.OffsetDateTime.now(VN_ZONE).plusMinutes(15);
            existing.setFullName(request.getFullName().trim());
            existing.setPasswordHash(passwordEncoder.encode(request.getPassword()));
            existing.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
            existing.setVerificationCode(verificationCode);
            existing.setVerificationExpiresAt(expiresAt);
            existing.setActive(true);
            User saved = userRepository.save(existing);

            sendVerificationEmail(saved.getEmail(), saved.getFullName(), verificationCode);

            // Strict & Secure: Do NOT leak verification code or issue token before email verification is complete!
            return new AuthResponse(null, 0, UserResponse.fromEntity(saved), true, null);
        }

        String verificationCode = String.format("%06d", new java.security.SecureRandom().nextInt(1000000));
        java.time.OffsetDateTime expiresAt = java.time.OffsetDateTime.now(VN_ZONE).plusMinutes(15);

        User user = new User();
        user.setFullName(request.getFullName().trim());
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        user.setPhone(request.getPhone() != null ? request.getPhone().trim() : null);
        user.setRole(Role.ROLE_USER);
        user.setActive(true);
        user.setEmailVerified(false);
        user.setVerificationCode(verificationCode);
        user.setVerificationExpiresAt(expiresAt);

        User saved = userRepository.save(user);

        sendVerificationEmail(saved.getEmail(), saved.getFullName(), verificationCode);

        // Strict & Secure: Do NOT leak verification code or issue token before email verification is complete!
        return new AuthResponse(null, 0, UserResponse.fromEntity(saved), true, null);
    }

    @Transactional
    public AuthResponse verifyEmail(com.banquethub.modules.auth.dto.VerifyEmailRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với email: " + normalizedEmail));

        if (!user.isActive()) {
            throw new BadCredentialsException("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.");
        }

        if (user.isEmailVerified()) {
            throw new BusinessValidationException("Tài khoản này đã được xác thực email trước đó. Vui lòng đăng nhập.");
        }

        if (user.getVerificationCode() == null || !user.getVerificationCode().equals(request.getCode().trim())) {
            throw new BadCredentialsException("Mã xác thực email không chính xác");
        }

        if (user.getVerificationExpiresAt() != null && java.time.OffsetDateTime.now(VN_ZONE).isAfter(user.getVerificationExpiresAt())) {
            throw new BadCredentialsException("Mã xác thực email đã hết hạn. Vui lòng bấm gửi lại mã mới.");
        }

        user.setEmailVerified(true);
        user.setVerificationCode(null);
        user.setVerificationExpiresAt(null);
        user.setLastLoginAt(java.time.OffsetDateTime.now(VN_ZONE));
        User saved = userRepository.save(user);

        CustomUserDetails userDetails = new CustomUserDetails(saved);
        String token = jwtTokenProvider.generateToken(userDetails);
        return new AuthResponse(token, jwtTokenProvider.getExpirationMs(), UserResponse.fromEntity(saved), false, null);
    }

    @Transactional
    public String resendVerification(com.banquethub.modules.auth.dto.ResendVerificationRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản với email: " + normalizedEmail));

        if (!user.isActive()) {
            throw new BadCredentialsException("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.");
        }

        if (user.isEmailVerified()) {
            throw new com.banquethub.common.exception.BusinessValidationException("Tài khoản này đã được xác thực email trước đó.");
        }

        String newCode = String.format("%06d", new java.security.SecureRandom().nextInt(1000000));
        user.setVerificationCode(newCode);
        user.setVerificationExpiresAt(java.time.OffsetDateTime.now(VN_ZONE).plusMinutes(15));
        userRepository.save(user);

        sendVerificationEmail(user.getEmail(), user.getFullName(), newCode);

        return "Mã xác thực mới đã được gửi tới email của bạn. Vui lòng kiểm tra hộp thư đến (Inbox) hoặc Spam.";
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public AuthResponse loginCustomer(LoginRequest request) {
        request.setPortal("CUSTOMER");
        return login(request);
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public AuthResponse loginInternal(LoginRequest request) {
        request.setPortal("INTERNAL");
        return login(request);
    }

    @Transactional(noRollbackFor = BadCredentialsException.class)
    public AuthResponse login(LoginRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        User found = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new BadCredentialsException("Email hoặc mật khẩu không chính xác"));
        User user = found.getId() != null
                ? userRepository.findByIdForUpdate(found.getId()).orElse(found)
                : found;

        if (!user.isActive()) {
            throw new BadCredentialsException("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên.");
        }

        java.time.OffsetDateTime now = java.time.OffsetDateTime.now(VN_ZONE);
        if (user.getLoginLockedUntil() != null) {
            if (now.isBefore(user.getLoginLockedUntil())) {
                long remainingSeconds = java.time.Duration.between(now, user.getLoginLockedUntil()).getSeconds();
                long remainingMinutes = Math.max(1, (remainingSeconds + 59) / 60);
                throw new BadCredentialsException(String.format(
                        "Tài khoản tạm khóa đăng nhập do nhập sai mật khẩu quá %d lần. Vui lòng kiểm tra email cảnh báo, đặt lại mật khẩu hoặc thử lại sau %d phút.",
                        MAX_FAILED_LOGIN_ATTEMPTS, remainingMinutes
                ));
            }
            user.resetFailedLoginState();
        }

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            int attempts = user.getFailedLoginAttempts() + 1;
            user.setFailedLoginAttempts(attempts);
            if (attempts >= MAX_FAILED_LOGIN_ATTEMPTS) {
                java.time.OffsetDateTime lockedUntil = now.plusMinutes(LOGIN_LOCK_MINUTES);
                user.setLoginLockedUntil(lockedUntil);
                userRepository.save(user);
                sendFailedLoginAlertEmail(user.getEmail(), user.getFullName(), attempts, lockedUntil);
                throw new BadCredentialsException(String.format(
                        "Bạn đã nhập sai mật khẩu %d lần liên tiếp. Tài khoản tạm khóa đăng nhập trong %d phút và hệ thống đã gửi email cảnh báo bảo mật tới %s.",
                        MAX_FAILED_LOGIN_ATTEMPTS, LOGIN_LOCK_MINUTES, user.getEmail()
                ));
            }
            userRepository.save(user);
            throw new BadCredentialsException("Email hoặc mật khẩu không chính xác");
        }

        if ("CUSTOMER".equalsIgnoreCase(request.getPortal()) && user.getRole() != Role.ROLE_USER) {
            throw new com.banquethub.common.exception.PortalAccessDeniedException(
                    "Tài khoản nội bộ (Quản trị viên / Nhân viên) không đăng nhập tại cổng Khách hàng. Vui lòng truy cập Cổng đăng nhập nội bộ (/internal/login)."
            );
        }
        if ("INTERNAL".equalsIgnoreCase(request.getPortal()) && user.getRole() == Role.ROLE_USER) {
            throw new com.banquethub.common.exception.PortalAccessDeniedException(
                    "Tài khoản Khách hàng không có quyền truy cập Cổng nội bộ. Vui lòng đăng nhập tại trang Khách hàng (/login)."
            );
        }

        user.resetFailedLoginState();

        if (!user.isEmailVerified()) {
            String newCode = String.format("%06d", new java.security.SecureRandom().nextInt(1000000));
            user.setVerificationCode(newCode);
            user.setVerificationExpiresAt(now.plusMinutes(15));
            userRepository.save(user);
            sendVerificationEmail(user.getEmail(), user.getFullName(), newCode);
            return new AuthResponse(null, 0, UserResponse.fromEntity(user), true, null);
        }

        user.setLastLoginAt(now);
        userRepository.save(user);

        CustomUserDetails userDetails = new CustomUserDetails(user);
        String token = jwtTokenProvider.generateToken(userDetails);

        return new AuthResponse(token, jwtTokenProvider.getExpirationMs(), UserResponse.fromEntity(user));
    }

    @Transactional(readOnly = true)
    public UserResponse getCurrentUser(String email) {
        User user = userRepository.findByEmailIgnoreCase(email)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thông tin tài khoản hiện tại"));
        return UserResponse.fromEntity(user);
    }

    private void sendPasswordResetEmail(String toEmail, String fullName, String code) {
        log.info("Khởi tạo gửi email đặt lại mật khẩu tới: [{}], OTP code: [{}]", toEmail, code);
        if (mailSender == null) {
            log.warn("JavaMailSender chưa được cấu hình. Bỏ qua gửi SMTP thực tế.");
            return;
        }

        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                jakarta.mail.internet.MimeMessage message = mailSender.createMimeMessage();
                org.springframework.mail.javamail.MimeMessageHelper helper =
                        new org.springframework.mail.javamail.MimeMessageHelper(message, true, "UTF-8");

                String from = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom : "vuhoainammmm2k3@gmail.com";
                helper.setFrom(from, "BanquetHub - Ẩm Thực Yến Tiệc");
                helper.setTo(toEmail);

                String timeStr = java.time.LocalTime.now(VN_ZONE).format(java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss"));
                helper.setSubject(String.format("[BanquetHub] Đặt lại mật khẩu - Mã OTP: %s (Lúc %s)", code, timeStr));

                helper.setPriority(1);
                message.addHeader("X-Priority", "1");
                message.addHeader("X-MSMail-Priority", "High");
                message.addHeader("Importance", "High");

                String safeName = (fullName != null && !fullName.isBlank()) ? org.springframework.web.util.HtmlUtils.htmlEscape(fullName) : "Quý khách";
                String html = String.format("""
                    <!doctype html>
                    <html lang="vi">
                    <head><meta charset="utf-8" /></head>
                    <body style="margin: 0; padding: 20px; font-family: sans-serif; background-color: #fafaf9; color: #1c1917;">
                        <div style="max-width: 560px; margin: 0 auto; background: #fff; padding: 32px; border-radius: 12px; border: 1px solid #e7e5e4;">
                            <h2 style="color: #b45309; margin-top: 0;">BanquetHub - Yêu cầu đặt lại mật khẩu</h2>
                            <p>Kính chào <strong>%s</strong>,</p>
                            <p>Hệ thống nhận được yêu cầu đặt lại mật khẩu cho tài khoản của bạn. Vui lòng sử dụng mã xác thực OTP 6 số dưới đây để hoàn tất đặt lại mật khẩu:</p>
                            <div style="background: #fffbeb; border: 1px solid #fde68a; border-radius: 8px; padding: 16px; text-align: center; margin: 24px 0;">
                                <span style="font-size: 32px; font-weight: bold; letter-spacing: 8px; color: #b45309;">%s</span>
                                <div style="font-size: 12px; color: #78716c; margin-top: 8px;">Hiệu lực trong vòng 15 phút</div>
                            </div>
                            <p style="font-size: 13px; color: #78716c;">Nếu bạn không yêu cầu thay đổi mật khẩu, vui lòng bỏ qua email này hoặc liên hệ hỗ trợ để bảo vệ tài khoản.</p>
                        </div>
                    </body>
                    </html>
                    """, safeName, code);

                helper.setText(html, true);
                mailSender.send(message);
                log.info("Đã gửi email đặt lại mật khẩu thành công tới: [{}]", toEmail);
            } catch (Exception e) {
                log.error("Lỗi khi gửi email đặt lại mật khẩu tới [{}]: {}", toEmail, e.getMessage(), e);
            }
        });
    }

    @Transactional
    public String forgotPassword(com.banquethub.modules.auth.dto.ForgotPasswordRequest request) {
        String normalizedEmail = request.getEmail().trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException(SecurityMessage.EMAIL_NOT_REGISTERED.getText()));

        if (!user.isActive()) {
            throw new BadCredentialsException(SecurityMessage.ACCOUNT_LOCKED_RESET.getText());
        }

        String code = String.format("%06d", new java.security.SecureRandom().nextInt(1000000));
        user.setVerificationCode(code);
        user.setVerificationExpiresAt(java.time.OffsetDateTime.now(VN_ZONE).plusMinutes(15));
        userRepository.save(user);
        sendPasswordResetEmail(user.getEmail(), user.getFullName(), code);

        return SecurityMessage.FORGOT_PASSWORD_OTP_SENT.format(user.getEmail());
    }

    @Transactional(readOnly = true)
    public String verifyResetOtp(com.banquethub.modules.auth.dto.VerifyResetOtpRequest request) {
        User user = validateActiveResetOtp(request.getEmail(), request.getCode());
        return SecurityMessage.RESET_OTP_VERIFIED.getText();
    }

    @Transactional
    public String resetPassword(com.banquethub.modules.auth.dto.ResetPasswordRequest request) {
        User user = validateActiveResetOtp(request.getEmail(), request.getCode());

        validateStrictRegistrationPassword(request.getNewPassword());
        String rawPassword = request.getNewPassword();

        if (request.getConfirmPassword() != null && !rawPassword.equals(request.getConfirmPassword())) {
            throw new BusinessValidationException(SecurityMessage.CONFIRM_PASSWORD_MISMATCH.getText());
        }

        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setVerificationCode(null);
        user.setVerificationExpiresAt(null);
        user.setEmailVerified(true);
        user.resetFailedLoginState();
        userRepository.save(user);

        return SecurityMessage.RESET_PASSWORD_SUCCESS.getText();
    }

    private void sendFailedLoginAlertEmail(String toEmail, String fullName, int attempts, java.time.OffsetDateTime lockedUntil) {
        log.warn("Cảnh báo bảo mật: Tài khoản [{}] đăng nhập sai {} lần liên tiếp, tạm khóa tới [{}]", toEmail, attempts, lockedUntil);
        if (mailSender == null) {
            log.warn("JavaMailSender chưa được cấu hình. Bỏ qua gửi email cảnh báo đăng nhập sai.");
            return;
        }

        java.util.concurrent.CompletableFuture.runAsync(() -> {
            try {
                jakarta.mail.internet.MimeMessage message = mailSender.createMimeMessage();
                org.springframework.mail.javamail.MimeMessageHelper helper =
                        new org.springframework.mail.javamail.MimeMessageHelper(message, true, "UTF-8");

                String from = (mailFrom != null && !mailFrom.isBlank()) ? mailFrom : "noreply@banquethub.vn";
                helper.setFrom(from, "BanquetHub - Ẩm Thực Yến Tiệc");
                helper.setTo(toEmail);

                java.time.format.DateTimeFormatter dtf = java.time.format.DateTimeFormatter.ofPattern("HH:mm:ss dd/MM/yyyy");
                String nowStr = java.time.OffsetDateTime.now(VN_ZONE).format(dtf);
                String unlockStr = lockedUntil.atZoneSameInstant(VN_ZONE).format(dtf);

                helper.setSubject("[BanquetHub] Cảnh báo bảo mật: Đăng nhập sai mật khẩu quá " + attempts + " lần");
                helper.setPriority(1);
                message.addHeader("X-Priority", "1");
                message.addHeader("X-MSMail-Priority", "High");
                message.addHeader("Importance", "High");

                String safeName = (fullName != null && !fullName.isBlank())
                        ? org.springframework.web.util.HtmlUtils.htmlEscape(fullName)
                        : "Quý khách";
                String html = String.format("""
                    <!doctype html>
                    <html lang="vi">
                    <head><meta charset="utf-8" /></head>
                    <body style="margin: 0; padding: 20px; font-family: sans-serif; background-color: #fafaf9; color: #1c1917;">
                        <div style="max-width: 560px; margin: 0 auto; background: #fff; padding: 32px; border-radius: 12px; border: 1px solid #fecaca;">
                            <h2 style="color: #b91c1c; margin-top: 0;">Cảnh báo đăng nhập bất thường</h2>
                            <p>Kính chào <strong>%s</strong>,</p>
                            <p>Hệ thống BanquetHub vừa ghi nhận <strong>%d lần nhập sai mật khẩu liên tiếp</strong> vào tài khoản của bạn lúc <strong>%s</strong>.</p>
                            <div style="background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px; padding: 16px; margin: 20px 0; font-size: 14px;">
                                Để bảo vệ tài khoản, chức năng đăng nhập đã được tạm khóa trong <strong>%d phút</strong> (mở lại lúc <strong>%s</strong>).
                            </div>
                            <p style="font-size: 13px; color: #57534e;">Nếu không phải bạn thực hiện, vui lòng sử dụng chức năng <strong>Quên mật khẩu</strong> để đặt lại mật khẩu mới ngay lập tức.</p>
                        </div>
                    </body>
                    </html>
                    """, safeName, attempts, nowStr, LOGIN_LOCK_MINUTES, unlockStr);

                helper.setText(html, true);
                mailSender.send(message);
                log.info("Đã gửi email cảnh báo đăng nhập sai quá giới hạn tới [{}]", toEmail);
            } catch (Exception ex) {
                log.error("Lỗi khi gửi email cảnh báo đăng nhập sai tới [{}]: {}", toEmail, ex.getMessage(), ex);
            }
        });
    }

    private User validateActiveResetOtp(String rawEmail, String rawCode) {
        String normalizedEmail = rawEmail.trim().toLowerCase();
        User user = userRepository.findByEmailIgnoreCase(normalizedEmail)
                .orElseThrow(() -> new ResourceNotFoundException(SecurityMessage.EMAIL_NOT_REGISTERED.getText()));

        if (!user.isActive()) {
            throw new BadCredentialsException(SecurityMessage.ACCOUNT_LOCKED_RESET.getText());
        }

        String trimmedCode = rawCode != null ? rawCode.trim() : "";
        String storedCode = user.getVerificationCode();
        if (storedCode == null || !java.security.MessageDigest.isEqual(
                storedCode.getBytes(java.nio.charset.StandardCharsets.UTF_8),
                trimmedCode.getBytes(java.nio.charset.StandardCharsets.UTF_8)
        )) {
            throw new BadCredentialsException(SecurityMessage.OTP_INCORRECT.getText());
        }

        if (user.getVerificationExpiresAt() != null
                && java.time.OffsetDateTime.now(VN_ZONE).isAfter(user.getVerificationExpiresAt())) {
            throw new BadCredentialsException(SecurityMessage.OTP_EXPIRED.getText());
        }

        return user;
    }

    private void validateStrictRegistrationPassword(String rawPassword) {
        if (rawPassword == null
                || rawPassword.trim().length() < 6
                || rawPassword.length() > 100
                || !rawPassword.equals(rawPassword.trim())) {
            throw new BusinessValidationException("Mật khẩu phải từ 6 đến 100 ký tự và không chứa khoảng trắng ở đầu hoặc cuối.");
        }
    }
}
