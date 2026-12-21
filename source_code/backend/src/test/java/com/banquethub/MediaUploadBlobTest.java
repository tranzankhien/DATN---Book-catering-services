package com.banquethub;

import com.banquethub.common.controller.MediaUploadController;
import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.service.VercelBlobStorageService;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;
import org.springframework.mock.web.MockMultipartFile;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MediaUploadBlobTest {

    @Test
    @DisplayName("MediaUploadController uploads image to Vercel Blob REST API when token is configured and falls back locally when blank")
    void uploadUsesVercelBlobWhenConfiguredAndFallsBackLocallyWhenBlank() throws IOException {
        AtomicReference<String> capturedMethod = new AtomicReference<>();
        AtomicReference<String> capturedPath = new AtomicReference<>();
        AtomicReference<String> capturedQuery = new AtomicReference<>();
        AtomicReference<String> capturedAccess = new AtomicReference<>();
        AtomicReference<String> capturedAuth = new AtomicReference<>();
        AtomicReference<String> capturedApiVer = new AtomicReference<>();
        AtomicReference<String> capturedContentType = new AtomicReference<>();
        AtomicReference<String> capturedRandomSuffix = new AtomicReference<>();
        AtomicReference<byte[]> capturedBody = new AtomicReference<>();

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            capturedMethod.set(exchange.getRequestMethod());
            capturedPath.set(exchange.getRequestURI().getPath());
            String rawQuery = exchange.getRequestURI().getRawQuery();
            capturedQuery.set(rawQuery);
            capturedAccess.set(exchange.getRequestHeaders().getFirst("x-vercel-blob-access"));
            capturedAuth.set(exchange.getRequestHeaders().getFirst("Authorization"));
            capturedApiVer.set(exchange.getRequestHeaders().getFirst("x-api-version"));
            capturedContentType.set(exchange.getRequestHeaders().getFirst("Content-Type"));
            capturedRandomSuffix.set(exchange.getRequestHeaders().getFirst("x-add-random-suffix"));
            capturedBody.set(exchange.getRequestBody().readAllBytes());

            String pathname = "";
            if (rawQuery != null && rawQuery.startsWith("pathname=")) {
                pathname = URLDecoder.decode(rawQuery.substring("pathname=".length()), StandardCharsets.UTF_8);
            }
            String json = "{\"url\":\"https://store123.public.blob.vercel-storage.com/" + pathname + "\"}";
            byte[] respBytes = json.getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, respBytes.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(respBytes);
            }
        });
        server.start();

        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            VercelBlobStorageService blobService = new VercelBlobStorageService(
                    new ObjectMapper(),
                    true,
                    "vercel_blob_rw_test_token",
                    baseUrl,
                    "13",
                    5
            );
            MediaUploadController controller = new MediaUploadController(blobService);

            byte[] pngBytes = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47, 0x0D, 0x0A, 0x1A, 0x0A};
            MockMultipartFile file = new MockMultipartFile("file", "spoilage.png", "image/png", pngBytes);

            ResponseEntity<ApiResponse<Map<String, String>>> response = controller.uploadImage(file);
            assertThat(response.getStatusCode().value()).isEqualTo(200);
            assertThat(response.getBody()).isNotNull();

            String returnedUrl = response.getBody().getData().get("url");
            String returnedFileName = response.getBody().getData().get("fileName");
            assertThat(returnedFileName).endsWith(".png");
            assertThat(returnedUrl).isEqualTo("https://store123.public.blob.vercel-storage.com/evidence/" + returnedFileName);

            assertThat(capturedMethod.get()).isEqualTo("PUT");
            assertThat(capturedPath.get()).isEqualTo("/");
            assertThat(URLDecoder.decode(capturedQuery.get(), StandardCharsets.UTF_8))
                    .isEqualTo("pathname=evidence/" + returnedFileName);
            assertThat(capturedAccess.get()).isEqualTo("public");
            assertThat(capturedAuth.get()).isEqualTo("Bearer vercel_blob_rw_test_token");
            assertThat(capturedApiVer.get()).isEqualTo("13");
            assertThat(capturedContentType.get()).isEqualTo("image/png");
            assertThat(capturedRandomSuffix.get()).isEqualTo("0");
            assertThat(capturedBody.get()).isEqualTo(pngBytes);

            // Fallback when token is blank -> writes locally to uploads/evidence/<uuid>.png
            VercelBlobStorageService disabledBlob = new VercelBlobStorageService(
                    new ObjectMapper(), true, "", baseUrl, "13", 5
            );
            MediaUploadController localController = new MediaUploadController(disabledBlob);
            ResponseEntity<ApiResponse<Map<String, String>>> localResp = localController.uploadImage(file);
            String localUrl = localResp.getBody().getData().get("url");
            String localName = localResp.getBody().getData().get("fileName");
            assertThat(localUrl).isEqualTo("/uploads/evidence/" + localName);

            Path savedLocalFile = Paths.get("uploads", "evidence", localName).toAbsolutePath().normalize();
            assertThat(Files.exists(savedLocalFile)).isTrue();
            Files.deleteIfExists(savedLocalFile);
        } finally {
            server.stop(0);
        }
    }

    @Test
    @DisplayName("VercelBlobStorageService throws BusinessValidationException on HTTP error from Vercel Blob")
    void uploadThrowsOnHttpFailure() throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/", exchange -> {
            byte[] err = "{\"error\":{\"message\":\"Unauthorized\"}}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(401, err.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(err);
            }
        });
        server.start();
        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            VercelBlobStorageService blobService = new VercelBlobStorageService(
                    new ObjectMapper(), true, "bad_token", baseUrl, "13", 5
            );
            assertThatThrownBy(() -> blobService.uploadPublicObject("evidence/fail.jpg", new byte[]{1, 2}, "image/jpeg"))
                    .isInstanceOf(BusinessValidationException.class)
                    .hasMessageContaining("HTTP 401");
        } finally {
            server.stop(0);
        }
    }
}
