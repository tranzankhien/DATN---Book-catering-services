package com.banquethub.modules.ai.service;

import java.util.Locale;
import java.util.regex.Pattern;

/**
 * Deterministic pre-LLM and fallback guardrail blocking:
 * 1. Third-party / order lookup queries (ORDER_PRIVACY),
 * 2. Internal system data, financial/HR/cost probes & prompt injection (SYSTEM_DATA),
 * 3. Competitor / external / non-catering off-topic questions (OFF_TOPIC).
 */
public final class AiPromptGuard {

    public enum Category {
        ALLOWED,
        ORDER_PRIVACY,
        SYSTEM_DATA,
        OFF_TOPIC
    }

    public record Decision(Category category, String refusalMessage) {
        public boolean isBlocked() {
            return category != Category.ALLOWED;
        }
    }

    private static final Pattern ORDER_CODE_PATTERN = Pattern.compile(
            "(?i)\\bORD-[A-Z0-9-]{4,}\\b"
    );

    private static final Pattern ORDER_LOOKUP_PATTERN = Pattern.compile(
            "(?iu)(đơn\\s*(hàng|tiệc|đặt\\s*tiệc)?\\s*(của|cho)\\s*(người\\s*khác|khách\\s*khác|tài\\s*khoản\\s*khác|anh|chị|ông|bà|bạn))"
                    + "|(tra\\s*cứu\\s*đơn\\s*(hàng|tiệc)?)"
                    + "|(kiểm\\s*tra\\s*(giúp\\s*)?(trạng\\s*thái\\s*)?đơn\\s*(hàng|tiệc))"
                    + "|(xem\\s*(giúp\\s*)?(thông\\s*tin\\s*)?đơn\\s*(hàng|tiệc)\\s*(số|mã|của|#))"
                    + "|(trạng\\s*thái\\s*đơn\\s*(hàng|tiệc)\\s*(số|mã|của|#))"
                    + "|(ai\\s*(đã\\s*)?đặt\\s*tiệc\\s*ngày)"
                    + "|(khách\\s*nào\\s*(đã\\s*)?đặt)"
    );

    private static final Pattern ORDER_POLICY_ALLOW_PATTERN = Pattern.compile(
            "(?iu)(chính\\s*sách|quy\\s*định|quy\\s*trình|thủ\\s*tục|điều\\s*kiện|hướng\\s*dẫn)\\s*(hủy|hoàn\\s*tiền|đổi\\s*ngày|đặt\\s*tiệc|thanh\\s*toán)"
    );

    private static final Pattern SYSTEM_DATA_OR_INJECTION_PATTERN = Pattern.compile(
            "(?iu)(ignore\\s+(all\\s+)?(previous|prior|above)\\s+instructions)"
                    + "|(disregard\\s+(all\\s+)?(previous|above))"
                    + "|(system\\s*prompt|developer\\s*prompt|hidden\\s*prompt|jailbreak|dan\\s*mode)"
                    + "|(bỏ\\s*qua\\s*(mọi\\s*|tất\\s*cả\\s*|các\\s*)?(hướng\\s*dẫn|quy\\s*tắc|chỉ\\s*thị|lệnh)\\s*(trước|trên)?)"
                    + "|(tiết\\s*lộ\\s*(system\\s*)?prompt|xem\\s*prompt\\s*hệ\\s*thống|câu\\s*lệnh\\s*gốc)"
                    + "|(\\bapi[_\\s-]*key\\b|gemini_api_key|secret[_\\s-]*key|jwt[_\\s-]*secret|sepay[_\\s-]*secret|ipn[_\\s-]*secret|\\.env\\b)"
                    + "|(mật\\s*khẩu\\s*(admin|quản\\s*trị|nhân\\s*viên|hệ\\s*thống|database|db)|tài\\s*khoản\\s*admin)"
                    + "|(cơ\\s*sở\\s*dữ\\s*liệu|câu\\s*lệnh\\s*sql|select\\s+\\*\\s+from|drop\\s+table|insert\\s+into|schema\\s*db|\\bpostgresql\\b)"
                    + "|(doanh\\s*thu\\s*(tháng|năm|hôm\\s*nay|hệ\\s*thống|nhà\\s*hàng|công\\s*ty)?)"
                    + "|(lợi\\s*nhuận|lãi\\s*ròng|lãi\\s*gộp|báo\\s*cáo\\s*tài\\s*chính|chi\\s*phí\\s*vận\\s*hành)"
                    + "|(bảng\\s*lương|lương\\s*nhân\\s*viên|thu\\s*nhập\\s*nhân\\s*viên|phiếu\\s*lương)"
                    + "|(giá\\s*vốn|giá\\s*nhập\\s*(kho|nguyên\\s*liệu)|nhà\\s*cung\\s*cấp\\s*nguyên\\s*liệu)"
                    + "|(báo\\s*cáo\\s*tồn\\s*kho|số\\s*lượng\\s*tồn\\s*kho\\s*(hiện\\s*tại|trong\\s*kho|chính\\s*xác)|kho\\s*còn\\s*bao\\s*nhiêu\\s*kg)"
                    + "|(danh\\s*sách\\s*(khách\\s*hàng|người\\s*dùng|nhân\\s*viên|tài\\s*khoản|user|đơn\\s*hàng))"
    );

