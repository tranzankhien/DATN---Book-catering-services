package com.banquethub.modules.payments.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.modules.payments.config.SePayConfig;
import com.banquethub.modules.payments.dto.PaymentView;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;

@Service
public class SePayQueryService {
    private final HttpClient client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    private final SePayConfig config;
    private final PaymentService payments;
    private final PaymentAuditService audit;
    private final JdbcTemplate jdbc;
    private final ObjectMapper json;

    public SePayQueryService(SePayConfig config, PaymentService payments, PaymentAuditService audit,
                             JdbcTemplate jdbc, ObjectMapper json) {
        this.config=config;
        this.payments=payments;
        this.audit=audit;
        this.jdbc=jdbc;
        this.json=json;
    }

    public PaymentView query(Long id) {
        config.requireConfigured();
        PaymentView payment = payments.detail(id);
        String reference = payment.transactionReference();
        if (!reference.matches("[A-Za-z0-9]{1,64}")) throw new BusinessValidationException("Mã hóa đơn không hợp lệ.");
        int changed = jdbc.update("""
            UPDATE payment_transactions SET last_queried_at=now(), query_count=query_count+1
            WHERE id=? AND provider='SEPAY' AND (last_queried_at IS NULL OR last_queried_at<now()-interval '30 seconds')
            """, id);
        if (changed==0) throw new BusinessValidationException("Chỉ truy vấn giao dịch SePay, cách nhau ít nhất 30 giây.");
        String auth = Base64.getEncoder().encodeToString((config.merchantId+":"+config.secretKey).getBytes(StandardCharsets.UTF_8));
        try {
            var request = HttpRequest.newBuilder(URI.create(SePayConfig.API_URL+"/v1/order/detail/"+reference))
                .timeout(Duration.ofSeconds(12)).header("Authorization","Basic "+auth).GET().build();
            var response = client.send(request,HttpResponse.BodyHandlers.ofString());
            if (response.statusCode()!=200) throw new BusinessValidationException("SePay chưa trả chi tiết hóa đơn (HTTP "+response.statusCode()+").");
            var order = json.readTree(response.body()).path("data");
            if (!reference.equals(order.path("order_invoice_number").asText()))
                throw new BusinessValidationException("Mã hóa đơn phản hồi SePay không khớp.");
            for (var transaction : order.path("transactions")) {
                if ("CAPTURED".equals(order.path("order_status").asText()) &&
                        "PAYMENT".equals(transaction.path("transaction_type").asText()) &&
                        "APPROVED".equals(transaction.path("transaction_status").asText())) {
                    payments.applyCaptured(order, transaction);
                    audit.record(reference, "SEPAY_QUERY", "CAPTURED", "SePay transaction verified");
                    return payments.detail(id);
                }
            }
            throw new BusinessValidationException("SePay chưa xác nhận thanh toán thành công cho hóa đơn này.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BusinessValidationException("Truy vấn SePay bị gián đoạn.");
        } catch (java.io.IOException e) {
            throw new BusinessValidationException("Không đọc được kết quả truy vấn SePay.");
        }
    }

    public enum ProbeOutcome {
        NOT_PAID,
        CAPTURED,
        UNAVAILABLE
    }

    public record ProbeResult(ProbeOutcome outcome, JsonNode orderNode, JsonNode capturedTxNode, String message) {}

    /**
     * Đối soát trạng thái hóa đơn SePay không chịu cooldown 30 giây và chạy ngoài khóa DB.
     */
    public ProbeResult probeOrderStatus(String reference) {
        if (reference == null || !reference.matches("[A-Za-z0-9]{1,64}")) {
            return new ProbeResult(ProbeOutcome.UNAVAILABLE, null, null, "Mã hóa đơn SePay không hợp lệ.");
        }
        if (!config.isConfigured()) {
            return new ProbeResult(ProbeOutcome.UNAVAILABLE, null, null,
                    "Cổng SePay chưa được cấu hình để đối soát trạng thái trước khi hủy.");
        }
        String auth = Base64.getEncoder().encodeToString((config.merchantId + ":" + config.secretKey).getBytes(StandardCharsets.UTF_8));
        try {
            var request = HttpRequest.newBuilder(URI.create(SePayConfig.API_URL + "/v1/order/detail/" + reference))
                    .timeout(Duration.ofSeconds(10)).header("Authorization", "Basic " + auth).GET().build();
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());
            int code = response.statusCode();
            if (code == 404) {
                return new ProbeResult(ProbeOutcome.NOT_PAID, null, null, "Hóa đơn chưa khởi tạo trên SePay.");
            }
            if (code != 200) {
                return new ProbeResult(ProbeOutcome.UNAVAILABLE, null, null,
                        "Không thể xác minh trạng thái thanh toán từ SePay (HTTP " + code + "). Vui lòng thử lại sau.");
            }
            var order = json.readTree(response.body()).path("data");
            if (!reference.equals(order.path("order_invoice_number").asText())) {
                return new ProbeResult(ProbeOutcome.UNAVAILABLE, null, null,
                        "Mã hóa đơn phản hồi từ SePay không khớp.");
            }
            if ("CAPTURED".equals(order.path("order_status").asText())) {
                for (var transaction : order.path("transactions")) {
                    if ("PAYMENT".equals(transaction.path("transaction_type").asText())
                            && "APPROVED".equals(transaction.path("transaction_status").asText())) {
                        return new ProbeResult(ProbeOutcome.CAPTURED, order, transaction, "SePay đã thu tiền hợp lệ.");
                    }
                }
            }
            return new ProbeResult(ProbeOutcome.NOT_PAID, order, null, "SePay chưa ghi nhận thanh toán.");
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return new ProbeResult(ProbeOutcome.UNAVAILABLE, null, null, "Truy vấn SePay bị gián đoạn.");
        } catch (Exception e) {
            return new ProbeResult(ProbeOutcome.UNAVAILABLE, null, null,
                    "Không thể kết nối SePay để xác minh thanh toán. Vui lòng thử lại sau.");
        }
    }

    public void settleCapturedProbe(ProbeResult probe) {
        if (probe != null && probe.outcome() == ProbeOutcome.CAPTURED
                && probe.orderNode() != null && probe.capturedTxNode() != null) {
            payments.applyCaptured(probe.orderNode(), probe.capturedTxNode());
            String ref = probe.orderNode().path("order_invoice_number").asText("");
            audit.record(ref, "SEPAY_CANCEL_PROBE", "CAPTURED", "Settled on cancel probe");
        }
    }
}
