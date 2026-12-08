# Báo cáo rà soát bất cập và kết quả vẽ lại sơ đồ quy trình, sơ đồ trạng thái BanquetHub

Tài liệu này tổng hợp các bất cập của hệ thống sơ đồ quy trình và sơ đồ trạng thái trong [TranVanKhien-22014013-ĐATN-New.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/TranVanKhien-22014013-ĐATN-New.docx) khi đối chiếu trực tiếp với logic xử lý của mã nguồn và tiêu chuẩn trình bày sơ đồ đen trắng có khung phân làn trong [Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/m%E1%BA%ABu%20b%C3%A1o%20c%C3%A1o%20tham%20kh%E1%BA%A3o/Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx). Toàn bộ **19 sơ đồ mới** (tách nhỏ theo từng quy trình đơn lẻ, nét đậm, chữ lớn, không chứa tên hàm hay biến kỹ thuật, hỗ trợ chèn trang ngang A4) đã được xuất dưới định dạng SVG và PNG độ phân giải gấp đôi (`scale=2`) trong thư mục [BanquetHub_So_do_quy_trinh_va_trang_thai](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/).

---

## 1. Các bất cập trong sơ đồ trạng thái và quy trình hiện tại

Kiểm tra các hình từ `Hình 3.5` và `Hình 3.11` đến `Hình 3.26` trong bản thảo hiện tại cho thấy bốn nhóm vấn đề về độ chính xác nghiệp vụ và khả năng đọc khi in.

### 1.1. Sơ đồ vòng đời đơn tiệc (`Hình 3.15`) thiếu điều kiện chuyển trạng thái và nhánh ngoại lệ

`Hình 3.15` là sơ đồ trạng thái duy nhất trong báo cáo hiện hành, nhưng chưa phản ánh đầy đủ ba vòng đời lồng nhau của đơn tiệc, trạng thái thanh toán và giữ chỗ nguyên liệu:

1. **Tên hình không khớp thời điểm bắt đầu:** Chú thích nhắc tới trạng thái sau xác nhận, nhưng trạng thái khởi tạo ngay khi tạo đơn là Chờ thanh toán (`PENDING_PAYMENT`), chưa có bước xác nhận thủ công trước khi thu tiền.
2. **Thiếu ký hiệu chuẩn sơ đồ trạng thái:** Thiếu nút bắt đầu (`●`), nút kết thúc (`◉`) và thiếu điều kiện chuyển trạng thái (`guard`) trên mũi tên.
3. **Bỏ sót nhánh Cần đối soát thanh toán:** Khi thông báo IPN hoặc truy vấn SePay thất bại do thiếu tồn kho, quá hạn giữ chỗ hoặc cổng hủy giao dịch, đơn giữ trạng thái Chờ thanh toán hoặc Quá hạn trong khi trạng thái thanh toán chuyển sang Cần đối soát. Sơ đồ cũ bỏ sót nhánh này cùng hai hướng xử lý của quản trị viên là kích hoạt lại đơn hoặc đóng đối soát thủ công.
4. **Thiếu nhánh hồi phục từ Quá hạn sang Đã thanh toán:** Nếu thông báo thanh toán hoặc truy vấn cổng SePay xác nhận thời điểm khách trả tiền hợp lệ trước hạn thanh toán và kho vẫn còn đủ nguyên liệu, hệ thống vẫn chuyển đơn từ Quá hạn sang Đã thanh toán.
5. **Thiếu luồng mở rộng hủy đơn đã thanh toán kèm hoàn tiền:** Cần bổ sung đường nét đứt thể hiện yêu cầu mở rộng (`ISS-18`) cho phép gửi yêu cầu hủy chờ duyệt, tạm khóa chuyển bước chế biến/hoàn thành và kết thúc ở trạng thái Đã hủy (Sau thanh toán) kèm hoàn tiền.

### 1.2. Thiếu sơ đồ trạng thái cho các thực thể hỗ trợ

Báo cáo hiện tại chưa có sơ đồ trạng thái cho năm thực thể xử lý chính trong hệ thống:

1. **Giao dịch thanh toán trực tuyến:** Tách rõ các trạng thái Đang chờ kết quả, Thành công, Hết hạn, Cần đối soát (kèm đường kích hoạt lại) và Đã đóng đối soát.
2. **Phiếu nhập kho nguyên liệu:** Gồm Phiếu nháp (được sửa hoặc xóa khi chưa chi trả), Đã xác nhận nhập (cộng tồn, tính giá vốn bình quân gia quyền, khóa sửa, trả 100% nhà cung cấp) và Đã hủy phiếu nhập (bắt buộc lý do, ảnh minh chứng và đủ tồn kho hoàn trả).
3. **Phiếu yêu cầu xuất kho nhiều đợt:** Gồm Chờ duyệt xuất, Bị từ chối (khi chưa xuất đợt nào), Đang xuất nhiều đợt, Đã chốt xuất đủ / Đã chốt xuất thiếu và hai trạng thái Xác nhận nhận đủ / Xác nhận nhận thiếu của nhân viên (cho phép xác nhận lại đủ).
4. **Kỳ tính lương:** Gồm Đang soạn, Đã chốt kỳ (khóa sửa công và phụ cấp, lưu cố định phiếu lương) và Đã đóng kỳ (chi trả đủ 100%).
5. **Hàng đợi thư điện tử:** Gồm Chờ gửi, Đang xử lý (giữ khóa 5 phút tránh gửi trùng), Đã gửi và Gửi thất bại (khi vượt 5 lần thử, quản trị có thể đưa về Chờ gửi).

