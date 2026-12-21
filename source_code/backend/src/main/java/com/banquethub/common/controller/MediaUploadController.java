package com.banquethub.common.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.service.VercelBlobStorageService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.util.Map;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/uploads")
@Tag(name = "Media Uploads", description = "Tải lên ảnh minh chứng vận hành / hủy phiếu nhập")
public class MediaUploadController {

    private static final long MAX_FILE_SIZE_BYTES = 5L * 1024 * 1024;
    private static final Set<String> ALLOWED_CONTENT_TYPES = Set.of(
            "image/jpeg",
            "image/jpg",
            "image/png",
            "image/webp",
            "image/gif"
    );

    private final VercelBlobStorageService blobStorageService;

    public MediaUploadController() {
        this(null);
    }

    @Autowired
    public MediaUploadController(VercelBlobStorageService blobStorageService) {
        this.blobStorageService = blobStorageService;
    }

    @PostMapping(value = "/images", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")
    @Operation(summary = "Tải lên ảnh minh chứng (JPEG/PNG/WEBP/GIF, tối đa 5MB)")
    public ResponseEntity<ApiResponse<Map<String, String>>> uploadImage(@RequestParam("file") MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new BusinessValidationException("Vui lòng chọn tệp hình ảnh để tải lên.");
        }
        if (file.getSize() > MAX_FILE_SIZE_BYTES) {
            throw new MaxUploadSizeExceededException(MAX_FILE_SIZE_BYTES);
        }
        String contentType = file.getContentType() != null ? file.getContentType().toLowerCase() : "";
        if (!ALLOWED_CONTENT_TYPES.contains(contentType)) {
            throw new BusinessValidationException("Chỉ chấp nhận định dạng ảnh JPG, PNG, WEBP hoặc GIF.");
        }

        String ext = switch (contentType) {
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            case "image/gif" -> ".gif";
            default -> ".jpg";
        };

        String filename = UUID.randomUUID() + ext;
        try {
            String url;
            if (blobStorageService != null && blobStorageService.isEnabled()) {
                url = blobStorageService.uploadPublicObject("evidence/" + filename, file.getBytes(), contentType);
            } else {
                Path targetDir = Paths.get("uploads", "evidence").toAbsolutePath().normalize();
                Files.createDirectories(targetDir);
                Path targetFile = targetDir.resolve(filename);
                Files.copy(file.getInputStream(), targetFile, StandardCopyOption.REPLACE_EXISTING);
                url = "/uploads/evidence/" + filename;
            }
            return ResponseEntity.ok(ApiResponse.ok("Tải ảnh minh chứng thành công", Map.of(
                    "url", url,
                    "fileName", filename
            )));
        } catch (IOException ex) {
            throw new BusinessValidationException("Không thể lưu tệp hình ảnh lên máy chủ: " + ex.getMessage());
        }
    }
}
