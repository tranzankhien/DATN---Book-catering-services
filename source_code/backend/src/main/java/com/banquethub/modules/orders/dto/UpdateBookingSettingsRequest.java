package com.banquethub.modules.orders.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.math.BigDecimal;
import java.util.List;

public class UpdateBookingSettingsRequest {

    @NotNull(message = "Trạng thái bật/tắt giới hạn theo ngày không được để trống")
    private Boolean dailyLimitEnabled;

    @NotNull(message = "Số đơn tối đa trong ngày không được để trống")
    @Min(value = 1, message = "Số đơn tối đa trong ngày phải từ 1 trở lên")
    @Max(value = 500, message = "Số đơn tối đa trong ngày không được vượt quá 500")
    private Integer maxOrdersPerDay;

    @NotNull(message = "Trạng thái bật/tắt giới hạn theo ca không được để trống")
    private Boolean slotLimitEnabled;

    @NotNull(message = "Số đơn tối đa mỗi ca không được để trống")
    @Min(value = 1, message = "Số đơn tối đa mỗi ca phải từ 1 trở lên")
    @Max(value = 500, message = "Số đơn tối đa mỗi ca không được vượt quá 500")
    private Integer maxOrdersPerSlot;

    @NotEmpty(message = "Phải chọn ít nhất 1 trạng thái đơn tính vào hạn mức")
    private List<String> countedStatuses;

    @NotNull(message = "Trạng thái bật/tắt giới hạn khung giờ phục vụ không được để trống")
    private Boolean serviceHoursEnabled;

    @NotBlank(message = "Giờ bắt đầu nhận tiệc không được để trống")
    @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Giờ bắt đầu nhận tiệc phải đúng định dạng HH:mm")
    private String serviceStartTime;

    @NotBlank(message = "Giờ kết thúc nhận tiệc không được để trống")
    @Pattern(regexp = "^([01]\\d|2[0-3]):[0-5]\\d$", message = "Giờ kết thúc nhận tiệc phải đúng định dạng HH:mm")
    private String serviceEndTime;

    @Valid
    @NotEmpty(message = "Danh sách ca phục vụ không được để trống")
    private List<ServiceSlotDto> serviceSlots;

    @NotNull(message = "Thời gian đặt trước tối thiểu (giờ) không được để trống")
    @Min(value = 24, message = "Thời gian đặt trước tối thiểu phải từ 24 giờ trở lên")
    @Max(value = 720, message = "Thời gian đặt trước tối thiểu không được vượt quá 720 giờ (30 ngày)")
    private Integer minLeadTimeHours;

    @Min(value = 7, message = "Số ngày cho phép đặt trước tối đa phải từ 7 ngày trở lên")
    @Max(value = 365, message = "Số ngày cho phép đặt trước tối đa không được vượt quá 365 ngày")
    private Integer maxAdvanceBookingDays;

    @DecimalMin(value = "0", message = "Tỷ lệ tăng định lượng bàn 10 người không được âm")
    @DecimalMax(value = "200", message = "Tỷ lệ tăng định lượng bàn 10 người không được vượt quá 200%")
    private BigDecimal table10PortionIncreasePercent;

    @DecimalMin(value = "0", message = "Tỷ lệ tăng giá bàn 10 người không được âm")
    @DecimalMax(value = "200", message = "Tỷ lệ tăng giá bàn 10 người không được vượt quá 200%")
    private BigDecimal table10PriceIncreasePercent;

    public Boolean getDailyLimitEnabled() {
        return dailyLimitEnabled;
    }

    public void setDailyLimitEnabled(Boolean dailyLimitEnabled) {
        this.dailyLimitEnabled = dailyLimitEnabled;
    }

    public Integer getMaxOrdersPerDay() {
        return maxOrdersPerDay;
    }

    public void setMaxOrdersPerDay(Integer maxOrdersPerDay) {
        this.maxOrdersPerDay = maxOrdersPerDay;
    }

    public Boolean getSlotLimitEnabled() {
        return slotLimitEnabled;
    }

    public void setSlotLimitEnabled(Boolean slotLimitEnabled) {
        this.slotLimitEnabled = slotLimitEnabled;
    }

    public Integer getMaxOrdersPerSlot() {
        return maxOrdersPerSlot;
    }

    public void setMaxOrdersPerSlot(Integer maxOrdersPerSlot) {
        this.maxOrdersPerSlot = maxOrdersPerSlot;
    }

    public List<String> getCountedStatuses() {
        return countedStatuses;
    }

    public void setCountedStatuses(List<String> countedStatuses) {
        this.countedStatuses = countedStatuses;
    }

    public Boolean getServiceHoursEnabled() {
        return serviceHoursEnabled;
    }

    public void setServiceHoursEnabled(Boolean serviceHoursEnabled) {
        this.serviceHoursEnabled = serviceHoursEnabled;
    }

    public String getServiceStartTime() {
        return serviceStartTime;
    }

    public void setServiceStartTime(String serviceStartTime) {
        this.serviceStartTime = serviceStartTime;
    }

    public String getServiceEndTime() {
        return serviceEndTime;
    }

    public void setServiceEndTime(String serviceEndTime) {
        this.serviceEndTime = serviceEndTime;
    }

    public List<ServiceSlotDto> getServiceSlots() {
        return serviceSlots;
    }

    public void setServiceSlots(List<ServiceSlotDto> serviceSlots) {
        this.serviceSlots = serviceSlots;
    }

    public Integer getMinLeadTimeHours() {
        return minLeadTimeHours;
    }

    public void setMinLeadTimeHours(Integer minLeadTimeHours) {
        this.minLeadTimeHours = minLeadTimeHours;
    }

    public Integer getMaxAdvanceBookingDays() {
        return maxAdvanceBookingDays;
    }

    public void setMaxAdvanceBookingDays(Integer maxAdvanceBookingDays) {
        this.maxAdvanceBookingDays = maxAdvanceBookingDays;
    }

    public BigDecimal getTable10PortionIncreasePercent() {
        return table10PortionIncreasePercent;
    }

    public void setTable10PortionIncreasePercent(BigDecimal table10PortionIncreasePercent) {
        this.table10PortionIncreasePercent = table10PortionIncreasePercent;
    }

    public BigDecimal getTable10PriceIncreasePercent() {
        return table10PriceIncreasePercent;
    }

    public void setTable10PriceIncreasePercent(BigDecimal table10PriceIncreasePercent) {
        this.table10PriceIncreasePercent = table10PriceIncreasePercent;
    }
}
