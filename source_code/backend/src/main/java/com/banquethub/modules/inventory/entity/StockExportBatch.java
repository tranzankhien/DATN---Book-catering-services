package com.banquethub.modules.inventory.entity;

import com.banquethub.modules.users.entity.User;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "stock_export_batches")
public class StockExportBatch {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id", nullable = false)
    private StockExportRequest request;

    @Column(name = "batch_no", nullable = false)
    private Integer batchNo;

    @Column(name = "handed_over_to", nullable = false, length = 150)
    private String handedOverTo;

    @Column(name = "note", length = 500)
    private String note;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "issued_by")
    private User issuedBy;

    @Column(name = "issued_by_name", nullable = false, length = 150)
    private String issuedByName;

    @Column(name = "issued_at", nullable = false)
    private OffsetDateTime issuedAt;

    @OneToMany(mappedBy = "batch", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<StockExportBatchItem> items = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        if (issuedAt == null) {
            issuedAt = OffsetDateTime.now(VN_ZONE);
        }
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public StockExportRequest getRequest() { return request; }
    public void setRequest(StockExportRequest request) { this.request = request; }

    public Integer getBatchNo() { return batchNo; }
    public void setBatchNo(Integer batchNo) { this.batchNo = batchNo; }

    public String getHandedOverTo() { return handedOverTo; }
    public void setHandedOverTo(String handedOverTo) { this.handedOverTo = handedOverTo; }

    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }

    public User getIssuedBy() { return issuedBy; }
    public void setIssuedBy(User issuedBy) { this.issuedBy = issuedBy; }

    public String getIssuedByName() { return issuedByName; }
    public void setIssuedByName(String issuedByName) { this.issuedByName = issuedByName; }

    public OffsetDateTime getIssuedAt() { return issuedAt; }
    public void setIssuedAt(OffsetDateTime issuedAt) { this.issuedAt = issuedAt; }

    public List<StockExportBatchItem> getItems() { return items; }
    public void setItems(List<StockExportBatchItem> items) { this.items = items; }
}
