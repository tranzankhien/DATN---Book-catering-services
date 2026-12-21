package com.banquethub.modules.payments.config;

import com.banquethub.common.exception.BusinessValidationException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;

@Component
public class SePayConfig {
    @Value("${SEPAY_CHECKOUT_URL:https://pay-sandbox.sepay.vn/v1/checkout/init}")
    public String checkoutUrl;

    @Value("${SEPAY_API_URL:https://pgapi-sandbox.sepay.vn}")
    public String apiUrl;

    @Value("${SEPAY_MERCHANT_ID:}") public String merchantId;
    @Value("${SEPAY_SECRET_KEY:}") public String secretKey;
    @Value("${SEPAY_IPN_SECRET:}") public String ipnSecret;
    @Value("${SEPAY_RETURN_URL:${APP_FRONTEND_URL:http://localhost:5173}/payment/result}") public String returnUrl = "http://localhost:5173/payment/result";
    @Value("${SEPAY_MIN_REMAINING_SECONDS:120}") public long minRemainingSeconds = 120L;
    @Value("${SEPAY_MAX_AMOUNT:1000000000}") public BigDecimal maxAmount = new BigDecimal("1000000000");
    @Value("${app.email.website-url:http://localhost:5173}") public String websiteUrl = "http://localhost:5173";
    @Value("${app.cors.allowed-origins:http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174}") public String corsAllowedOrigins = "http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174";
    @Value("${SEPAY_ALLOWED_RETURN_ORIGINS:}") public String allowedReturnOrigins = "";
    @Value("${app.payment.sandbox-simulation-enabled:${SEPAY_SANDBOX_SIMULATION_ENABLED:false}}")
    public boolean sandboxSimulationEnabled = false;

    public boolean isSandboxSimulationAllowed() {
        return sandboxSimulationEnabled
                && checkoutUrl != null
                && checkoutUrl.toLowerCase(java.util.Locale.ROOT).contains("sandbox");
    }

    public boolean isConfigured() {
        return !merchantId.isBlank() && !secretKey.isBlank() && !ipnSecret.isBlank();
    }

    public void requireConfigured() {
        if (!isConfigured())
            throw new BusinessValidationException("SePay Sandbox chưa được cấu hình đầy đủ.");
    }

    public void validateAmount(BigDecimal amount) {
        if (amount.signum() <= 0 || amount.compareTo(maxAmount) > 0 || amount.stripTrailingZeros().scale() > 0)
            throw new BusinessValidationException("Tổng tiền phải là số nguyên VND dương trong hạn mức thanh toán.");
    }
}
