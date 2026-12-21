package com.banquethub.common.config;

import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.mail.Address;
import jakarta.mail.MessagingException;
import jakarta.mail.Multipart;
import jakarta.mail.Part;
import jakarta.mail.internet.InternetAddress;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.mail.MailProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Primary;
import org.springframework.mail.MailException;
import org.springframework.mail.MailParseException;
import org.springframework.mail.MailPreparationException;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import org.springframework.mail.javamail.MimeMessagePreparator;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.io.InputStream;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.Charset;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Properties;

@Configuration
@EnableConfigurationProperties(MailProperties.class)
public class MailRelayConfig {

    @Bean
    @Primary
    public JavaMailSender javaMailSender(
            MailProperties properties,
            ObjectMapper objectMapper,
            @Value("${app.email.relay-url:${MAIL_RELAY_URL:}}") String relayUrl,
            @Value("${app.email.relay-secret:${MAIL_RELAY_SECRET:}}") String relaySecret,
            @Value("${app.email.website-url:${APP_FRONTEND_URL:}}") String websiteUrl,
            @Value("${app.email.relay-timeout-seconds:20}") int timeoutSeconds
    ) {
        JavaMailSenderImpl smtpDelegate = buildSmtpDelegate(properties);
        return new RelayAwareJavaMailSender(
                smtpDelegate,
                objectMapper,
                relayUrl,
                relaySecret,
                websiteUrl,
                timeoutSeconds
        );
    }

    static JavaMailSenderImpl buildSmtpDelegate(MailProperties properties) {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        if (properties.getHost() != null) {
            sender.setHost(properties.getHost());
        }
        if (properties.getPort() != null) {
            sender.setPort(properties.getPort());
        }
        sender.setUsername(properties.getUsername());
        sender.setPassword(properties.getPassword());
        sender.setProtocol(properties.getProtocol());
        Charset encoding = properties.getDefaultEncoding();
        sender.setDefaultEncoding((encoding != null ? encoding : StandardCharsets.UTF_8).name());
        if (!properties.getProperties().isEmpty()) {
            Properties props = new Properties();
            props.putAll(properties.getProperties());
            sender.setJavaMailProperties(props);
        }
        return sender;
    }

    public static class RelayAwareJavaMailSender implements JavaMailSender {

        private static final Logger log = LoggerFactory.getLogger(RelayAwareJavaMailSender.class);

        private final JavaMailSender smtpDelegate;
        private final ObjectMapper objectMapper;
        private final String effectiveRelayUrl;
        private final String effectiveRelaySecret;
        private final int timeoutSeconds;
        private final HttpClient httpClient;

        public RelayAwareJavaMailSender(
                JavaMailSender smtpDelegate,
                ObjectMapper objectMapper,
                String relayUrl,
                String relaySecret,
                String websiteUrl,
                int timeoutSeconds
        ) {
            this.smtpDelegate = smtpDelegate;
            this.objectMapper = objectMapper;
            this.effectiveRelaySecret = relaySecret != null ? relaySecret.trim() : "";
            this.effectiveRelayUrl = resolveRelayUrl(relayUrl, this.effectiveRelaySecret, websiteUrl);
            this.timeoutSeconds = Math.max(5, timeoutSeconds);
            this.httpClient = HttpClient.newBuilder()
                    .connectTimeout(Duration.ofSeconds(this.timeoutSeconds))
                    .build();

            if (isRelayActive()) {
                log.info("Kích hoạt gửi Email qua HTTPS Relay (port 443): [{}]", this.effectiveRelayUrl);
            }
        }

        static String resolveRelayUrl(String explicitRelayUrl, String secret, String websiteUrl) {
            if (StringUtils.hasText(explicitRelayUrl)) {
                return explicitRelayUrl.trim();
            }
            if (!StringUtils.hasText(secret) || !StringUtils.hasText(websiteUrl)) {
                return "";
            }
            String cleanBase = websiteUrl.trim().replaceAll("/+$", "");
            if (!cleanBase.startsWith("http://") && !cleanBase.startsWith("https://")) {
                return "";
            }
            if (cleanBase.contains("://localhost") || cleanBase.contains("://127.0.0.1")) {
                return "";
            }
            return cleanBase + "/api/mail-relay";
        }

        public boolean isRelayActive() {
            return StringUtils.hasText(effectiveRelayUrl) && StringUtils.hasText(effectiveRelaySecret);
        }

        public String getEffectiveRelayUrl() {
            return effectiveRelayUrl;
        }

        @Override
        public MimeMessage createMimeMessage() {
            return smtpDelegate.createMimeMessage();
        }

        @Override
        public MimeMessage createMimeMessage(InputStream contentStream) throws MailException {
            return smtpDelegate.createMimeMessage(contentStream);
        }

        @Override
        public void send(MimeMessage mimeMessage) throws MailException {
            if (!isRelayActive()) {
                smtpDelegate.send(mimeMessage);
                return;
            }
            sendViaHttpsRelay(mimeMessage);
        }

        @Override
        public void send(MimeMessage... mimeMessages) throws MailException {
            if (!isRelayActive()) {
                smtpDelegate.send(mimeMessages);
                return;
            }
            for (MimeMessage msg : mimeMessages) {
                sendViaHttpsRelay(msg);
            }
        }

