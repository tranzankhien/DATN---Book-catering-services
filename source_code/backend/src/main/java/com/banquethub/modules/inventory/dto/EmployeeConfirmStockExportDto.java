package com.banquethub.modules.inventory.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class EmployeeConfirmStockExportDto {

    @NotBlank(message = "Vui lòng chọn trạng thái xác nhận (CONFIRMED_FULL hoặc CONFIRMED_SHORT)")
    private String confirmedStatus;

    @Size(max = 1000)
    private String confirmNote;

    public String getConfirmedStatus() { return confirmedStatus; }
    public void setConfirmedStatus(String confirmedStatus) { this.confirmedStatus = confirmedStatus; }

    public String getConfirmNote() { return confirmNote; }
    public void setConfirmNote(String confirmNote) { this.confirmNote = confirmNote; }
}
