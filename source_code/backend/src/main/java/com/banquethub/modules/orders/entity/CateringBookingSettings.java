package com.banquethub.modules.orders.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "catering_booking_settings")
public class CateringBookingSettings {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    private Long id = 1L;

    @Column(name = "daily_limit_enabled", nullable = false)
    private boolean dailyLimitEnabled = true;

    @Column(name = "max_orders_per_day", nullable = false)
    private Integer maxOrdersPerDay = 15;

    @Column(name = "slot_limit_enabled", nullable = false)
    private boolean slotLimitEnabled = true;

    @Column(name = "max_orders_per_slot", nullable = false)
    private Integer maxOrdersPerSlot = 6;

    @Column(name = "counted_statuses", nullable = false, length = 200)
    private String countedStatuses = "PENDING_PAYMENT,PAID,PREPARING";

    @Column(name = "service_hours_enabled", nullable = false)
    private boolean serviceHoursEnabled = true;

    @Column(name = "service_start_time", nullable = false)
    private LocalTime serviceStartTime = LocalTime.of(7, 30);

    @Column(name = "service_end_time", nullable = false)
    private LocalTime serviceEndTime = LocalTime.of(21, 30);

    @Column(name = "service_slots_json", nullable = false, columnDefinition = "TEXT")
    private String serviceSlotsJson = "[]";

    @Column(name = "min_lead_time_hours", nullable = false)
    private Integer minLeadTimeHours = 24;

    @Column(name = "max_advance_booking_days", nullable = false)
    private Integer maxAdvanceBookingDays = 90;

    @Column(name = "table10_portion_increase_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal table10PortionIncreasePercent = new BigDecimal("60.00");

    @Column(name = "table10_price_increase_percent", nullable = false, precision = 5, scale = 2)
    private BigDecimal table10PriceIncreasePercent = new BigDecimal("60.00");

    @Column(name = "updated_by", length = 120)
    private String updatedBy;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        if (this.id == null) {
            this.id = 1L;
        }
        this.updatedAt = OffsetDateTime.now(VN_ZONE);
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = OffsetDateTime.now(VN_ZONE);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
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

    public String getCountedStatuses() {
        return countedStatuses;
    }

    public void setCountedStatuses(String countedStatuses) {
        this.countedStatuses = countedStatuses;
    }

    public boolean isServiceHoursEnabled() {
        return serviceHoursEnabled;
    }

    public void setServiceHoursEnabled(boolean serviceHoursEnabled) {
        this.serviceHoursEnabled = serviceHoursEnabled;
    }

    public LocalTime getServiceStartTime() {
        return serviceStartTime;
    }

    public void setServiceStartTime(LocalTime serviceStartTime) {
        this.serviceStartTime = serviceStartTime;
    }

    public LocalTime getServiceEndTime() {
        return serviceEndTime;
    }

    public void setServiceEndTime(LocalTime serviceEndTime) {
        this.serviceEndTime = serviceEndTime;
    }

    public String getServiceSlotsJson() {
        return serviceSlotsJson;
    }

    public void setServiceSlotsJson(String serviceSlotsJson) {
        this.serviceSlotsJson = serviceSlotsJson;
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

    public String getUpdatedBy() {
        return updatedBy;
    }

    public void setUpdatedBy(String updatedBy) {
        this.updatedBy = updatedBy;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(OffsetDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
