package com.banquethub.modules.savedmenus.entity;

import com.banquethub.modules.users.entity.User;
import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;

import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "customer_saved_menus")
public class CustomerSavedMenu {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @Column(name = "name", nullable = false, length = 150)
    private String name;

    @Column(name = "note", length = 500)
    private String note;

    @Column(name = "default_table_count", nullable = false)
    private Integer defaultTableCount = 5;

    @Column(name = "default_guest_count", nullable = false)
    private Integer defaultGuestCount = 50;

    @Column(name = "default_guests_per_table", nullable = false)
    private Integer defaultGuestsPerTable = 6;

    @Column(name = "source", nullable = false, length = 30)
    private String source = "MANUAL";

    @OneToMany(mappedBy = "savedMenu", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("displayOrder ASC, id ASC")
    private List<CustomerSavedMenuItem> items = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private OffsetDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt;

    @PrePersist
    public void prePersist() {
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        this.createdAt = now;
        this.updatedAt = now;
        if (this.defaultTableCount == null || this.defaultTableCount < 1) this.defaultTableCount = 5;
        if (this.defaultGuestsPerTable == null || (this.defaultGuestsPerTable != 6 && this.defaultGuestsPerTable != 10)) {
            this.defaultGuestsPerTable = 6;
        }
        if (this.defaultGuestCount == null || this.defaultGuestCount < 1) this.defaultGuestCount = this.defaultTableCount * this.defaultGuestsPerTable;
        if (this.source == null || this.source.isBlank()) this.source = "MANUAL";
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = OffsetDateTime.now(VN_ZONE);
    }

    public void clearItems() {
        this.items.clear();
    }

    public void addItem(CustomerSavedMenuItem item) {
        this.items.add(item);
        item.setSavedMenu(this);
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public User getUser() {
        return user;
    }

    public void setUser(User user) {
        this.user = user;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getNote() {
        return note;
    }

    public void setNote(String note) {
        this.note = note;
    }

    public Integer getDefaultTableCount() {
        return defaultTableCount;
    }

    public void setDefaultTableCount(Integer defaultTableCount) {
        this.defaultTableCount = defaultTableCount;
    }

    public Integer getDefaultGuestCount() {
        return defaultGuestCount;
    }

    public void setDefaultGuestCount(Integer defaultGuestCount) {
        this.defaultGuestCount = defaultGuestCount;
    }

    public Integer getDefaultGuestsPerTable() {
        return defaultGuestsPerTable;
    }

    public void setDefaultGuestsPerTable(Integer defaultGuestsPerTable) {
        this.defaultGuestsPerTable = defaultGuestsPerTable;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }

    public List<CustomerSavedMenuItem> getItems() {
        return items;
    }

    public void setItems(List<CustomerSavedMenuItem> items) {
        this.items = items;
    }

    public OffsetDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(OffsetDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public OffsetDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(OffsetDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }
}
