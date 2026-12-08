package com.banquethub.modules.inventory.dto;

import jakarta.validation.constraints.Size;

public class ReviewStockAdjustmentRequest {

    @Size(max = 500, message = "Ghi chú duyệt không vượt quá 500 ký tự")
    private String reviewNote;

    public ReviewStockAdjustmentRequest() {
    }

    public ReviewStockAdjustmentRequest(String reviewNote) {
        this.reviewNote = reviewNote;
    }

    public String getReviewNote() {
        return reviewNote;
    }

    public void setReviewNote(String reviewNote) {
        this.reviewNote = reviewNote;
    }
}
