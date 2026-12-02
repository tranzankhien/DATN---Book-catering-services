package com.banquethub.modules.inventory.entity;

import com.banquethub.modules.catalog.entity.Ingredient;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "stock_export_request_items")
public class StockExportRequestItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private StockExportRequest request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "ingredient_id", nullable = false)
    private Ingredient ingredient;

    @Column(name = "unit", nullable = false, length = 30)
    private String unit;

    @Column(name = "requested_quantity", nullable = false, precision = 12, scale = 3)
    private BigDecimal requestedQuantity;

    @Column(name = "issued_quantity", nullable = false, precision = 12, scale = 3)
    private BigDecimal issuedQuantity = BigDecimal.ZERO;

    @Column(name = "note", length = 300)
    private String note;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public StockExportRequest getRequest() { return request; }
    public void setRequest(StockExportRequest request) { this.request = request; }

    public Ingredient getIngredient() { return ingredient; }
    public void setIngredient(Ingredient ingredient) { this.ingredient = ingredient; }

    public String getUnit() { return unit; }
    public void setUnit(String unit) { this.unit = unit; }

    public BigDecimal getRequestedQuantity() { return requestedQuantity; }
    public void setRequestedQuantity(BigDecimal requestedQuantity) { this.requestedQuantity = requestedQuantity; }

    public BigDecimal getIssuedQuantity() { return issuedQuantity; }
    public void setIssuedQuantity(BigDecimal issuedQuantity) { this.issuedQuantity = issuedQuantity; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
}
