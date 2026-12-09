package com.banquethub.modules.savedmenus.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.util.List;

public class UpsertSavedMenuRequest {

    @NotBlank(message = "Tên thực đơn cá nhân không được để trống")
    @Size(min = 2, max = 150, message = "Tên thực đơn cá nhân phải từ 2 đến 150 ký tự")
    private String name;

    @Size(max = 500, message = "Ghi chú không được vượt quá 500 ký tự")
    private String note;

    @Min(value = 1, message = "Số bàn mặc định phải từ 1 trở lên")
    @Max(value = 500, message = "Số bàn mặc định không vượt quá 500")
    private Integer defaultTableCount = 5;

    @Min(value = 1, message = "Số khách mặc định phải từ 1 trở lên")
    @Max(value = 7500, message = "Số khách mặc định không vượt quá 7500")
    private Integer defaultGuestCount;

    private Integer defaultGuestsPerTable;

    @Pattern(regexp = "^(MANUAL|AI_RECOMMENDATION)$", message = "Nguồn thực đơn phải là MANUAL hoặc AI_RECOMMENDATION")
    private String source = "MANUAL";

    @Valid
    @NotEmpty(message = "Thực đơn cá nhân phải có ít nhất 1 món ăn")
    private List<SavedMenuItemRequest> items;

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

    public List<SavedMenuItemRequest> getItems() {
        return items;
    }

    public void setItems(List<SavedMenuItemRequest> items) {
        this.items = items;
    }
}
