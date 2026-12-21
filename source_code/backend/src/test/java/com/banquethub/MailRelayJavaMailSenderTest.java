package com.banquethub;

import com.banquethub.common.config.MailRelayConfig.RelayAwareJavaMailSender;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.sun.net.httpserver.HttpServer;
import jakarta.mail.internet.MimeMessage;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.mail.MailSendException;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessageHelper;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class MailRelayJavaMailSenderTest {

    private final ObjectMapper objectMapper = new ObjectMapper();

    @Test
    @DisplayName("RelayAwareJavaMailSender extracts multipart Vietnamese HTML MimeMessage and posts via HTTPS relay")
    void sendsMultipartHtmlMimeMessageViaHttpsRelay() throws Exception {
        AtomicReference<String> capturedSecret = new AtomicReference<>();
        AtomicReference<String> capturedBody = new AtomicReference<>();

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/mail-relay", exchange -> {
            capturedSecret.set(exchange.getRequestHeaders().getFirst("X-Mail-Relay-Secret"));
            capturedBody.set(new String(exchange.getRequestBody().readAllBytes(), StandardCharsets.UTF_8));
            byte[] resp = "{\"success\":true,\"messageId\":\"<test@banquethub>\"}".getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().set("Content-Type", "application/json");
            exchange.sendResponseHeaders(200, resp.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(resp);
            }
        });
        server.start();

        try {
            String relayUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/api/mail-relay";
            RelayAwareJavaMailSender sender = new RelayAwareJavaMailSender(
                    new JavaMailSenderImpl(),
                    objectMapper,
                    relayUrl,
                    "relay-secret-2026",
                    "https://banquethub.vercel.app",
                    10
            );
            assertThat(sender.isRelayActive()).isTrue();

            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            helper.setFrom("khienk75@gmail.com", "BanquetHub - Ẩm Thực Yến Tiệc");
            helper.setTo("customer@example.com");
            helper.setSubject("[BanquetHub] Mã xác thực OTP: 682914");
            helper.setPriority(1);
            message.addHeader("X-Priority", "1");
            helper.setText("<h1>Mã kích hoạt tài khoản: 682914</h1><p>Kính chào Trần Văn Khiên</p>", true);

            sender.send(message);

            assertThat(capturedSecret.get()).isEqualTo("relay-secret-2026");
            JsonNode json = objectMapper.readTree(capturedBody.get());
            assertThat(json.path("to").asText()).isEqualTo("customer@example.com");
            assertThat(json.path("subject").asText()).isEqualTo("[BanquetHub] Mã xác thực OTP: 682914");
            assertThat(json.path("fromEmail").asText()).isEqualTo("khienk75@gmail.com");
            assertThat(json.path("fromName").asText()).isEqualTo("BanquetHub - Ẩm Thực Yến Tiệc");
            assertThat(json.path("priority").asText()).isEqualTo("1");
            assertThat(json.path("html").asText()).contains("Mã kích hoạt tài khoản: 682914", "Trần Văn Khiên");
        } finally {
            server.stop(0);
        }
    }

    @Test
    @DisplayName("RelayAwareJavaMailSender auto-derives Vercel /api/mail-relay from APP_FRONTEND_URL and throws MailSendException on 401")
    void autoDerivesVercelUrlAndHandlesErrorStatus() throws Exception {
        RelayAwareJavaMailSender autoDerived = new RelayAwareJavaMailSender(
                new JavaMailSenderImpl(),
                objectMapper,
                "",
                "secret-abc",
                "https://banquethub.vercel.app/",
                5
        );
        assertThat(autoDerived.isRelayActive()).isTrue();
        assertThat(autoDerived.getEffectiveRelayUrl()).isEqualTo("https://banquethub.vercel.app/api/mail-relay");

        RelayAwareJavaMailSender localInactive = new RelayAwareJavaMailSender(
                new JavaMailSenderImpl(),
                objectMapper,
                "",
                "",
                "http://localhost:5173",
                5
        );
        assertThat(localInactive.isRelayActive()).isFalse();

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/api/mail-relay", exchange -> {
            byte[] resp = "{\"success\":false,\"error\":\"Unauthorized\"}".getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(401, resp.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(resp);
            }
        });
        server.start();
        try {
            String relayUrl = "http://127.0.0.1:" + server.getAddress().getPort() + "/api/mail-relay";
            RelayAwareJavaMailSender sender = new RelayAwareJavaMailSender(
                    new JavaMailSenderImpl(),
                    objectMapper,
                    relayUrl,
                    "wrong-secret",
                    "",
                    5
            );
            MimeMessage msg = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(msg, true, "UTF-8");
            helper.setTo("customer@example.com");
            helper.setSubject("Test");
            helper.setText("<p>Test</p>", true);

            assertThatThrownBy(() -> sender.send(msg))
                    .isInstanceOf(MailSendException.class)
                    .hasMessageContaining("HTTP 401");
        } finally {
            server.stop(0);
        }
    }
}