### 1.3. Chín sơ đồ quy trình bị đơn giản hóa thành 3 đến 4 hộp xếp chồng

Các hình `3.5`, `3.11`, `3.12`, `3.16`, `3.17`, `3.19`, `3.22`, `3.23`, `3.25` và `3.26` trong bản thảo hiện tại chỉ vẽ một cột dọc từ 3 đến 4 hộp chữ nhật nền xám:

1. Không phân làn tác nhân (Khách hàng, Nhân viên, Quản trị viên, Website, Kho, Đối tác ngoài) như chuẩn `Hình 2.6` và `Hình 2.7` trong báo cáo tham khảo.
2. Thiếu hình thoi rẽ nhánh điều kiện (`Có / Không`) ở các bước kiểm tra lịch, tồn kho, quá hạn, đối soát và dự phòng AI.
3. Dùng tên biến, hàm và kích thước chữ nhỏ, khi thu vào khổ dọc A4 khiến chữ khó đọc lúc in đen trắng.

### 1.4. Kích thước chữ và bố cục trang in

Khi nhồi hai quy trình lớn vào một ảnh dọc rồi co về bề rộng `15,5 cm` của trang A4 đứng, cỡ chữ in thực tế bị thu nhỏ xuống dưới `6 pt`. Giải pháp áp dụng là tách mỗi quy trình thành một sơ đồ riêng (`16` sơ đồ quy trình và `3` sơ đồ trạng thái), tăng độ dày nét vẽ (`2,6 px` đến `3,4 px`), tăng cỡ chữ lên `16,5 px` đến `26 px`, xuất ảnh độ phân giải gấp đôi (`2x PNG`), diễn đạt 100% bằng lời văn nghiệp vụ tự nhiên (không đưa tên hàm, biến hay tên cột SQL vào sơ đồ) và bố trí các hình rộng trên **trang A4 nằm ngang** trong tài liệu Word.

---

## 2. Danh mục 19 sơ đồ mới và ánh xạ vào Chương 3