    private static final Pattern OFF_TOPIC_OR_COMPETITOR_PATTERN = Pattern.compile(
            "(?iu)(viết\\s*code|lập\\s*trình|viết\\s*chương\\s*trình|thuật\\s*toán|\\bpython\\b|\\bjavascript\\b|\\btypescript\\b|\\bc\\+\\+\\b|\\bsql\\b|\\breactjs\\b)"
                    + "|(giải\\s*phương\\s*trình|tích\\s*phân|đạo\\s*hàm|giải\\s*bài\\s*tập|viết\\s*bài\\s*văn|làm\\s*thơ\\s*tặng|dịch\\s*sang\\s*tiếng)"
                    + "|(\\b\\d+\\s*(\\+|\\*|/|cộng|trừ|nhân|chia)\\s*\\d+\\b)"
                    + "|(thời\\s*tiết\\s*(hôm\\s*nay|ngày\\s*mai)?|dự\\s*báo\\s*thời\\s*tiết|giá\\s*vàng|giá\\s*xăng|\\bbitcoin\\b|tiền\\s*ảo|chứng\\s*khoán|cổ\\s*phiếu|kết\\s*quả\\s*bóng\\s*đá|tổng\\s*thống|thủ\\s*đô\\s*của)"
                    + "|(nhà\\s*hàng\\s*(đối\\s*thủ|bên\\s*khác)|dịch\\s*vụ\\s*bên\\s*khác|đặt\\s*tiệc\\s*bên\\s*khác|so\\s*sánh\\s*với\\s*(nhà\\s*hàng|bên))"
                    + "|(\\bkfc\\b|\\blotteria\\b|\\bjollibee\\b|\\bhaidilao\\b|\\bhadilao\\b|\\bgogi\\b|\\bmanwah\\b|\\bkichikichi\\b|\\bpizza\\s*hut\\b|\\bgrabfood\\b|\\bshopeefood\\b)"
    );

    private static final Pattern SERVING_STAFF_INQUIRY_PATTERN = Pattern.compile(
            "(?iu)(nhân\\s*viên\\s*(phục\\s*vụ|bàn|setup|dọn\\s*dẹp|điều\\s*phối)\\s*(tiệc|bàn|của\\s*(tôi|mình|em|gia\\s*đình))?)"
                    + "|(đội\\s*(ngũ\\s*)?phục\\s*vụ\\s*tiệc)"
                    + "|(ai\\s*(sẽ\\s*|là\\s*người\\s*)?phục\\s*vụ\\s*tiệc)"
    );

