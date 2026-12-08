# Báo cáo đặc tả yêu cầu sửa mã nguồn chức năng hủy đơn hàng và hoàn tiền cho BanquetHub

Tài liệu này mô tả phạm vi chỉnh sửa cơ sở dữ liệu, phần xử lý máy chủ, giao diện người dùng và kịch bản kiểm thử nhằm đưa quy trình xử lý và hủy đơn theo `Hình 2.7`, mục `3.2.2.6` và `Phụ lục E` trong [Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/m%E1%BA%ABu%20b%C3%A1o%20c%C3%A1o%20tham%20kh%E1%BA%A3o/Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx) vào hệ thống BanquetHub (đối chiếu ảnh mẫu [media_1796404389374_b03fd355.png](file:///C:/Users/Lenovo/.gemini/antigravity/brain/c904643b-1faf-40ee-a4b2-9f0139be5386/.user_uploaded/media_1796404389374_b03fd355.png) và sơ đồ thiết kế [proc_04_order_cancellation_refund.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/proc_04_order_cancellation_refund.png)).

Toàn bộ thiết kế mở rộng dưới đây thuộc trạng thái **Yêu cầu sửa code (`ISS-17`, `ISS-18`, `ISS-19`; chưa triển khai trong mã nguồn hiện tại)**. Mã nguồn ứng dụng hiện thời chưa bị thay đổi.

---

## Phần 1. Đối chiếu quy trình mẫu với hiện trạng BanquetHub

Quy trình mẫu trong `Hình 2.7` gồm ba điểm nghiệp vụ chính: hai lối khởi tạo hủy song song từ khách hàng và cửa hàng, lớp kiểm tra quyền cùng trạng thái đơn và điều kiện thanh toán ở máy chủ, và cơ chế tạm dừng xử lý đơn để phê duyệt hủy kèm hoàn tồn hoặc hoàn tiền. Bảng 1 đối chiếu từng phần của quy trình mẫu với logic hiện hành trong BanquetHub.

| Thành phần quy trình theo `Hình 2.7`, mục `3.2.2.6` và `Phụ lục E` | Hiện trạng mã nguồn BanquetHub hiện tại | Khoảng trống cần sửa code |
| :--- | :--- | :--- |
| Hai lối vào song song: khách gửi yêu cầu hủy từ chi tiết đơn; quản trị viên chủ động hủy đơn. | Bộ xử lý hủy đơn ([OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L473-L570)) xử lý cả thao tác của khách hàng và quản trị viên, chặn nhân viên vận hành. | Giữ luồng hủy trực tiếp cho đơn chờ thanh toán đủ điều kiện; đồng thời mở luồng khách gửi yêu cầu hủy và quản trị viên duyệt hoặc hủy hộ khi đơn đã thanh toán. |
| Hủy đơn trước thanh toán ngay cả khi khách vừa mở biểu mẫu cổng thanh toán rồi quay lại hủy. | Bộ xử lý hủy đơn ([OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L505-L506)) đang chặn hủy nếu còn giao dịch SePay ở trạng thái đang chờ chưa hết hạn; giao diện khách ([OrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/OrderDetailPage.tsx#L172-L184)) khóa nút khi còn phiên chờ hoặc chưa tải xong thông tin thanh toán. | Khi khách gửi hủy đơn đang mở phiên thanh toán chờ, máy chủ cần hỏi lại trạng thái hóa đơn ở SePay trước: nếu cổng chưa thu tiền thì đóng phiên cũ và hủy đơn ngay; nếu cổng đã thu tiền thì chặn hủy và chuyển đơn sang Đã thanh toán. |
| Khách gửi yêu cầu hủy cho đơn đã thanh toán nhưng chưa hoàn thành; quản trị duyệt/từ chối và tạm dừng chuyển bước xử lý đơn. | Bộ xử lý hủy đơn ([OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L532-L534)) từ chối mọi đơn không còn ở trạng thái Chờ thanh toán; luồng cập nhật tiến độ phục vụ ([OrderFulfillmentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderFulfillmentService.java#L18-L33)) chưa kiểm tra yêu cầu hủy chờ duyệt. | Bổ sung bảng `order_cancellation_requests` (`V26`), mở luồng yêu cầu hủy cho đơn Đã thanh toán hoặc Đang chuẩn bị, và chặn chuyển sang bước Đang chuẩn bị / Hoàn thành trong lúc đơn đang có yêu cầu hủy chờ duyệt. |
| Lưu vết lý do hủy trên đơn hàng, xử lý tồn kho và hạch toán hoàn tiền. | Bảng `orders` chưa có cột lý do, thời điểm và người hủy; trạng thái thanh toán đã có giá trị `REFUNDED` từ bản `V9` nhưng chưa có nghiệp vụ chuyển sang; báo cáo dòng tiền ([CashFlowReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/CashFlowReportService.java#L36-L39)) chưa trừ khoản chi hoàn tiền. | Lưu lý do hủy trực tiếp lên đơn hàng; đối chiếu phiếu xuất kho (`V25`) và tiêu hao nguyên liệu (`V9`) để quản trị chọn hoàn tồn kho hay giữ chi phí hao hụt; cộng khoản tiền đã hoàn vào phần tiền chi ra trên báo cáo dòng tiền. |
| Gửi thư điện tử thông báo hủy và hoàn tiền cho khách hàng. | Hàng đợi thư điện tử ([EmailOutboxService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/notifications/service/EmailOutboxService.java#L36)) đang chặn gửi thư nếu đơn chưa thanh toán đủ; bảng hàng đợi thư (`V10`) và bộ mẫu thư ([EmailTemplate.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/notifications/service/EmailTemplate.java#L15-L70)) mới chỉ hỗ trợ 3 mẫu thư xác nhận thanh toán và tiến độ tiệc. | Mở rộng điều kiện gửi thư theo từng loại sự kiện và bổ sung ba mẫu thư thông báo hủy đơn, từ chối yêu cầu hủy và xác nhận đã hoàn tiền. |

### Đặc thù ngành dịch vụ đặt tiệc khác với thương mại điện tử bán lẻ

Khác với đơn hàng bán lẻ chỉ cần hoàn số lượng sản phẩm khi hủy trước bước giao vận, BanquetHub phục vụ tiệc lưu động dùng nguyên liệu tươi sống: kho vật lý đã bị trừ và chốt giá vốn ngay tại thời điểm đơn thanh toán thành công, đồng thời bếp có thể đã lập phiếu yêu cầu xuất kho theo nhiều đợt. Vì vậy, khi duyệt hủy đơn đã thanh toán, quản trị viên phải xét hai tình huống:

- **Trường hợp 1 (Chưa xuất nguyên liệu chế biến hoặc nguyên liệu còn nguyên vẹn):** Hệ thống cộng trả lượng nguyên liệu đã trừ của đơn trở lại tồn kho hiện có trong khóa xử lý đồng thời và ghi sổ biến động kho để khôi phục lượng tồn khả dụng, đồng thời loại bỏ chi phí nguyên liệu của đơn hủy trên báo cáo lợi nhuận.
- **Trường hợp 2 (Đã xuất nguyên liệu cho bếp chế biến hoặc nguyên liệu đã sơ chế/hỏng):** Hệ thống giữ nguyên lượng nguyên liệu đã trừ khỏi kho để báo cáo lợi nhuận phản ánh đúng phần chi phí hao hụt thực tế, còn quản trị viên nhập số tiền hoàn trả theo chính sách thời hạn hủy (tối đa bằng tổng tiền đơn đã thu).

---

## Phần 2. Thiết kế sửa đổi cơ sở dữ liệu (Bản cập nhật `V26` dự kiến)

Lược đồ hiện dừng ở bản `V25` với `40` bảng ứng dụng. Cần bổ sung bản cập nhật `V26__order_cancellation_requests.sql` gồm bốn thay đổi:

1. **Tạo bảng `order_cancellation_requests`** (chuyển thể từ `Bảng E.1` trong `Phụ lục E` của báo cáo tham khảo sang kiểu dữ liệu PostgreSQL chuẩn của BanquetHub).
2. **Bổ sung thông tin hủy lên bảng `orders`:** cột lý do hủy (`cancellation_reason VARCHAR(500)`), thời điểm hủy (`cancelled_at TIMESTAMPTZ`) và người thực hiện hủy (`cancelled_by BIGINT REFERENCES users(id)`).
3. **Mở rộng loại sự kiện trong bảng `email_outbox`:** bổ sung ba giá trị `'ORDER_CANCELLED'`, `'CANCELLATION_REJECTED'` và `'REFUND_CONFIRMED'`.
4. **Mở rộng loại chứng từ trong sổ biến động `stock_movements`:** bổ sung `'ORDER_CANCELLATION'` để truy vết rõ lý do cộng hoàn tồn kho khi hủy đơn đã thanh toán.

### Cấu trúc đề xuất cho bảng `order_cancellation_requests` (`V26`)

| Trường | Kiểu dữ liệu PostgreSQL | Ràng buộc đề xuất | Ý nghĩa nghiệp vụ |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | `PRIMARY KEY` | Khóa chính tự tăng của yêu cầu hủy đơn. |
| `order_id` | `BIGINT` | `NOT NULL REFERENCES orders(id) ON DELETE CASCADE` | Đơn đặt tiệc phát sinh yêu cầu hủy hoặc hoàn tiền. |
| `requested_by` | `BIGINT` | `NOT NULL REFERENCES users(id)` | Tài khoản gửi yêu cầu (khách hàng hoặc quản trị tạo thay). |
| `handled_by` | `BIGINT` | `NULL REFERENCES users(id)` | Tài khoản quản trị viên duyệt, từ chối hoặc xác nhận hoàn tiền. |
| `source` | `VARCHAR(20)` | `NOT NULL DEFAULT 'CUSTOMER' CHECK (source IN ('CUSTOMER', 'ADMIN'))` | Phân biệt yêu cầu do khách tự gửi hay quản trị viên chủ động lập. |
| `status` | `VARCHAR(30)` | `NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING', 'REFUNDED', 'REJECTED'))` | Trạng thái xét duyệt yêu cầu hủy và tiến độ hoàn tiền. |
| `reason` | `VARCHAR(500)` | `NOT NULL CHECK (LENGTH(TRIM(reason)) > 0)` | Lý do hủy đơn do khách hoặc quản trị viên nhập. |
| `decision_note` | `VARCHAR(500)` | `NULL` | Ghi chú phản hồi khi quản trị viên duyệt hoặc từ chối. |
| `stock_resolution` | `VARCHAR(30)` | `NOT NULL DEFAULT 'NONE' CHECK (stock_resolution IN ('NONE', 'RESTOCK_INGREDIENTS', 'ABSORB_COST'))` | Cách xử lý nguyên liệu khi hủy đơn đã trả tiền (chưa xử lý, hoàn về kho hoặc giữ làm chi phí tiêu hao). |
| `refund_amount` | `NUMERIC(15, 2)` | `NOT NULL DEFAULT 0 CHECK (refund_amount >= 0)` | Số tiền hoàn lại cho khách (VNĐ), máy chủ kiểm tra không vượt tổng tiền đã thu. |
| `refund_method` | `VARCHAR(30)` | `NULL CHECK (refund_method IS NULL OR refund_method IN ('BANK_TRANSFER', 'CASH', 'SEPAY_MANUAL'))` | Hình thức hoàn tiền thực tế (chuyển khoản, tiền mặt hoặc đối soát cổng). |
| `refund_request_id` | `VARCHAR(64)` | `UNIQUE NULL` | Mã định danh yêu cầu hoàn tiền duy nhất nhằm tránh gửi trùng. |
| `refund_reference` | `VARCHAR(100)` | `NULL` | Mã giao dịch ngân hàng hoặc chứng từ hoàn tiền do quản trị viên ghi nhận. |
| `refund_requested_at` | `TIMESTAMPTZ` | `NULL` | Thời điểm tạo hoặc gửi yêu cầu hoàn tiền. |
| `refunded_at` | `TIMESTAMPTZ` | `NULL` | Thời điểm hoàn tất hoàn tiền và chuyển đơn sang trạng thái Đã hoàn tiền. |
| `created_at`, `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT CURRENT_TIMESTAMP` | Dấu thời gian tạo và cập nhật yêu cầu. |

**Ràng buộc chống yêu cầu song song trên cùng một đơn:** Tạo chỉ mục duy nhất có điều kiện trên `order_id` áp dụng khi `status` đang là `PENDING_REVIEW` hoặc `APPROVED_REFUND_PENDING` để bảo đảm mỗi đơn tại cùng một thời điểm chỉ có tối đa một yêu cầu hủy đang chờ xử lý. Nếu yêu cầu bị từ chối (`REJECTED`), khách hàng vẫn có thể gửi lại yêu cầu mới nếu tiệc chưa chuyển sang Hoàn thành.

---

## Phần 3. Yêu cầu sửa logic xử lý phía máy chủ (Backend)

Phần sửa máy chủ tập trung vào năm điểm nghiệp vụ gắn kết trực tiếp giữa đơn hàng, thanh toán, kho nguyên liệu, hàng đợi thư điện tử và báo cáo tài chính.

### 3.1. Cải thiện logic hủy đơn trước thanh toán (`ISS-17`)

Tại mô-đun xử lý đơn hàng ([OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L473-L570)), cần điều chỉnh ba điểm:

1. **Xử lý phiên thanh toán đang chờ ở cổng SePay:** Thay vì từ chối hủy ngay khi thấy đơn còn giao dịch chờ chưa hết hạn, máy chủ gọi dịch vụ truy vấn SePay ([SePayQueryService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payments/service/SePayQueryService.java#L1-L69)) để hỏi lại kết quả thực tế của giao dịch gần nhất. Nếu cổng báo giao dịch đã thu tiền hợp lệ thì từ chối hủy và tự động quyết toán đơn sang Đã thanh toán; nếu cổng chưa thu tiền (hoặc giao dịch chưa hoàn tất ở Sandbox) thì đóng phiên thanh toán chờ đó lại, trả giữ kho, hoàn lượt mã ưu đãi và hủy đơn ngay.
2. **Ghi nhận thông tin hủy trên hồ sơ đơn hàng:** Lưu trực tiếp lý do hủy, thời điểm hủy và tài khoản thực hiện hủy lên bảng `orders` song song với dòng lịch sử trạng thái để dữ liệu trả ra giao diện luôn đầy đủ.
3. **Xếp hàng gửi thư xác nhận hủy:** Sau khi chuyển đơn sang Đã hủy, tạo yêu cầu gửi thư thông báo hủy đơn vào hàng đợi thư điện tử trong cùng giao dịch.

### 3.2. Bổ sung luồng gửi yêu cầu hủy và duyệt hoàn tiền cho đơn đã thanh toán (`ISS-18`)

Xây dựng dịch vụ và các điểm cuối API quản lý yêu cầu hủy đơn tuân theo quy tắc chuyển trạng thái trong sơ đồ [state_01_order_lifecycle.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/state_01_order_lifecycle.png).

#### Danh mục API dự kiến bổ sung

| Phương thức và đường dẫn đề xuất | Quyền truy cập | Dữ liệu đầu vào chính | Logic xử lý bắt buộc trên máy chủ |
| :--- | :--- | :--- | :--- |
| `POST /api/v1/orders/{id}/cancellation-requests` | Khách hàng đã đăng nhập (chỉ chủ đơn) | Lý do hủy (`5` đến `500` ký tự) | Khóa đơn để tránh xung đột; chỉ nhận khi đơn đang ở Đã thanh toán hoặc Đang chuẩn bị và chưa có yêu cầu hủy nào đang chờ duyệt; lưu yêu cầu ở trạng thái Chờ duyệt với số tiền hoàn mặc định bằng tổng tiền đơn đã thu. |
| `GET /api/v1/orders/{id}/cancellation-requests` | Chủ đơn hoặc Quản trị viên | Mã đơn hàng | Trả danh sách các yêu cầu hủy của đơn đó kèm trạng thái duyệt, phản hồi của quản trị, phương án kho và thông tin hoàn tiền để hiển thị trên giao diện. |
| `GET /api/v1/admin/cancellation-requests` | Quản trị viên | Bộ lọc theo trạng thái, phân trang | Lấy toàn bộ yêu cầu hủy, ưu tiên xếp nhóm Chờ duyệt và Chờ hoàn tiền lên đầu, kèm cảnh báo đơn đã có phiếu yêu cầu xuất kho hay chưa. |
| `POST /api/v1/admin/cancellation-requests/{reqId}/approve` | Quản trị viên | Ghi chú duyệt, phương án xử lý kho, số tiền hoàn, lựa chọn hoàn tiền ngay hay sau, hình thức và mã tham chiếu hoàn | Khóa đồng thời yêu cầu hủy và đơn hàng; kiểm tra tiền hoàn không vượt tổng đã thu; thực hiện hoàn tồn kho nếu chọn phương án hoàn kho (hoặc giữ nguyên tiêu hao nếu hàng đã chế biến); đổi đơn sang Đã hủy, ghi lý do hủy, hoàn lượt ưu đãi nếu phù hợp; cập nhật yêu cầu sang Chờ hoàn tiền hoặc Đã hoàn tiền. |
| `POST /api/v1/admin/cancellation-requests/{reqId}/mark-refunded` | Quản trị viên | Hình thức hoàn, mã tham chiếu giao dịch hoàn, ghi chú | Chỉ thực hiện khi yêu cầu đang Chờ hoàn tiền; bắt buộc nhập mã chứng từ nếu hoàn chuyển khoản; cập nhật yêu cầu và trạng thái thanh toán của đơn sang Đã hoàn tiền, ghi lịch sử và xếp hàng gửi thư xác nhận hoàn tiền. |
| `POST /api/v1/admin/cancellation-requests/{reqId}/reject` | Quản trị viên | Lý do từ chối (bắt buộc) | Chuyển yêu cầu sang Từ chối kèm phản hồi quản trị, mở lại quyền chuyển bước phục vụ tiệc và xếp hàng gửi thư thông báo cho khách hàng. |
| `POST /api/v1/admin/orders/{id}/cancel-and-refund` | Quản trị viên | Lý do, phương án kho, số tiền hoàn, thông tin hoàn tiền | Phục vụ lối vào thứ hai của `Hình 2.7` khi quản trị chủ động hủy đơn: nếu đơn đang chờ thanh toán thì hủy trực tiếp; nếu đơn đã thanh toán thì tạo bản ghi nguồn quản trị và thực hiện duyệt hủy/hoàn tiền ngay. |

### 3.3. Ràng buộc bảo vệ tiến độ bếp, xuất kho và xử lý đồng thời

1. **Tạm dừng chuyển bước phục vụ khi đang chờ duyệt hủy:** Trong mô-đun điều phối phục vụ ([OrderFulfillmentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderFulfillmentService.java#L18-L33)), trước khi chuyển từ Đã thanh toán sang Đang chuẩn bị hoặc sang Hoàn thành, máy chủ khóa đơn và kiểm tra nếu đơn đang có yêu cầu hủy ở trạng thái Chờ duyệt hoặc Chờ hoàn tiền thì từ chối cập nhật và thông báo rõ lý do.
2. **Đối chiếu với phiếu yêu cầu xuất kho (`V25`):** Khi quản trị xem xét duyệt hủy đơn đã thanh toán, hệ thống tự động rà soát các phiếu xuất kho gắn với đơn đó. Nếu có phiếu mới ở trạng thái Chờ duyệt (chưa xuất đợt nào) thì chuyển từ chối phiếu xuất khi hủy đơn; nếu đã có đợt xuất cho bếp thì cảnh báo để quản trị viên cân nhắc giữ chi phí tiêu hao thay vì cộng trả nhầm lượng nguyên liệu đã mang đi chế biến.
3. **Tránh khóa chéo khi hoàn tồn kho đồng thời:** Mọi thao tác cộng hoàn nguyên liệu từ bảng tiêu hao của đơn phải khóa danh sách nguyên liệu theo cùng một thứ tự tăng dần mã nguyên liệu như luồng tạo đơn và quyết toán thanh toán.
4. **Xử lý thông báo IPN đến trễ sau khi đơn đã hủy:** Nếu đơn vừa bị hủy xong mà cổng thanh toán gửi trễ thông báo đã thu tiền từ phiên trước đó, hệ thống đưa giao dịch đó vào trạng thái Cần đối soát thay vì cộng đè hoặc trừ kho sai lệch.

### 3.4. Mở rộng điều kiện và mẫu thư trong hàng đợi thư điện tử

- Tại dịch vụ xếp hàng thư ([EmailOutboxService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/notifications/service/EmailOutboxService.java#L35-L41)), thay điều kiện cứng chỉ gửi khi đã thanh toán đủ bằng quy tắc theo từng loại sự kiện: các thư xác nhận thanh toán, bắt đầu chế biến và hoàn thành yêu cầu đơn đang đã trả tiền; thư báo hủy đơn áp dụng khi đơn đã hủy; thư báo từ chối áp dụng khi có yêu cầu bị từ chối; thư xác nhận hoàn tiền áp dụng khi đơn đã chuyển trạng thái Đã hoàn tiền.
- Tại bộ mẫu thư ([EmailTemplate.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/notifications/service/EmailTemplate.java#L15-L70)), bổ sung tiêu đề và nội dung HTML trình bày lý do hủy, số tiền hoàn trả và mã tham chiếu hoàn tiền.

### 3.5. Đồng bộ báo cáo Lợi nhuận và Dòng tiền

- **Báo cáo Lợi nhuận ([ProfitReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ProfitReportService.java#L38-L61)):** Hiện nay doanh thu chỉ cộng các đơn có trạng thái thanh toán là Đã thu tiền, do đó đơn chuyển sang Đã hoàn tiền sẽ tự động loại khỏi doanh thu. Khi chọn phương án hoàn lại nguyên liệu về kho, hệ thống cũng phải điều chỉnh phần bản ghi tiêu hao của đơn đó để không tính trùng giá vốn nguyên liệu chưa chế biến; nếu có giữ lại phí hủy tiệc thì quy ước hạch toán phần doanh thu giữ lại tương ứng.
- **Báo cáo Dòng tiền ([CashFlowReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/CashFlowReportService.java#L36-L39)):** Vì giao dịch thu tiền ban đầu vẫn được giữ trong lịch sử thanh toán, báo cáo dòng tiền cần truy vấn thêm các yêu cầu hủy đã hoàn tất hoàn tiền có mốc thời gian hoàn nằm trong kỳ báo cáo, cộng số tiền đã hoàn vào tổng tiền chi ra và hiển thị thành khoản mục riêng trên cả giao diện lẫn tệp CSV dòng tiền.

### 3.6. Phân quyền truy cập

Tại cấu hình bảo mật ([SecurityConfig.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/common/config/SecurityConfig.java#L103-L108)), vùng đường dẫn quản trị `/api/v1/admin/**` đã giới hạn sẵn cho vai trò Quản trị viên, bao phủ cả các tuyến duyệt hủy và hoàn tiền. Các tuyến gửi và xem yêu cầu hủy của khách hàng yêu cầu đăng nhập hợp lệ kết hợp kiểm tra đúng chủ sở hữu đơn hàng hoặc quyền Quản trị viên.

---

## Phần 4. Yêu cầu sửa giao diện người dùng (Frontend)

Mục tiêu chỉnh sửa giao diện là mở khóa thao tác hủy cho các đơn chờ thanh toán hợp lệ và cung cấp đầy đủ luồng gửi, duyệt hủy và xác nhận hoàn tiền trên cổng Khách hàng, Nhân viên và Quản trị viên.

### 4.1. Cổng Khách hàng ([OrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/OrderDetailPage.tsx#L172-L184) & thanh tiến độ đơn)

1. **Tách rõ hai chế độ thao tác hủy theo trạng thái đơn:**
   - Khi đơn đang Chờ thanh toán, chưa trả tiền và còn trong thời hạn giữ chỗ: luôn hiển thị nút *"Hủy đơn hàng"* gọi luồng hủy trực tiếp, không chặn nút khi còn phiên thanh toán chờ mở QR hay trong lúc đang nạp trạng thái giao dịch; hiển thị ghi chú nhắc hệ thống sẽ kiểm tra lại SePay trước khi hủy.
   - Khi đơn đang Đã thanh toán hoặc Đang chuẩn bị (chưa Hoàn thành và chưa có yêu cầu hủy đang xử lý): hiển thị nút *"Gửi yêu cầu hủy & hoàn tiền"* mở hộp thoại nhập lý do hủy từ 5 đến 500 ký tự kèm lưu ý tiến độ phục vụ sẽ tạm dừng để chờ duyệt.
2. **Hiển thị trạng thái yêu cầu hủy & hoàn tiền:** Tải lịch sử yêu cầu hủy của đơn để hiển thị khung thông báo rõ ràng theo từng bước (`Đang chờ quản trị viên duyệt`, `Đã duyệt hủy, chờ hoàn tiền`, `Đã hoàn tiền kèm mã giao dịch tham chiếu`, hoặc `Đã từ chối kèm lý do` và cho phép gửi lại nếu đơn chưa hoàn thành).
3. **Hiển thị lý do và trạng thái hoàn tiền trên chi tiết đơn:** Khi đơn ở trạng thái Đã hủy, hiển thị rõ lý do hủy, thời điểm hủy và nhãn `Đã hoàn tiền` hoặc `Chưa thanh toán`.

### 4.2. Cổng Nhân viên & Quản trị viên (`AdminOrderDetailPage`, `AdminOrdersPage`, `AdminPaymentsPage`, `AdminCashFlowReportPage`)

1. **[AdminOrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminOrderDetailPage.tsx#L53-L61):** Gỡ ràng buộc khóa nút hủy đơn trước thanh toán; bổ sung khối *"Xử lý yêu cầu hủy & hoàn tiền"* cho phép quản trị viên xem yêu cầu chờ duyệt (hoặc chủ động hủy hộ đơn đã thanh toán), chọn phương án xử lý kho (hoàn tồn hay giữ chi phí tiêu hao khi có phiếu xuất kho), nhập số tiền hoàn, hình thức hoàn, mã chứng từ và xác nhận đã hoàn tiền.
2. **Khóa thao tác chuyển bước phục vụ trên màn hình Nhân viên và Quản trị:** Vô hiệu hóa nút *"Bắt đầu chuẩn bị"* và *"Hoàn thành"* kèm nhãn cảnh báo khi đơn đang có yêu cầu hủy chờ duyệt hoặc chờ hoàn tiền.
3. **[AdminOrdersPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminOrdersPage.tsx):** Bổ sung thẻ lọc nhanh *"Yêu cầu hủy chờ duyệt"* và cột hiển thị trạng thái hoàn tiền trong danh sách đơn.
4. **[AdminPaymentsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminPaymentsPage.tsx) & [AdminCashFlowReportPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminCashFlowReportPage.tsx):** Bổ sung tùy chọn lọc trạng thái `Đã hoàn tiền` và hiển thị dòng chi hoàn tiền khách hàng trong bảng tổng hợp lẫn biểu đồ dòng tiền.

---

## Phần 5. Kế hoạch kiểm thử nghiệm thu dự kiến sau khi sửa code

Sau khi cài đặt đầy đủ các thay đổi trên, cần bổ sung bộ kịch bản kiểm thử tích hợp máy chủ và kiểm thử giao diện theo 10 tình huống nghiệp vụ dưới đây (hiện ở trạng thái `CHƯA TRIỂN KHAI`):

| Mã kịch bản dự kiến | Nội dung kiểm tra | Điều kiện và kết quả mong đợi khi nghiệm thu |
| :--- | :--- | :--- |
| `TC-CXL-01` | Hủy đơn khi đang có phiên SePay chờ nhưng cổng chưa thu tiền | Máy chủ hỏi lại SePay xác nhận chưa thu, đóng phiên thanh toán chờ, đổi đơn sang Đã hủy, hoàn giữ kho, hoàn lượt ưu đãi, lưu lý do lên đơn và xếp hàng gửi thư hủy đơn. |
| `TC-CXL-02` | Hủy đơn khi SePay đã thu tiền hợp lệ nhưng thông báo IPN chưa kịp tới | Bước hỏi lại SePay phát hiện giao dịch đã thành công nên từ chối hủy và quyết toán ngay đơn sang Đã thanh toán kèm trừ tồn kho. |
| `TC-CXL-03` | Khách hàng gửi yêu cầu hủy đối với đơn Đã thanh toán hoặc Đang chuẩn bị | Yêu cầu mới được tạo ở trạng thái Chờ duyệt; nếu gửi đồng thời yêu cầu thứ hai khi yêu cầu đầu chưa xử lý xong thì hệ thống chặn lại. |
| `TC-CXL-04` | Chặn chuyển bước phục vụ khi đơn đang chờ duyệt hủy | Trong khi có yêu cầu Chờ duyệt hoặc Chờ hoàn tiền, thao tác chuyển đơn sang Đang chuẩn bị hoặc Hoàn thành của nhân viên bị từ chối. |
| `TC-CXL-05` | Chặn gửi yêu cầu hủy với đơn đã Hoàn thành hoặc người dùng khác chủ đơn | Đơn Hoàn thành bị từ chối yêu cầu hủy; tài khoản khác chủ sở hữu đơn bị chặn quyền truy cập và tạo yêu cầu. |
| `TC-CXL-06` | Quản trị viên từ chối yêu cầu hủy và khách gửi lại yêu cầu mới | Từ chối ghi nhận phản hồi, xếp hàng gửi thư thông báo từ chối, mở lại nút chuyển bước phục vụ và vẫn cho khách gửi yêu cầu khác nếu tiệc chưa hoàn thành. |
| `TC-CXL-07` | Quản trị duyệt hủy hoàn tiền kèm hoàn nguyên liệu về kho | Đơn chuyển sang Đã hủy và Đã hoàn tiền, cộng trả đúng số lượng nguyên liệu vào tồn kho khả dụng, ghi sổ biến động kho và xếp hàng gửi thư hoàn tiền. |
| `TC-CXL-08` | Quản trị duyệt hủy giữ nguyên chi phí tiêu hao khi bếp đã xuất nguyên liệu | Lượng tồn kho giữ nguyên mức đã xuất, lưu vết phương án giữ chi phí hao hụt và từ chối các phiếu xuất kho còn ở trạng thái Chờ duyệt chưa xuất đợt nào. |
| `TC-CXL-09` | Phản ánh sang báo cáo Lợi nhuận, Dòng tiền và tệp CSV dòng tiền | Đơn đã hoàn tiền tự loại khỏi doanh thu Lợi nhuận; số tiền đã hoàn được cộng vào khoản tiền chi ra của báo cáo Dòng tiền và tệp CSV theo đúng ngày hoàn tiền. |
| `TC-CXL-10` | Kiểm thử giao diện chi tiết đơn khách, chi tiết đơn quản trị và nhân viên | Kiểm tra hiển thị nút hủy, hộp thoại lý do, khóa nút tiến độ khi chờ duyệt và bộ lọc danh sách trên cả màn hình điện thoại `375 px` lẫn máy tính `1440 px`. |