| STT | Tệp PNG (`docs/diagram/.../png/`) | Khổ ảnh `2x` (px) | Bố cục đề xuất trong Word | Thay thế / Bổ sung cho hình Chương 3 | Nội dung chính bằng ngôn ngữ tự nhiên |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | [proc_01_order_creation.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_01_order_creation.png) | `2560x1570` | Trang A4 nằm ngang | Thay `Hình 3.13` | Quy trình đặt tiệc, kiểm tra lặp/lịch/sức chứa ngày ca và khóa giữ nguyên liệu 15 phút. |
| 2 | [proc_02_sepay_payment_ipn.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_02_sepay_payment_ipn.png) | `2560x1560` | Trang A4 nằm ngang | Thay `Hình 3.14` | Quy trình thanh toán SePay, xác minh thông báo IPN, trừ tồn kho hoặc chuyển Cần đối soát. |
| 3 | [proc_03_order_fulfillment.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_03_order_fulfillment.png) | `2560x1360` | Trang A4 đứng hoặc ngang | Thay `Hình 3.17` | Tiếp nhận đơn đã thu đủ tiền và chuyển tuần tự sang Đang chuẩn bị, Hoàn thành kèm gửi thư. |
| 4 | [proc_04_order_cancellation_refund.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_04_order_cancellation_refund.png) | `2560x1730` | Trang A4 nằm ngang | Bổ sung mới theo `Hình 2.7` tham khảo | Tiếp nhận hủy từ Khách hoặc Quản trị viên, tách luồng hủy trước và sau thanh toán (`ISS-18`). |
| 5 | [proc_05_reservation_expiry.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_05_reservation_expiry.png) | `2560x1520` | Trang A4 đứng hoặc ngang | Thay `Hình 3.16` | Quét định kỳ mỗi 60 giây hoặc hủy trễ hạn để thu hồi giữ kho, đóng phiên chờ và hoàn ưu đãi. |
| 6 | [proc_06_sepay_reconciliation.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_06_sepay_reconciliation.png) | `2560x1720` | Trang A4 nằm ngang | Thay `Hình 3.22` | Truy vấn lại cổng SePay (giới hạn 30 giây/lượt) và kích hoạt lại hoặc đóng đối soát thủ công. |
| 7 | [proc_07_email_outbox.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_07_email_outbox.png) | `2560x1360` | Trang A4 đứng hoặc ngang | Thay `Hình 3.23` | Tác vụ gửi thư tự động tránh gửi trùng, giới hạn 5 lần thử và thao tác gửi lại thư lỗi. |
| 8 | [proc_08_stock_receipt.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_08_stock_receipt.png) | `2560x1540` | Trang A4 nằm ngang | Thay `Hình 3.20` | Lập phiếu nhập nháp, xác nhận cộng tồn, tính giá vốn bình quân gia quyền và trả đủ 100% nhà cung cấp. |
| 9 | [proc_09_stock_receipt_cancel.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_09_stock_receipt_cancel.png) | `2560x1360` | Trang A4 đứng hoặc ngang | Thay `Hình 3.21` | Hủy phiếu nhập đã xác nhận bắt buộc có ảnh minh chứng, lý do và tồn kho đủ hoàn trả. |
| 10 | [proc_10_stock_export_issue.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_10_stock_export_issue.png) | `2560x1600` | Trang A4 nằm ngang | Thay phần 1 của `Hình 3.18` | Lập phiếu yêu cầu xuất kho, từ chối khi chưa xuất đợt nào, xuất nhiều đợt và chốt đủ/thiếu. |
| 11 | [proc_11_stock_export_confirm.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_11_stock_export_confirm.png) | `2480x1240` | Trang A4 đứng hoặc ngang | Bổ sung phần 2 của `Hình 3.18` | Nhân viên kiểm đếm lượng thực nhận sau chốt xuất, xác nhận nhận đủ hoặc báo nhận thiếu. |
| 12 | [proc_12_ai_menu_recommendation.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_12_ai_menu_recommendation.png) | `2560x1690` | Trang A4 nằm ngang | Thay `Hình 3.5` và `Hình 3.12` | Lọc món tránh dị ứng, che thông tin cá nhân, gọi Gemini AI, hậu kiểm giá/tồn và dự phòng quy tắc. |
| 13 | [proc_13_dish_bom_management.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_13_dish_bom_management.png) | `2480x1240` | Trang A4 đứng hoặc ngang | Thay `Hình 3.19` | Quản trị tạo/sửa món ăn (tối thiểu 1.000đ), bảng định lượng nguyên liệu và tự ẩn thực đơn mẫu. |
| 14 | [proc_14_menu_builder_preview.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_14_menu_builder_preview.png) | `2520x1540` | Trang A4 nằm ngang | Thay `Hình 3.11` | Tự phối thực đơn trên trình duyệt, tính dự toán giá bán và kiểm tra tồn khả dụng không khóa kho. |
| 15 | [proc_15_payroll_period.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_15_payroll_period.png) | `2560x1480` | Trang A4 nằm ngang | Thay `Hình 3.24` và `Hình 3.25` | Lập kỳ lương nháp theo công/26, đối chiếu bản xem trước để chốt cố định và nhân viên tự tra cứu. |
| 16 | [proc_16_financial_reports.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_16_financial_reports.png) | `2480x1320` | Trang A4 đứng hoặc ngang | Thay `Hình 3.26` | Kiểm tra khoảng thời gian lọc, tổng hợp báo cáo Doanh thu, Kho, Lợi nhuận, Dòng tiền và xuất CSV. |
| 17 | [state_01_order_lifecycle.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/state_01_order_lifecycle.png) | `2960x1920` | Trang A4 nằm ngang | Thay hoàn toàn `Hình 3.15` | Sơ đồ trạng thái tổng hợp đơn tiệc, thanh toán, giữ kho, Cần đối soát và nhánh nét đứt hủy/hoàn tiền. |
| 18 | [state_02_payment_and_receipt.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/state_02_payment_and_receipt.png) | `2720x1360` | Trang A4 nằm ngang | Bổ sung mục `3.4` / `3.5` | Sơ đồ trạng thái Giao dịch thanh toán trực tuyến và Phiếu nhập kho (gồm xóa nháp và hủy có ảnh). |
| 19 | [state_03_export_payroll_email.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/state_03_export_payroll_email.png) | `2800x1440` | Trang A4 nằm ngang | Bổ sung mục `3.4` / `3.5` | Sơ đồ trạng thái Phiếu yêu cầu xuất kho nhiều đợt, Kỳ tính lương và Hàng đợi thư điện tử. |

Lưu ý thao tác với tệp báo cáo Word: bộ 19 tệp `.svg` nguồn cũng được lưu đầy đủ tại [thu muc svg](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/svg/), còn trong tệp `.docx` nên nhúng bản `.png` độ phân giải `2x` đặt vừa khung trang ngang để chữ luôn rõ nét khi xuất PDF và in ấn.
