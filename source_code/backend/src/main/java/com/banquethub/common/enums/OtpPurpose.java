package com.banquethub.common.enums;

public enum OtpPurpose {
    CHANGE_PASSWORD(
            "CHG:",
            15,
            6,
            "[BanquetHub] Xác thực đổi mật khẩu Quản trị viên - OTP: %s (Lúc %s)",
            "BanquetHub - Xác thực đổi mật khẩu Quản trị viên"
    );

    private final String prefix;
    private final int expiryMinutes;
    private final int codeLength;
    private final String emailSubjectTemplate;
    private final String emailTitle;

    OtpPurpose(
            String prefix,
            int expiryMinutes,
            int codeLength,
            String emailSubjectTemplate,
            String emailTitle
    ) {
        this.prefix = prefix;
        this.expiryMinutes = expiryMinutes;
        this.codeLength = codeLength;
        this.emailSubjectTemplate = emailSubjectTemplate;
        this.emailTitle = emailTitle;
    }

    public String getPrefix() {
        return prefix;
    }

    public int getExpiryMinutes() {
        return expiryMinutes;
    }

    public int getCodeLength() {
        return codeLength;
    }

    public String getEmailTitle() {
        return emailTitle;
    }

    public String formatEmailSubject(String code, String timeStr) {
        return String.format(emailSubjectTemplate, code, timeStr);
    }

    public String formatStoredCode(String code) {
        return prefix + code;
    }

    public boolean matchesPrefix(String storedCode) {
        return storedCode != null && storedCode.startsWith(prefix);
    }
}
