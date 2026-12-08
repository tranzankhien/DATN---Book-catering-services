package com.banquethub.modules.orders.dto;

import java.util.List;

public class PublicBookingSettingsDto {

    private boolean serviceHoursEnabled;
    private String serviceStartTime;
    private String serviceEndTime;
    private List<ServiceSlotDto> serviceSlots;
    private Integer minLeadTimeHours;
    private Integer maxAdvanceBookingDays;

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
}
