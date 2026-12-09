package com.banquethub.modules.orders.dto;

import java.math.BigDecimal;
import java.util.List;

public class PublicBookingSettingsDto {

    private boolean serviceHoursEnabled;
    private String serviceStartTime;
    private String serviceEndTime;
    private List<ServiceSlotDto> serviceSlots;
    private Integer minLeadTimeHours;
    private Integer maxAdvanceBookingDays;
    private BigDecimal table10PortionIncreasePercent;
    private BigDecimal table10PriceIncreasePercent;

    public boolean isServiceHoursEnabled() {
        return serviceHoursEnabled;
    }

    public void setServiceHoursEnabled(boolean serviceHoursEnabled) {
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
