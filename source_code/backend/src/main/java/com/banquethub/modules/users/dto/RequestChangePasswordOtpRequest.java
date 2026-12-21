package com.banquethub.modules.users.dto;

import jakarta.validation.constraints.NotBlank;

public class RequestChangePasswordOtpRequest {

    @NotBlank(message = "Mật khẩu hiện tại không được để trống")
    private String currentPassword;

    public RequestChangePasswordOtpRequest() {
    }

    public RequestChangePasswordOtpRequest(String currentPassword) {
        this.currentPassword = currentPassword;
    }

    public String getCurrentPassword() {
        return currentPassword;
    }

    public void setCurrentPassword(String currentPassword) {
        this.currentPassword = currentPassword;
    }
}
