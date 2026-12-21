package com.banquethub.common.enums;

public enum SecurityMessage {
    UNAUTHORIZED("Vui lòng đăng nhập để truy cập chức năng này"),
    FORBIDDEN("Bạn không có quyền thực hiện thao tác quản trị này"),
    USER_NOT_FOUND("Không tìm thấy thông tin tài khoản người dùng"),
    ACCOUNT_LOCKED("Tài khoản đã bị khóa."),
    PROFILE_UPDATED("Cập nhật thông tin cá nhân thành công"),
    CURRENT_PASSWORD_INCORRECT("Mật khẩu hiện tại không chính xác."),
    CONFIRM_PASSWORD_MISMATCH("Xác nhận mật khẩu mới không khớp với mật khẩu mới."),
    NEW_PASSWORD_SAME_AS_CURRENT("Mật khẩu mới không được trùng với mật khẩu hiện tại."),
    INVALID_PASSWORD_FORMAT("Mật khẩu mới phải từ 6 đến 50 ký tự và không chứa khoảng trắng ở đầu hoặc cuối."),
    ADMIN_OTP_REQUIRED("Quản trị viên bắt buộc nhập mã OTP 6 số được gửi qua email để đổi mật khẩu."),
    OTP_ADMIN_ONLY("Chỉ tài khoản Quản trị viên mới sử dụng luồng xác thực OTP đổi mật khẩu."),
    OTP_INVALID_FORMAT("Mã xác thực OTP phải gồm đúng 6 chữ số."),
    OTP_NOT_REQUESTED_OR_USED("Bạn chưa yêu cầu mã OTP đổi mật khẩu hoặc mã đã được sử dụng."),
    OTP_INCORRECT("Mã xác thực OTP không chính xác."),
    OTP_EXPIRED("Mã xác thực OTP đã hết hạn. Vui lòng yêu cầu gửi lại mã mới."),
    OTP_SENT("Mã OTP %d số đã được gửi tới email %s. Vui lòng kiểm tra hộp thư đến hoặc Spam."),
    CHANGE_PASSWORD_SUCCESS("Đổi mật khẩu thành công. Vui lòng sử dụng mật khẩu mới cho lần đăng nhập kế tiếp."),
    ADMIN_RESET_PASSWORD_SUCCESS("Đặt lại mật khẩu tài khoản thành công"),
    ADMIN_SELF_RESET_FORBIDDEN("Quản trị viên không thể tự đặt lại mật khẩu của chính mình tại đây. Vui lòng dùng chức năng Đổi mật khẩu kèm xác thực OTP email."),
    EMAIL_NOT_REGISTERED("Email chưa được đăng ký trong hệ thống."),
    ACCOUNT_LOCKED_RESET("Tài khoản đã bị khóa. Vui lòng liên hệ quản trị viên."),
    FORGOT_PASSWORD_OTP_SENT("Mã OTP đã được gửi tới email %s. Vui lòng kiểm tra hộp thư đến hoặc Spam."),
    RESET_OTP_VERIFIED("Xác thực mã OTP thành công. Vui lòng nhập mật khẩu mới."),
    RESET_PASSWORD_SUCCESS("Đặt lại mật khẩu thành công! Quý khách có thể đăng nhập ngay với mật khẩu mới.");

    private final String text;

    SecurityMessage(String text) {
        this.text = text;
    }

    public String getText() {
        return text;
    }

    public String format(Object... args) {
        return String.format(text, args);
    }
}
