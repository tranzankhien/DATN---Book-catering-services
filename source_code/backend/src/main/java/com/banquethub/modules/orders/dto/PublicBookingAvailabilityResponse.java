package com.banquethub.modules.orders.dto;

import java.time.LocalDate;
import java.util.List;

public class PublicBookingAvailabilityResponse {

    private LocalDate date;
    private boolean dateFull;
    private boolean serviceHoursEnabled;
    private String serviceStartTime;
    private String serviceEndTime;
    private Integer minLeadTimeHours;
    private Integer maxAdvanceBookingDays;
    private List<PublicSlotAvailabilityDto> slots;

    public static class PublicSlotAvailabilityDto {
        private String code;
        private String name;
        private String startTime;
        private String endTime;
        private boolean enabled;
        private boolean full;
        private String message;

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

        public boolean isFull() {
            return full;
        }

        public void setFull(boolean full) {
            this.full = full;
        }

        public String getMessage() {
            return message;
        }

        public void setMessage(String message) {
            this.message = message;
        }
    }

    public LocalDate getDate() {
        return date;
    }

    public void setDate(LocalDate date) {
        this.date = date;
    }

    public boolean isDateFull() {
        return dateFull;
    }

    public void setDateFull(boolean dateFull) {
        this.dateFull = dateFull;
    }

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

    public List<PublicSlotAvailabilityDto> getSlots() {
        return slots;
    }

    public void setSlots(List<PublicSlotAvailabilityDto> slots) {
        this.slots = slots;
    }
}
