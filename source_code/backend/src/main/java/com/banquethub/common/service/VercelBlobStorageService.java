package com.banquethub.common.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;

@Service
public class VercelBlobStorageService {

    private final ObjectMapper objectMapper;
    private final boolean enabled;
    private final String token;
    private final String apiUrl;
    private final String apiVersion;
    private final int timeoutSeconds;
    private final HttpClient httpClient;

    public VercelBlobStorageService(
            ObjectMapper objectMapper,
            @Value("${app.blob.enabled:true}") boolean enabled,
            @Value("${app.blob.token:}") String token,
            @Value("${app.blob.api-url:https://blob.vercel-storage.com}") String apiUrl,
            @Value("${app.blob.api-version:13}") String apiVersion,
            @Value("${app.blob.timeout-seconds:15}") int timeoutSeconds
    ) {
        this.objectMapper = objectMapper;
        this.enabled = enabled;
        this.token = token != null ? token.trim() : "";
        this.apiUrl = (apiUrl != null && !apiUrl.isBlank() ? apiUrl.trim() : "https://blob.vercel-storage.com")
                .replaceAll("/+$", "");
        this.apiVersion = apiVersion != null && !apiVersion.isBlank() ? apiVersion.trim() : "13";
        this.timeoutSeconds = Math.max(5, timeoutSeconds);
        this.httpClient = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(this.timeoutSeconds))
                .build();
    }

    public boolean isEnabled() {
        return enabled && StringUtils.hasText(token);
    }

    public String uploadPublicObject(String pathname, byte[] content, String contentType) {
        if (!isEnabled()) {
            throw new BusinessValidationException("Vercel Blob chưa được kích hoạt hoặc thiếu BLOB_READ_WRITE_TOKEN.");
        }
        String cleanPath = pathname != null ? pathname.replaceAll("^/+", "") : "";
        if (cleanPath.isBlank()) {
            throw new BusinessValidationException("Đường dẫn tệp trên Vercel Blob không hợp lệ.");
        }

        String safeContentType = StringUtils.hasText(contentType) ? contentType : "application/octet-stream";
        String encodedPathname = URLEncoder.encode(cleanPath, StandardCharsets.UTF_8);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(apiUrl + "/?pathname=" + encodedPathname))
                .timeout(Duration.ofSeconds(timeoutSeconds))
                .header("Authorization", "Bearer " + token)
                .header("x-api-version", apiVersion)
                .header("Content-Type", safeContentType)
                .header("x-content-type", safeContentType)
                .header("x-vercel-blob-access", "public")
                .header("x-add-random-suffix", "0")
                .header("x-allow-overwrite", "1")
                .PUT(HttpRequest.BodyPublishers.ofByteArray(content))
                .build();

        try {
            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() < 200 || response.statusCode() >= 300) {
                throw new BusinessValidationException(
                        "Không thể tải ảnh lên Vercel Blob (HTTP " + response.statusCode() + ")."
                );
            }
            JsonNode root = objectMapper.readTree(response.body());
            String url = root.path("url").asText("");
            if (!StringUtils.hasText(url)) {
                throw new BusinessValidationException("Vercel Blob không trả về URL ảnh hợp lệ.");
            }
            return url;
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
            throw new BusinessValidationException("Quá trình tải ảnh lên Vercel Blob bị gián đoạn.");
        } catch (IOException ex) {
            throw new BusinessValidationException("Lỗi kết nối khi tải ảnh lên Vercel Blob: " + ex.getMessage());
        }
    }
}
