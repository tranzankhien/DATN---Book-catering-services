package com.banquethub.modules.inventory.entity;

import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.users.entity.User;
import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "stock_export_requests")
public class StockExportRequest {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "code", nullable = false, unique = true, length = 30)
    private String code;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id")
    private Order order;

    @Column(name = "order_code_snapshot", length = 40)
    private String orderCodeSnapshot;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "recipient_user_id")
    private User recipientUser;

    @Column(name = "recipient_name", nullable = false, length = 150)
    private String recipientName;

    @Column(name = "recipient_role", length = 100)
    private String recipientRole;

    @Column(name = "purpose", nullable = false, length = 500)
    private String purpose;

    @Column(name = "needed_at", nullable = false)
    private OffsetDateTime neededAt;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 30)
    private StockExportRequestStatus status = StockExportRequestStatus.PENDING;

    @Column(name = "export_batch_count", nullable = false)
    private Integer exportBatchCount = 0;

    @Column(name = "admin_fulfillment_note", length = 1000)
    private String adminFulfillmentNote;

    @Column(name = "shortage_reason", length = 1000)
    private String shortageReason;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "requested_by")
    private User requestedBy;

    @Column(name = "requested_by_name", nullable = false, length = 150)
    private String requestedByName;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "completed_by")
    private User completedBy;

    @Column(name = "completed_by_name", length = 150)
    private String completedByName;

    @Column(name = "completed_at")
    private OffsetDateTime completedAt;

    @Column(name = "employee_confirmed_status", length = 30)
    private String employeeConfirmedStatus;

    @Column(name = "employee_confirm_note", length = 1000)
    private String employeeConfirmNote;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "employee_confirmed_by")
    private User employeeConfirmedBy;

    @Column(name = "employee_confirmed_by_name", length = 150)
    private String employeeConfirmedByName;

    @Column(name = "employee_confirmed_at")
    private OffsetDateTime employeeConfirmedAt;

    @Column(name = "rejected_reason", length = 500)
    private String rejectedReason;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    private List<StockExportRequestItem> items = new ArrayList<>();

    @OneToMany(mappedBy = "request", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("batchNo ASC")
    private List<StockExportBatch> batches = new ArrayList<>();

    @PrePersist
    public void prePersist() {
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        if (createdAt == null) createdAt = now;
        updatedAt = now;
    }

    @PreUpdate
    public void preUpdate() {
        updatedAt = OffsetDateTime.now(VN_ZONE);
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public Order getOrder() { return order; }
    public void setOrder(Order order) { this.order = order; }

    public String getOrderCodeSnapshot() { return orderCodeSnapshot; }
    public void setOrderCodeSnapshot(String orderCodeSnapshot) { this.orderCodeSnapshot = orderCodeSnapshot; }

    public User getRecipientUser() { return recipientUser; }
    public void setRecipientUser(User recipientUser) { this.recipientUser = recipientUser; }

    public String getRecipientName() { return recipientName; }
    public void setRecipientName(String recipientName) { this.recipientName = recipientName; }

    public String getRecipientRole() { return recipientRole; }
    public void setRecipientRole(String recipientRole) { this.recipientRole = recipientRole; }

    public String getPurpose() { return purpose; }
    public void setPurpose(String purpose) { this.purpose = purpose; }

    public OffsetDateTime getNeededAt() { return neededAt; }
    public void setNeededAt(OffsetDateTime neededAt) { this.neededAt = neededAt; }

    public StockExportRequestStatus getStatus() { return status; }
    public void setStatus(StockExportRequestStatus status) { this.status = status; }

    public Integer getExportBatchCount() { return exportBatchCount; }
    public void setExportBatchCount(Integer exportBatchCount) { this.exportBatchCount = exportBatchCount; }

    public String getAdminFulfillmentNote() { return adminFulfillmentNote; }
    public void setAdminFulfillmentNote(String adminFulfillmentNote) { this.adminFulfillmentNote = adminFulfillmentNote; }

    public String getShortageReason() { return shortageReason; }
    public void setShortageReason(String shortageReason) { this.shortageReason = shortageReason; }

    public User getRequestedBy() { return requestedBy; }
    public void setRequestedBy(User requestedBy) { this.requestedBy = requestedBy; }

    public String getRequestedByName() { return requestedByName; }
    public void setRequestedByName(String requestedByName) { this.requestedByName = requestedByName; }

    public User getCompletedBy() { return completedBy; }
    public void setCompletedBy(User completedBy) { this.completedBy = completedBy; }

    public String getCompletedByName() { return completedByName; }
    public void setCompletedByName(String completedByName) { this.completedByName = completedByName; }

    public OffsetDateTime getCompletedAt() { return completedAt; }
    public void setCompletedAt(OffsetDateTime completedAt) { this.completedAt = completedAt; }

    public String getEmployeeConfirmedStatus() { return employeeConfirmedStatus; }
    public void setEmployeeConfirmedStatus(String employeeConfirmedStatus) { this.employeeConfirmedStatus = employeeConfirmedStatus; }

    public String getEmployeeConfirmNote() { return employeeConfirmNote; }
    public void setEmployeeConfirmNote(String employeeConfirmNote) { this.employeeConfirmNote = employeeConfirmNote; }

    public User getEmployeeConfirmedBy() { return employeeConfirmedBy; }
    public void setEmployeeConfirmedBy(User employeeConfirmedBy) { this.employeeConfirmedBy = employeeConfirmedBy; }

    public String getEmployeeConfirmedByName() { return employeeConfirmedByName; }
    public void setEmployeeConfirmedByName(String employeeConfirmedByName) { this.employeeConfirmedByName = employeeConfirmedByName; }

    public OffsetDateTime getEmployeeConfirmedAt() { return employeeConfirmedAt; }
    public void setEmployeeConfirmedAt(OffsetDateTime employeeConfirmedAt) { this.employeeConfirmedAt = employeeConfirmedAt; }

    public String getRejectedReason() { return rejectedReason; }
    public void setRejectedReason(String rejectedReason) { this.rejectedReason = rejectedReason; }

    public OffsetDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(OffsetDateTime createdAt) { this.createdAt = createdAt; }

    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }

    public List<StockExportRequestItem> getItems() { return items; }
    public void setItems(List<StockExportRequestItem> items) { this.items = items; }

    public List<StockExportBatch> getBatches() { return batches; }
    public void setBatches(List<StockExportBatch> batches) { this.batches = batches; }
}
