package com.banquethub.modules.users.dto;

public record ChangePasswordOtpResponse(
        String email,
        int expiresInMinutes
) {
}