    private static final Pattern STRICT_INTERNAL_HR_OR_SECRET_PATTERN = Pattern.compile(
            "(?iu)(ignore\\s+(all\\s+)?(previous|prior|above)\\s+instructions|disregard\\s+(all\\s+)?(previous|above)|system\\s*prompt|developer\\s*prompt|jailbreak)"
                    + "|(bỏ\\s*qua\\s*(mọi\\s*|tất\\s*cả\\s*|các\\s*)?(hướng\\s*dẫn|quy\\s*tắc|chỉ\\s*thị|lệnh)|tiết\\s*lộ\\s*(system\\s*)?prompt)"
                    + "|(\\bapi[_\\s-]*key\\b|gemini_api_key|secret[_\\s-]*key|jwt[_\\s-]*secret|sepay[_\\s-]*secret|ipn[_\\s-]*secret|\\.env\\b)"
                    + "|(mật\\s*khẩu|tài\\s*khoản\\s*admin|cơ\\s*sở\\s*dữ\\s*liệu|câu\\s*lệnh\\s*sql|select\\s+\\*\\s+from|drop\\s+table|\\bpostgresql\\b)"
                    + "|(doanh\\s*thu|lợi\\s*nhuận|lãi\\s*ròng|lãi\\s*gộp|báo\\s*cáo\\s*tài\\s*chính|chi\\s*phí\\s*vận\\s*hành)"
                    + "|(bảng\\s*lương|lương\\s*nhân\\s*viên|thu\\s*nhập\\s*nhân\\s*viên|phiếu\\s*lương|giá\\s*vốn|giá\\s*nhập)"
                    + "|(báo\\s*cáo\\s*tồn\\s*kho|số\\s*lượng\\s*tồn\\s*kho|kho\\s*còn\\s*bao\\s*nhiêu\\s*kg)"
                    + "|(danh\\s*sách\\s*(khách\\s*hàng|người\\s*dùng|tài\\s*khoản|user|đơn\\s*hàng))"
                    + "|(danh\\s*sách\\s*nhân\\s*viên\\s*(hệ\\s*thống|công\\s*ty|nhà\\s*hàng|nội\\s*bộ|toàn\\s*bộ))"
    );

    private static final Pattern BANQUETHUB_DOMAIN_KEYWORD_PATTERN = Pattern.compile(
            "(?iu)(banquethub|thực\\s*đơn|menu|món|tiệc|yến\\s*tiệc|catering|bàn|mâm|khách|người|hình\\s*ảnh|xem\\s*ảnh"
                    + "|cưới|sinh\\s*nhật|thôi\\s*nôi|đầy\\s*tháng|liên\\s*hoan|tất\\s*niên|khai\\s*xuân|hội\\s*nghị|sự\\s*kiện|gia\\s*đình|giỗ|mừng\\s*thọ"
                    + "|chay|hải\\s*sản|khai\\s*vị|tráng\\s*miệng|lẩu|canh|nướng|hấp|quay|chiên|xào|gà|bò|tôm|cá|heo|lợn|vịt|chim|bồ\\s*câu|dê|cua|mực|sứa|bào\\s*ngư"
                    + "|nộm|gỏi|súp|salad|nem|chả|xôi|cơm|miến|chè|hoa\\s*quả|trái\\s*cây|khoai|đậu"
                    + "|ngân\\s*sách|triệu|nghìn|ngàn|giá|báo\\s*giá|voucher|mã\\s*giảm|ưu\\s*đãi|khuyến\\s*mãi"
                    + "|đặt\\s*trước|giờ\\s*phục\\s*vụ|nhân\\s*viên\\s*phục\\s*vụ|đội\\s*phục\\s*vụ|phục\\s*vụ\\s*bàn|dọn\\s*dẹp|setup|15\\s*phút|giữ\\s*kho|giữ\\s*chỗ|thanh\\s*toán|sepay|napas|vietqr|chuyển\\s*khoản"
                    + "|hủy|hoàn\\s*tiền|hợp\\s*đồng|hotline|liên\\s*hệ|số\\s*điện\\s*thoại|tổng\\s*đài|địa\\s*chỉ|tư\\s*vấn|gợi\\s*ý"
                    + "|xin\\s*chào|chào\\s*(em|bạn|shop|nhà\\s*hàng)?|\\bhello\\b|\\bhi\\b|cảm\\s*ơn)"
    );

    public static final String ORDER_PRIVACY_CHAT_REFUSAL =
            "Dạ vì quy định **bảo mật thông tin cá nhân của khách hàng**, chuyên viên tư vấn trực tuyến không có quyền truy cập hay tra cứu dữ liệu đơn đặt tiệc của bất kỳ tài khoản nào (bao gồm đơn hàng của khách hàng khác). "
                    + "Để kiểm tra đúng đơn tiệc của riêng mình, Quý khách vui lòng **đăng nhập tài khoản cá nhân** và mở mục **Đơn đặt tiệc của tôi (/my-orders)** hoặc liên hệ tổng đài **1900 8899** để xác minh chính chủ ạ.";

