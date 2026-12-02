package com.banquethub.modules.inventory.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public class CancelStockReceiptRequest {

    @NotBlank(message = "Vui lòng chọn nhóm lý do hủy phiếu nhập")
    private String reasonCategory;

    @NotBlank(message = "Vui lòng nhập chi tiết lý do hủy phiếu nhập")
    @Size(max = 1000, message = "Chi tiết lý do hủy không được vượt quá 1000 ký tự")
    private String reasonDetail;

    @NotBlank(message = "Bắt buộc phải tải lên hình ảnh minh chứng khi hủy phiếu nhập hàng")
    @Size(max = 500, message = "Đường dẫn ảnh minh chứng không hợp lệ")
    private String evidenceImageUrl;

    public String getReasonCategory() { return reasonCategory; }
    public void setReasonCategory(String reasonCategory) { this.reasonCategory = reasonCategory; }

    public String getReasonDetail() { return reasonDetail; }
    public void setReasonDetail(String reasonDetail) { this.reasonDetail = reasonDetail; }

    public String getEvidenceImageUrl() { return evidenceImageUrl; }
    public void setEvidenceImageUrl(String evidenceImageUrl) { this.evidenceImageUrl = evidenceImageUrl; }
}