        @Override
        public void send(MimeMessagePreparator mimeMessagePreparator) throws MailException {
            try {
                MimeMessage message = createMimeMessage();
                mimeMessagePreparator.prepare(message);
                send(message);
            } catch (MailException ex) {
                throw ex;
            } catch (MessagingException ex) {
                throw new MailParseException(ex);
            } catch (Exception ex) {
                throw new MailPreparationException(ex);
            }
        }

        @Override
        public void send(MimeMessagePreparator... mimeMessagePreparators) throws MailException {
            for (MimeMessagePreparator preparator : mimeMessagePreparators) {
                send(preparator);
            }
        }

        @Override
        public void send(SimpleMailMessage simpleMessage) throws MailException {
            if (!isRelayActive()) {
                smtpDelegate.send(simpleMessage);
                return;
            }
            String[] toArr = simpleMessage.getTo();
            String to = (toArr != null && toArr.length > 0) ? String.join(",", toArr) : "";
            postPayload(Map.of(
                    "to", to,
                    "subject", simpleMessage.getSubject() != null ? simpleMessage.getSubject() : "",
                    "text", simpleMessage.getText() != null ? simpleMessage.getText() : "",
                    "fromEmail", simpleMessage.getFrom() != null ? simpleMessage.getFrom() : ""
            ));
        }

        @Override
        public void send(SimpleMailMessage... simpleMessages) throws MailException {
            if (!isRelayActive()) {
                smtpDelegate.send(simpleMessages);
                return;
            }
            for (SimpleMailMessage msg : simpleMessages) {
                send(msg);
            }
        }

        private void sendViaHttpsRelay(MimeMessage mimeMessage) throws MailException {
            try {
                mimeMessage.saveChanges();

                Address[] allRecipients = mimeMessage.getAllRecipients();
                List<String> recipients = new ArrayList<>();
                if (allRecipients != null) {
                    for (Address addr : allRecipients) {
                        if (addr instanceof InternetAddress ia && StringUtils.hasText(ia.getAddress())) {
                            recipients.add(ia.getAddress().trim());
                        } else if (addr != null) {
                            recipients.add(addr.toString().trim());
                        }
                    }
                }
                if (recipients.isEmpty()) {
                    throw new MailParseException("MimeMessage không có địa chỉ người nhận.");
                }

                String fromEmail = "";
                String fromName = "BanquetHub - Ẩm Thực Yến Tiệc";
                Address[] froms = mimeMessage.getFrom();
                if (froms != null && froms.length > 0 && froms[0] instanceof InternetAddress ia) {
                    if (StringUtils.hasText(ia.getAddress())) {
                        fromEmail = ia.getAddress().trim();
                    }
                    if (StringUtils.hasText(ia.getPersonal())) {
                        fromName = ia.getPersonal().trim();
                    }
                }

                String subject = mimeMessage.getSubject() != null ? mimeMessage.getSubject() : "";
                String priorityHeader = mimeMessage.getHeader("X-Priority", null);

                ExtractedBody extracted = new ExtractedBody();
                extractBodyParts(mimeMessage, extracted);

                Map<String, Object> payload = new LinkedHashMap<>();
                payload.put("to", String.join(",", recipients));
                payload.put("subject", subject);
                payload.put("html", extracted.html != null ? extracted.html : "");
                payload.put("text", extracted.text != null ? extracted.text : "");
                payload.put("fromEmail", fromEmail);
                payload.put("fromName", fromName);
                payload.put("priority", "1".equals(priorityHeader) ? "1" : "normal");

                postPayload(payload);
            } catch (MailException ex) {
                throw ex;
            } catch (MessagingException | IOException ex) {
                throw new MailSendException("Không thể trích xuất nội dung email để gửi qua HTTPS Relay: " + ex.getMessage(), ex);
            }
        }

        private void postPayload(Map<String, Object> payload) throws MailException {
            try {
                byte[] jsonBytes = objectMapper.writeValueAsBytes(payload);
                HttpRequest request = HttpRequest.newBuilder()
                        .uri(URI.create(effectiveRelayUrl))
                        .timeout(Duration.ofSeconds(timeoutSeconds))
                        .header("Content-Type", "application/json; charset=UTF-8")
                        .header("X-Mail-Relay-Secret", effectiveRelaySecret)
                        .POST(HttpRequest.BodyPublishers.ofByteArray(jsonBytes))
                        .build();

                HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                if (response.statusCode() < 200 || response.statusCode() >= 300) {
                    throw new MailSendException(
                            "HTTPS Mail Relay trả về HTTP " + response.statusCode() + ": " + response.body()
                    );
                }
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                throw new MailSendException("Quá trình gửi email qua HTTPS Relay bị gián đoạn.", ex);
            } catch (IOException ex) {
                throw new MailSendException("Lỗi kết nối tới HTTPS Mail Relay (" + effectiveRelayUrl + "): " + ex.getMessage(), ex);
            }
        }

        private static class ExtractedBody {
            String html;
            String text;
        }

        private static void extractBodyParts(Part part, ExtractedBody target) throws MessagingException, IOException {
            if (part.isMimeType("text/html")) {
                Object content = part.getContent();
                if (content != null) {
                    target.html = content.toString();
                }
            } else if (part.isMimeType("text/plain")) {
                Object content = part.getContent();
                if (content != null && target.text == null) {
                    target.text = content.toString();
                }
            } else if (part.isMimeType("multipart/*")) {
                Object content = part.getContent();
                if (content instanceof Multipart mp) {
                    for (int i = 0; i < mp.getCount(); i++) {
                        extractBodyParts(mp.getBodyPart(i), target);
                    }
                }
            }
        }
    }
}
