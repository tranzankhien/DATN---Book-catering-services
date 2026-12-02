package com.banquethub.modules.vouchers.dto;

import com.banquethub.modules.vouchers.entity.DiscountType;

import java.math.BigDecimal;
import java.time.OffsetDateTime;

public class CustomerVoucherDto {

    private Long id;
    private String code;
    private String name;
    private String description;
    private DiscountType discountType;
    private BigDecimal discountValue;
    private BigDecimal maxDiscountAmount;
    private BigDecimal minOrderAmount;
    private OffsetDateTime startDate;
    private OffsetDateTime endDate;
    private Integer usageLimit;
    private Integer usedCount;
    private Integer limitPerUser;
    private long usedByCurrentUser;
    private Integer remainingForCurrentUser;
    private Integer remainingGlobalQuota;
    private boolean usable;
    private BigDecimal estimatedDiscount = BigDecimal.ZERO;
    private String ineligibleReason;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public DiscountType getDiscountType() { return discountType; }
    public void setDiscountType(DiscountType discountType) { this.discountType = discountType; }

    public BigDecimal getDiscountValue() { return discountValue; }
    public void setDiscountValue(BigDecimal discountValue) { this.discountValue = discountValue; }

    public BigDecimal getMaxDiscountAmount() { return maxDiscountAmount; }
    public void setMaxDiscountAmount(BigDecimal maxDiscountAmount) { this.maxDiscountAmount = maxDiscountAmount; }

    public BigDecimal getMinOrderAmount() { return minOrderAmount; }
    public void setMinOrderAmount(BigDecimal minOrderAmount) { this.minOrderAmount = minOrderAmount; }

    public OffsetDateTime getStartDate() { return startDate; }
    public void setStartDate(OffsetDateTime startDate) { this.startDate = startDate; }

    public OffsetDateTime getEndDate() { return endDate; }
    public void setEndDate(OffsetDateTime endDate) { this.endDate = endDate; }

    public Integer getUsageLimit() { return usageLimit; }
    public void setUsageLimit(Integer usageLimit) { this.usageLimit = usageLimit; }

    public Integer getUsedCount() { return usedCount; }
    public void setUsedCount(Integer usedCount) { this.usedCount = usedCount; }

    public Integer getLimitPerUser() { return limitPerUser; }
    public void setLimitPerUser(Integer limitPerUser) { this.limitPerUser = limitPerUser; }

    public long getUsedByCurrentUser() { return usedByCurrentUser; }
    public void setUsedByCurrentUser(long usedByCurrentUser) { this.usedByCurrentUser = usedByCurrentUser; }

    public Integer getRemainingForCurrentUser() { return remainingForCurrentUser; }
    public void setRemainingForCurrentUser(Integer remainingForCurrentUser) { this.remainingForCurrentUser = remainingForCurrentUser; }

    public Integer getRemainingGlobalQuota() { return remainingGlobalQuota; }
    public void setRemainingGlobalQuota(Integer remainingGlobalQuota) { this.remainingGlobalQuota = remainingGlobalQuota; }

    public boolean isUsable() { return usable; }
    public void setUsable(boolean usable) { this.usable = usable; }

    public BigDecimal getEstimatedDiscount() { return estimatedDiscount; }
    public void setEstimatedDiscount(BigDecimal estimatedDiscount) { this.estimatedDiscount = estimatedDiscount; }

    public String getIneligibleReason() { return ineligibleReason; }
    public void setIneligibleReason(String ineligibleReason) { this.ineligibleReason = ineligibleReason; }
}
