package com.banquethub.modules.orders.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class ServiceSlotDto {

    @NotBlank(message = "Mã ca phục vụ không được để trống")
    @Size(max = 30, message = "Mã ca phục vụ không được vượt quá 30 ký tự")
    private String code;

    @NotBlank(message = "Tên ca phục vụ không được để trống")
    @Size(max = 80, message = "Tên ca phục vụ không được vượt quá 80 ký tự")
    private String name;

    @NotBlank(message = "Giờ bắt đầu ca không được để trống")
    @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Giờ bắt đầu ca phải theo định dạng HH:mm")
    private String startTime;

    @NotBlank(message = "Giờ kết thúc ca không được để trống")
    @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Giờ kết thúc ca phải theo định dạng HH:mm")
    private String endTime;

    private boolean enabled = true;

    public ServiceSlotDto() {}

    public ServiceSlotDto(String code, String name, String startTime, String endTime, boolean enabled) {
        this.code = code;
        this.name = name;
        this.startTime = startTime;
        this.endTime = endTime;
        this.enabled = enabled;
    }

    public String getCode() {
        return code;
    }

    public void setCode(String code) {
        this.code = code;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getStartTime() {
        return startTime;
    }

    public void setStartTime(String startTime) {
        this.startTime = startTime;
    }

    public String getEndTime() {
        return endTime;
    }

    public void setEndTime(String endTime) {
        this.endTime = endTime;
    }

    public boolean isEnabled() {
        return enabled;
    }

    public void setEnabled(boolean enabled) {
        this.enabled = enabled;
    }
}