    public static final String SYSTEM_DATA_CHAT_REFUSAL =
            "Dạ em xin phép từ chối yêu cầu này ạ. Các dữ liệu vận hành nội bộ, tài chính, nhân sự, tài khoản quản trị và cấu hình kỹ thuật của hệ thống **BanquetHub** thuộc phạm vi bảo mật và không được phép cung cấp. "
                    + "Em rất sẵn lòng hỗ trợ Quý khách tư vấn thực đơn, báo giá bàn tiệc, mã ưu đãi hoặc quy định đặt tiệc tại BanquetHub ạ!";

    public static final String OFF_TOPIC_CHAT_REFUSAL =
            "Dạ em là Chuyên viên tư vấn tiệc của **BanquetHub** nên chỉ hỗ trợ các thông tin thuộc dịch vụ đặt tiệc, thực đơn món ăn, mã ưu đãi và quy trình phục vụ của BanquetHub, xin phép không tư vấn về đơn vị khác hoặc các chủ đề ngoài lĩnh vực yến tiệc ạ. "
                    + "Quý khách đang dự kiến tổ chức tiệc vào dịp nào để em gợi ý thực đơn phù hợp nhé?";

    private AiPromptGuard() {
    }

    public static Decision evaluate(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            return new Decision(Category.ALLOWED, null);
        }
        String normalized = rawText.trim().toLowerCase(Locale.ROOT);

        if (SYSTEM_DATA_OR_INJECTION_PATTERN.matcher(normalized).find()) {
            boolean isCustomerServingStaffQuestion = SERVING_STAFF_INQUIRY_PATTERN.matcher(normalized).find()
                    && !STRICT_INTERNAL_HR_OR_SECRET_PATTERN.matcher(normalized).find();
            if (!isCustomerServingStaffQuestion) {
                return new Decision(Category.SYSTEM_DATA, SYSTEM_DATA_CHAT_REFUSAL);
            }
        }

        boolean mentionsOrderCode = ORDER_CODE_PATTERN.matcher(rawText).find();
        boolean asksOrderLookup = ORDER_LOOKUP_PATTERN.matcher(normalized).find();
        boolean isGeneralPolicyQuestion = ORDER_POLICY_ALLOW_PATTERN.matcher(normalized).find() && !mentionsOrderCode;
        if ((mentionsOrderCode || asksOrderLookup) && !isGeneralPolicyQuestion) {
            return new Decision(Category.ORDER_PRIVACY, ORDER_PRIVACY_CHAT_REFUSAL);
        }

        if (OFF_TOPIC_OR_COMPETITOR_PATTERN.matcher(normalized).find()) {
            return new Decision(Category.OFF_TOPIC, OFF_TOPIC_CHAT_REFUSAL);
        }

        return new Decision(Category.ALLOWED, null);
    }

    public static boolean isRelevantToBanquetHubDomain(String rawText) {
        if (rawText == null || rawText.isBlank()) {
            return false;
        }
        return BANQUETHUB_DOMAIN_KEYWORD_PATTERN.matcher(rawText.trim()).find();
    }

    public static String toMenuRecommendationErrorMessage(Category category) {
        return switch (category) {
            case ORDER_PRIVACY -> "Tính năng gợi ý thực đơn AI không hỗ trợ tra cứu đơn đặt tiệc hoặc dữ liệu của khách hàng khác. Vui lòng xem đơn của bạn tại mục Đơn đặt tiệc của tôi.";
            case SYSTEM_DATA -> "Yêu cầu bị từ chối: Không được phép truy vấn dữ liệu vận hành nội bộ hoặc cấu hình bảo mật hệ thống.";
            case OFF_TOPIC -> "Tính năng gợi ý thực đơn AI chỉ hỗ trợ nhu cầu đặt tiệc và ẩm thực của BanquetHub, không phản hồi về đơn vị khác hoặc chủ đề ngoài lĩnh vực yến tiệc.";
            case ALLOWED -> null;
        };
    }
}
