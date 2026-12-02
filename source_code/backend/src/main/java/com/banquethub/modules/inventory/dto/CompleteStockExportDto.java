package com.banquethub.modules.inventory.dto;

import jakarta.validation.constraints.Size;

public class CompleteStockExportDto {

    @Size(max = 1000)
    private String fulfillmentNote;

    @Size(max = 1000)
    private String shortageReason;

    @Size(max = 500)
    private String rejectReason;

    public String getFulfillmentNote() { return fulfillmentNote; }
    public void setFulfillmentNote(String fulfillmentNote) { this.fulfillmentNote = fulfillmentNote; }

    public String getShortageReason() { return shortageReason; }
    public void setShortageReason(String shortageReason) { this.shortageReason = shortageReason; }

    public String getRejectReason() { return rejectReason; }
    public void setRejectReason(String rejectReason) { this.rejectReason = rejectReason; }
}
