package com.banquethub.modules.catalog.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.time.ZoneId;

@Entity
@Table(name = "dish_price_histories")
public class DishPriceHistory {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "dish_id", nullable = false)
    private Dish dish;

    @Column(name = "old_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal oldPrice;

    @Column(name = "new_price", nullable = false, precision = 15, scale = 2)
    private BigDecimal newPrice;

    @Column(name = "price_table_10_old", precision = 15, scale = 2)
    private BigDecimal priceTable10Old;

    @Column(name = "price_table_10_new", precision = 15, scale = 2)
    private BigDecimal priceTable10New;

    @Column(name = "estimated_cost_at_change", precision = 15, scale = 2)
    private BigDecimal estimatedCostAtChange;

    @Column(name = "reason", length = 500)
    private String reason;

    @Column(name = "changed_by_id")
    private Long changedById;

    @Column(name = "changed_by_name", nullable = false, length = 150)
    private String changedByName = "ADMIN";

    @Column(name = "changed_at", nullable = false)
    private OffsetDateTime changedAt;

    @PrePersist
    public void prePersist() {
        if (this.changedAt == null) {
            this.changedAt = OffsetDateTime.now(VN_ZONE);
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Dish getDish() { return dish; }
    public void setDish(Dish dish) { this.dish = dish; }
    public BigDecimal getOldPrice() { return oldPrice; }
    public void setOldPrice(BigDecimal oldPrice) { this.oldPrice = oldPrice; }
    public BigDecimal getNewPrice() { return newPrice; }
    public void setNewPrice(BigDecimal newPrice) { this.newPrice = newPrice; }
    public BigDecimal getPriceTable10Old() { return priceTable10Old; }
    public void setPriceTable10Old(BigDecimal priceTable10Old) { this.priceTable10Old = priceTable10Old; }
    public BigDecimal getPriceTable10New() { return priceTable10New; }
    public void setPriceTable10New(BigDecimal priceTable10New) { this.priceTable10New = priceTable10New; }
    public BigDecimal getEstimatedCostAtChange() { return estimatedCostAtChange; }
    public void setEstimatedCostAtChange(BigDecimal estimatedCostAtChange) { this.estimatedCostAtChange = estimatedCostAtChange; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public Long getChangedById() { return changedById; }
    public void setChangedById(Long changedById) { this.changedById = changedById; }
    public String getChangedByName() { return changedByName; }
    public void setChangedByName(String changedByName) { this.changedByName = changedByName; }
    public OffsetDateTime getChangedAt() { return changedAt; }
    public void setChangedAt(OffsetDateTime changedAt) { this.changedAt = changedAt; }
}
