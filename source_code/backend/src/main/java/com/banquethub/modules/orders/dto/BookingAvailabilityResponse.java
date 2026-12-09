package com.banquethub.modules.orders.dto;

import java.time.LocalDate;
import java.util.List;

public class BookingAvailabilityResponse {

    private LocalDate date;
    private boolean dailyLimitEnabled;
    private Integer maxOrdersPerDay;
    private long dailyBookedCount;
    private long dailyRemainingCount;
    private boolean dateFull;

    private boolean slotLimitEnabled;
    private Integer maxOrdersPerSlot;

    private boolean serviceHoursEnabled;
    private String serviceStartTime;
    private String serviceEndTime;
    private Integer minLeadTimeHours;
    private Integer maxAdvanceBookingDays;

    private List<SlotAvailabilityDto> slots;

    public static class SlotAvailabilityDto {
        private String code;
        private String name;
        private String startTime;
        private String endTime;
        private boolean enabled;
        private long bookedCount;
        private Integer maxCount;
        private long remainingCount;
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

        public long getBookedCount() {
            return bookedCount;
        }

        public void setBookedCount(long bookedCount) {
            this.bookedCount = bookedCount;
        }

        public Integer getMaxCount() {
            return maxCount;
        }

        public void setMaxCount(Integer maxCount) {
            this.maxCount = maxCount;
        }

        public long getRemainingCount() {
            return remainingCount;
        }

        public void setRemainingCount(long remainingCount) {
            this.remainingCount = remainingCount;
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

    public boolean isDailyLimitEnabled() {
        return dailyLimitEnabled;
    }

    public void setDailyLimitEnabled(boolean dailyLimitEnabled) {
        this.dailyLimitEnabled = dailyLimitEnabled;
    }

    public Integer getMaxOrdersPerDay() {
        return maxOrdersPerDay;
    }

    public void setMaxOrdersPerDay(Integer maxOrdersPerDay) {
        this.maxOrdersPerDay = maxOrdersPerDay;
    }

    public long getDailyBookedCount() {
        return dailyBookedCount;
    }

    public void setDailyBookedCount(long dailyBookedCount) {
        this.dailyBookedCount = dailyBookedCount;
    }

    public long getDailyRemainingCount() {
        return dailyRemainingCount;
    }

    public void setDailyRemainingCount(long dailyRemainingCount) {
        this.dailyRemainingCount = dailyRemainingCount;
    }

    public boolean isDateFull() {
        return dateFull;
    }

    public void setDateFull(boolean dateFull) {
        this.dateFull = dateFull;
    }

    public boolean isSlotLimitEnabled() {
        return slotLimitEnabled;
    }

    public void setSlotLimitEnabled(boolean slotLimitEnabled) {
        this.slotLimitEnabled = slotLimitEnabled;
    }

    public Integer getMaxOrdersPerSlot() {
        return maxOrdersPerSlot;
    }

    public void setMaxOrdersPerSlot(Integer maxOrdersPerSlot) {
        this.maxOrdersPerSlot = maxOrdersPerSlot;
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

    public List<SlotAvailabilityDto> getSlots() {
        return slots;
    }

    public void setSlots(List<SlotAvailabilityDto> slots) {
        this.slots = slots;
    }
}
