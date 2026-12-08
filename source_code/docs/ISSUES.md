# Danh sách Issue chuẩn hóa Báo cáo ĐATN và Yêu cầu sửa Mã nguồn BanquetHub

Tài liệu này phân tách rạch ròi thành hai nhóm Issue độc lập:
- **Nhóm A (`ISS-26`, `ISS-23`, `ISS-13`..`16`, `ISS-20`, `ISS-24`):** Các Issue chỉnh sửa báo cáo [TranVanKhien-22014013-ĐATN-New.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/TranVanKhien-22014013-%C4%90ATN-New.docx) để đạt chuẩn trình bày, văn phong, bảng biểu, trích nguồn và kiểm chứng như [Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/m%E1%BA%ABu%20b%C3%A1o%20c%C3%A1o%20tham%20kh%E1%BA%A3o/Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx) (chi tiết bảng tiêu chí đánh giá, phân tích ảnh lỗi và mẫu chuẩn đặt tại [YEU_CAU_CHINH_SUA_BAO_CAO_DATN_BANQUETHUB.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/YEU_CAU_CHINH_SUA_BAO_CAO_DATN_BANQUETHUB.docx)).
- **Nhóm B (`ISS-01`..`12`, `ISS-17`..`19`, `ISS-21`, `ISS-22`, `ISS-25`, `ISS-27`..`29`):** Các Issue về tính năng, sửa lỗi và nâng cấp mã nguồn Java/React/CSDL của BanquetHub (đặc tả chi tiết kèm `3` sơ đồ logic đặt tại [YEU_CAU_SUA_MA_NGUON_BANQUETHUB.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/YEU_CAU_SUA_MA_NGUON_BANQUETHUB.docx), riêng `ISS-29` bổ sung cho Pha 7 tích hợp sau cùng).

## Bảng tổng hợp Issue

### Nhóm A. Issue chỉnh sửa Báo cáo ĐATN

| Mã Issue | Tiêu đề | Tham chiếu mẫu Bùi Văn Quốc | Phạm vi báo cáo | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| `ISS-26` | Sửa văn phong kiểu *"văn bản AI mô tả dự án"* sang văn phong bài báo cáo phân tích thiết kế ĐATN (đính kèm ảnh Mục `3.2.1.1` & `Bảng 3.3`) | Cách dẫn bài toán nghiệp vụ tại `Mục 2.1.3–2.2` | Mục `3.2`, `3.3`, toàn văn Chương 1–5 | `OPEN (Cần viết lại văn phong)` |
| `ISS-23` | Chuẩn hóa trích dẫn và Tài liệu tham khảo (`Flyfood [2]`, dẫn `[3]`/`[4]`, bổ sung nguồn mục `2.4` và mục `4.3`) | Khớp 1-1 (`[1]–[15]`) giữa thân bài và cuối bài | Mở đầu, Chương 1–4, Tài liệu tham khảo | `OPEN (Cần chỉnh sửa báo cáo)` |
| `ISS-13` | Bổ sung bảng FR/NFR có kiểm chứng, ma trận phân quyền 6 cột, tách 23 Use Case nhỏ (`Bảng 3.8.1–3.8.23`) và Ma trận truy vết `RTM` | `Bảng 2.2–2.24` | Chương 3 (`Mục 3.3–3.4`) | `OPEN (Cần chỉnh sửa báo cáo)` |
| `ISS-14` | Chuẩn hóa bảng trách nhiệm xử lý, Từ điển dữ liệu đủ 40 bảng (`422` cột) và đặc tả API + `Phụ lục C` (`199` ánh xạ) | `Bảng 3.1–3.30`, `Phụ lục C` | Chương 3 (`Mục 3.1, 3.5, 3.6`), `Phụ lục C` | `OPEN (Cần chỉnh sửa báo cáo)` |
| `ISS-20` | Chuẩn hóa nội dung `19` sơ đồ quy trình và trạng thái nét đậm chữ lớn đặt ngang trang trong báo cáo chính | `Hình 2.2–2.14` | Chương 3 (`Hình 3.5, 3.11–3.26, 3.15`) | `RESOLVED (Đã vẽ xong 19 sơ đồ; chờ đưa vào báo cáo chính)` |
| `ISS-24` | Bổ sung ví dụ dữ liệu thật cho `28` màn hình Chương 4 và cột `Mức đáp ứng và giới hạn` trong `Bảng 5.1` | `Hình 3.10–3.15`, `Bảng 3.36` | Chương 4 (`Hình 4.1–4.28`) & Chương 5 | `OPEN (Cần chỉnh sửa báo cáo)` |
| `ISS-15` | Hoàn thiện khung kiểm thử Chương 4: `14` tiêu chí Đạt/Không đạt, UI đa kích thước, số liệu XML thật và `Phụ lục D` | `Bảng 3.32–3.35`, `Phụ lục D` | Chương 4 (`Mục 4.3`), `Phụ lục D` | `OPEN (Cần cập nhật & chạy lại test)` |
| `ISS-16` | Đính chính số liệu sai lệch trong báo cáo (`181 -> 182` JUnit, xóa nhận xét sai `R8 Bảng 3.16`, `199` API trên `38` controller) | Đồng bộ số liệu Chương 3–5 | Toàn văn báo cáo ĐATN | `OPEN (Cần đồng bộ)` |

### Nhóm B. Issue sửa lỗi và nâng cấp Mã nguồn BanquetHub

| Mã Issue | Tiêu đề | Tham chiếu SRS / Workflow | Phân hệ ảnh hưởng | Trạng thái |
| :--- | :--- | :--- | :--- | :--- |
| `ISS-01` | Giới hạn số lượng đơn tiệc nhận trong ngày và theo khung giờ | `CR-01`, `FR-EXT-02`, `BR-18`, `V24` | Admin Config, `BookingSettingsService`, Order Create | `DONE (Đã cài đặt từ V24)` |
| `ISS-02` | Giới hạn giờ nhận phục vụ tiệc theo cấu hình của Admin | `CR-01`, `FR-EXT-03`, `BR-19`, `V24` | Admin Config, `BookingSettingsService`, Checkout UI | `DONE (Đã cài đặt từ V24)` |
| `ISS-03` | Lưu lại các thực đơn tự tạo của khách hàng theo tài khoản | `CR-01`, `FR-EXT-01`, `BR-17`, `V24` | `CustomerSavedMenuController`, Menu Builder UI | `DONE (Đã cài đặt từ V24)` |
| `ISS-04` | Lệch khóa `sessionStorage` và thiếu `guestCount` khi tái tạo đơn từ lịch sử | `OrderDetailPage`, `MenuBuilderPage` | Customer Order Detail, Menu Builder | `PARTIAL (`OrderDetailPage` đã sửa; `MenuBuilderPage` còn lọc im lặng món `HIDDEN`)` |
| `ISS-05` | Chưa cộng `spoilageCost` vào `totalExpenses` trong `getProfitReport` | `FR-RPT-04`, `ProfitReportService` | Admin Profit Report (`P&L`) | `DONE (`ProfitReportService` dùng `totalMaterialCost`)` |
| `ISS-06` | Thiếu kiểm thử giao diện tự động, E2E, kiểm thử tải và nhật ký chạy 182 ca JUnit 5 hiện hành | `Verification / QA` | Frontend UI, Backend Surefire (`182 @Test`), Performance | `OPEN (Cần bổ sung)` |
| `ISS-07` | Chưa lưu cấu hình/URL triển khai Vercel & Render trong kho mã nguồn | `Deployment / Ops` | Infra, Vercel, Render, Production Env | `OPEN (Cần bổ sung)` |
| `ISS-08` | `ChatbotService` gợi ý `[MENU_ACTION]` chưa đối soát tồn kho nguyên liệu như `AiRecommendationService` | `FR-AI-04`, `ChatbotService` | AI Chatbot (`POST /api/v1/ai/chat`) | `OPEN (Cần đồng bộ)` |
| `ISS-09` | Đồng bộ luồng xác thực email OTP (`V22`) cho `Phase1IntegrationTest` và `Phase3IntegrationTest` | `V22`, `Phase1IntegrationTest`, `Phase3IntegrationTest` | Auth OTP & Test Suite | `DONE (Đã cập nhật OTP trong test)` |
| `ISS-10` | Thống nhất chính sách truy cập `GET /api/v1/payments/reference/{reference}` trong `Phase4IntegrationTest` | `SecurityConfig`, `PaymentService.reference`, `Phase4IntegrationTest` | Security & Payment Result Polling | `DONE (Chặn non-owner khi đăng nhập; mở ẩn danh cho polling)` |
| `ISS-11` | Sửa nhãn chú giải (`amount`) trên biểu đồ tròn cơ cấu chi phí ở `AdminDashboardPage` | `AdminDashboardPage.tsx` (`Pie` `nameKey="name"`) | Admin Dashboard (`PieChart` Legend) | `OPEN (Cần đổi `nameKey` sang `label` / chuẩn hóa payload)` |
| `ISS-12` | Khóa và mở khóa tài khoản người dùng theo lịch thiết lập trước | `users`, `AdminUserController`, `AdminUsersPage` | User Management & Scheduler | `OPEN (Chưa triển khai)` |
| `ISS-17` | Hoàn thiện `OrderService.cancelOrder` cho đơn chưa thanh toán: hỏi lại SePay khi còn phiên `PENDING`, lưu lý do hủy và gửi thư | `OrderService`, `SePayQueryService`, `EmailOutbox` (`V26`) | Orders, Payments, Email Outbox | `OPEN (Bài toán 1 - Yêu cầu sửa code)` |
| `ISS-18` | Bổ sung quy trình gửi yêu cầu hủy có lý do và Admin duyệt hủy hoàn tiền cho đơn đã thanh toán (`Hình 2.7` + `Phụ lục E` + `logic_01`) | `V26`, `order_cancellation_requests`, `CashFlowReportService` | Database `V26`, Orders, Stock, Reports | `OPEN (Bài toán 1 - Tài liệu sửa code)` |
| `ISS-19` | Bổ sung giao diện Khách hàng & Quản trị viên cho yêu cầu hủy có lý do, duyệt hoàn tiền và khóa tiến độ chế biến | `OrderDetailPage`, `AdminOrderDetailPage`, `AdminOrdersPage` | Frontend Customer & Admin UI | `OPEN (Bài toán 1 - Yêu cầu sửa code)` |
| `ISS-21` | Bổ sung giao diện và quy trình quản lý kho ghi nhận nguyên liệu hư hỏng kèm ảnh minh chứng (`V27` + `logic_02`) | `InventoryService`, `MediaUploadController`, `AdminIngredientsInventoryPage` | Inventory Module, Uploads, Reports | `OPEN (Bài toán 2 - Tài liệu sửa code)` |
| `ISS-22` | Đặt tiệc lập lịch giữ chỗ và lượng hàng ảo theo tuần tiệc diễn ra thay cho trừ kho vật lý hôm nay (`V28` + `logic_03`) | `StockReservationService`, `PaymentService`, `StockExportRequestService` | Reservations, Orders, Warehouse | `OPEN (Bài toán 3 - Tài liệu sửa code)` |
| `ISS-25` | Khôi phục múi giờ `Asia/Ho_Chi_Minh` tại `AuthService.java:30` và chạy lại đủ `12` lớp (`182` ca JUnit 5) lưu Surefire XML | `AuthService.java:30`, `BugFixesUnitTest` | Backend Auth & Test Suite | `OPEN (Cần sửa gấp trước khi chạy test)` |
| `ISS-27` | Hoàn thiện cấu hình Admin cho thời gian tiệc ở tương lai và cách hiện tại tối thiểu `X` giờ | `AdminBookingSettingsPage`, `BookingSettingsService`, `OrderService`, `ChatbotService` | Admin Config, Booking Validation, AI Chatbot | `PARTIAL (Đã có khung giờ & nhập minLeadTimeHours 1..720; cần hoàn thiện bật/tắt, trần tương lai và đồng bộ)` |
| `ISS-28` | Kiểm soát biên giá bán so với giá vốn, hoàn giá vốn khi hủy phiếu nhập và đồng bộ Báo cáo Lợi nhuận (`V26`–`V28`) | `DishFormModal`, `StockReceiptService`, `ProfitReportService` | Catalog Pricing, Inventory Costing, Profit Report | `OPEN (Cần bổ sung theo phân tích lợi nhuận & kiểm soát giá)` |
| `ISS-29` | Chọn loại bàn tiệc `6` người hoặc `10` người/bàn, co giãn định lượng theo `%` và Admin điều chỉnh giá hai loại bàn (`V31` - Pha cuối) | `BookingSettings`, `DishFormModal`, `OrderPreviewService`, `OrderService` | Catalog, Menus, Orders, Inventory, AI, Frontend | `OPEN (Pha 7 - Tích hợp sau cùng)` |

### Đối chiếu hiện trạng mã nguồn các Issue `ISS-01` đến `ISS-11`

Qua rà soát trực tiếp mã nguồn hiện tại trong kho lưu trữ:
- **`ISS-01`, `ISS-02`, `ISS-03`**: Đã cài đặt đầy đủ tại migration `V24__phase8_booking_settings_saved_menus_and_seed.sql`, `BookingSettingsService.java` và `CustomerSavedMenuController.java`. Các mô tả bên dưới của 3 issue này được giữ lại làm hồ sơ thiết kế ban đầu.
- **`ISS-04`**: `OrderDetailPage.tsx` đã truyền `guestCount` và dùng đúng khóa `banquethub_builder_draft`; điểm tồn đọng còn lại nằm tại `MenuBuilderPage.tsx` (chưa cảnh báo khi loại bỏ món `HIDDEN` lúc nạp lại bản nháp).
- **`ISS-05`**: `ProfitReportService.java` đã cộng `totalMaterialCost` (gồm chi phí xuất kho tiêu hao và điều chỉnh hao hụt) vào tổng chi phí lợi nhuận.
- **`ISS-09`, `ISS-10`**: Đã cập nhật bước xác thực OTP trong `Phase1IntegrationTest`, `Phase3IntegrationTest` và kiểm tra quyền chủ sở hữu trên `PaymentService.reference(...)` trong `Phase4IntegrationTest`; tổng số ca kiểm thử `@Test` hiện là **182** trên 12 tệp kiểm thử Backend.
- **`ISS-11`**: Vẫn tồn tại tại `AdminDashboardPage.tsx` dòng 515–562 (`<Pie nameKey="name" ...>` trong khi phần chú giải bên dưới phải dùng `{c.name || c.label}`).

---

## ISS-01: Giới hạn số lượng đơn tiệc nhận trong ngày và theo khung giờ (`FR-EXT-02`, `BR-18`)

- **Loại Issue:** Feature Request / Operational Control (Dự kiến - Phase 8)
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `DONE` (Đã hoàn tất triển khai tại `V24`, `BookingSettingsService.java` và giao diện cấu hình đặt tiệc)

### 1. Vấn đề và hiện trạng mã nguồn

Trong kiến trúc hiện tại, hệ thống mới kiểm tra đủ nguyên liệu tồn kho khi tạo đơn và chưa kiểm soát tổng số đơn tiệc diễn ra trong cùng một ngày hoặc cùng một ca phục vụ.

- Tại tầng truy vấn dữ liệu ([OrderRepository.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/repository/OrderRepository.java#L17-L56)), chưa có hàm đếm số lượng đơn hiện có theo ngày tổ chức (`event_date_time`) hoặc theo khung giờ.
- Tại tệp cấu hình ([application.yml](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/resources/application.yml#L65-L92)), không có tham số giới hạn số đơn tối đa theo ngày.
- Tại tầng xử lý đơn ([OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L171-L185), [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L354-L355)) và giao diện ([CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L382-L388)), hệ thống chỉ ràng buộc quy mô trên từng đơn riêng lẻ (`tableCount` từ `1` đến `500` bàn, `guestCount` từ `4 * tableCount` đến `15 * tableCount` khách) và khóa giữ nguyên liệu qua `reservationService.checkAndReserveStock(...)`.

Hệ quả là ngay cả khi kho còn đủ nguyên liệu, nhiều khách hàng đặt tiệc vào cùng một ngày cao điểm vẫn được hệ thống chấp nhận toàn bộ, dẫn tới nguy cơ quá tải nhân sự bếp, dụng cụ và điều phối vận chuyển.

### 2. Phạm vi thiết kế dự kiến (Chưa cài đặt)

- **Cấu hình quản trị động (Admin):** Cung cấp giao diện và API cho phép `ROLE_ADMIN` tự bật hoặc tắt cơ chế giới hạn, tự nhập hạn mức số đơn tối đa theo ngày và/hoặc theo khung giờ phục vụ, đồng thời chọn tập trạng thái đơn tính vào hạn mức (ví dụ `PENDING_PAYMENT`, `PAID`, `PREPARING`).
- **Dữ liệu và API dự kiến:** Bổ sung bảng cấu hình vận hành (`catering_booking_settings`) cùng các endpoint quản trị cấu hình (`/api/v1/admin/booking-settings`) và API tra cứu năng lực tiếp nhận theo ngày cho giao diện đặt tiệc (`/api/v1/orders/booking-availability`).
- **Kiểm soát đồng thời tại Backend:** Kiểm tra hạn mức tại bước xem trước (`POST /api/v1/orders/preview`) khi có thông tin thời gian tổ chức, và kiểm tra lại trong cùng giao dịch có cơ chế khóa phù hợp tại `OrderService.createOrder(...)` (`POST /api/v1/orders`) để hai yêu cầu đồng thời không tạo vượt ngưỡng Admin đã cài đặt.
- **Phản hồi trên Frontend:** Khi ngày hoặc khung giờ đạt ngưỡng, màn hình Checkout hiển thị thông báo rõ ràng lý do không thể nhận thêm đơn vào ngày đó và gợi ý khách chọn thời điểm khác.

### 3. Tiêu chí nghiệm thu (Acceptance Criteria)

1. Admin có thể bật, tắt và thay đổi ngưỡng số đơn tối đa trong ngày (hoặc theo ca) trên giao diện quản trị và lưu xuống cơ sở dữ liệu mà không cần sửa mã nguồn hay khởi động lại ứng dụng.
2. Khi số đơn thuộc tập trạng thái đang tính đạt ngưỡng thiết lập cho ngày `D`, yêu cầu `POST /api/v1/orders` mới cho ngày `D` bị từ chối với mã lỗi HTTP `400` hoặc `409` cùng thông báo nghiệp vụ rõ ràng.
3. Hai yêu cầu đặt tiệc gửi đồng thời tại thời điểm chỉ còn 1 suất trong ngày không cùng được tạo vượt quá giới hạn đã cấu hình.
4. Các đơn đã bị hủy (`CANCELLED`) hoặc hết hạn thanh toán (`EXPIRED`) tự động không chiếm suất nhận đơn của ngày đó.

---

## ISS-02: Giới hạn giờ nhận phục vụ tiệc theo cấu hình của Admin (`FR-EXT-03`, `BR-19`)

- **Loại Issue:** Feature Request / Scheduling Rule (Dự kiến - Phase 8)
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `DONE` (Đã hoàn tất triển khai tại `V24`, `BookingSettingsService.java` và giao diện cấu hình đặt tiệc)

### 1. Vấn đề và hiện trạng mã nguồn

Hệ thống hiện chưa có quy định về khung giờ mở cửa hoặc danh sách ca nhận phục vụ tiệc trong ngày, cho phép khách hàng gửi yêu cầu tổ chức tiệc vào bất kỳ giờ nào miễn là sau thời điểm đặt tối thiểu 24 giờ.

- Trên giao diện Checkout ([CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L87), [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L706-L717)), trường giờ đón khách dùng `<input type="time">` tự do với giá trị mặc định ban đầu là `'18:00'`.
- Tại Backend ([CreateOrderRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/CreateOrderRequest.java#L39-L41), [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L165-L170)) và kiểm tra client ([CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L368-L373)), hệ thống chỉ kiểm tra `@Future` và điều kiện `eventDateTime >= now.plusHours(24)` theo múi giờ Việt Nam (`Asia/Ho_Chi_Minh`).

Hệ quả là khách hàng có thể đặt giờ đón khách vào ban đêm hoặc ngoài giờ hoạt động thực tế của bếp và đội phục vụ, gây phát sinh bước liên hệ xác nhận lại hoặc từ chối thủ công.

### 2. Phạm vi thiết kế dự kiến (Chưa cài đặt)

- **Cấu hình khung giờ động (Admin):** Admin tự cấu hình giờ bắt đầu, giờ kết thúc nhận tiệc hợp lệ trong ngày hoặc danh sách ca phục vụ được phép chọn trên trang quản trị (không gán cứng giờ trong mã nguồn).
- **Đồng bộ dữ liệu sang Checkout:** Frontend lấy danh sách khung giờ hoặc khoảng giờ hợp lệ từ Backend khi mở `/checkout` để giới hạn lựa chọn của người dùng, đồng thời hiển thị chú thích rõ quy định giờ phục vụ hiện hành.
- **Kiểm tra kép ở Backend:** Tại `OrderService.createOrder(...)`, `eventDateTime` phải thỏa mãn đồng thời hai điều kiện theo múi giờ `Asia/Ho_Chi_Minh`: cách thời điểm đặt tối thiểu `24` giờ và nằm trong khoảng giờ hoặc ca phục vụ đang được Admin kích hoạt.

### 3. Tiêu chí nghiệm thu (Acceptance Criteria)

1. Admin có thể thêm, sửa hoặc bật/tắt khung giờ nhận phục vụ tiệc trên giao diện quản trị và cấu hình có hiệu lực ngay với các đơn đặt mới.
2. Khách hàng gọi API `POST /api/v1/orders` với giờ tổ chức nằm ngoài khung giờ hoặc ca đang bật bị Backend từ chối dù đã thỏa mãn điều kiện cách hiện tại trên `24` giờ.
3. Giao diện `/checkout` chỉ cho phép chọn hoặc cảnh báo ngay khi giờ nhập nằm ngoài khung giờ hợp lệ do Admin thiết lập.
4. Thay đổi cấu hình khung giờ mới không làm sai lệch hoặc vô hiệu hóa các đơn đã được tạo hợp lệ trước thời điểm thay đổi.

---

## ISS-03: Lưu lại các thực đơn tự tạo của khách hàng gắn với tài khoản (`FR-EXT-01`, `BR-17`)

- **Loại Issue:** Feature Request / Customer Personalization (Dự kiến - Phase 8)
- **Mức độ ưu tiên:** Trung bình
- **Trạng thái:** `DONE` (Đã hoàn tất triển khai tại `V24`, `CustomerSavedMenuController.java` và giao diện Menu Builder)

### 1. Vấn đề và hiện trạng mã nguồn

Chức năng tự phối thực đơn hiện tại chỉ giữ trạng thái tạm thời trong trình duyệt của phiên làm việc hiện hành, chưa lưu lâu dài xuống cơ sở dữ liệu theo tài khoản khách hàng.

- Tại các màn hình khách hàng ([MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx#L40), [MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx#L119), [MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx#L166-L177), [CatalogPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CatalogPage.tsx#L127), [DishDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/DishDetailPage.tsx#L37), [AiMenuPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/AiMenuPage.tsx#L222), [ChatbotWidget.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/components/chatbot/ChatbotWidget.tsx#L31)), cấu hình thực đơn tự tạo được ghi vào khóa `sessionStorage` mang tên `banquethub_builder_draft`.
- Ngay khi khách hàng đặt đơn thành công, [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L465) gọi `sessionStorage.removeItem(STORAGE_KEY)`, xóa toàn bộ danh sách món đang phối.
- Trong lược đồ cơ sở dữ liệu ([V5__phase3_menu_orders_reservation.sql](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/resources/db/migration/V5__phase3_menu_orders_reservation.sql#L14-L40)), cặp bảng `menus` và `menu_items` chỉ lưu thực đơn mẫu do Admin quản trị, không có cột liên kết chủ sở hữu `user_id` cho khách hàng.

Hệ quả là khách hàng đóng tab trình duyệt, đổi thiết bị hoặc hoàn tất một đơn tiệc sẽ mất toàn bộ cấu hình thực đơn đã tự phối hoặc tùy biến từ gợi ý AI và không có mục quản lý thực đơn cá nhân để tái sử dụng.

### 2. Phạm vi thiết kế dự kiến (Chưa cài đặt)

- **Mô hình dữ liệu tách biệt:** Tạo cặp bảng mới (`customer_saved_menus` và `customer_saved_menu_items`) liên kết `user_id` tới bảng `users`, tách biệt hoàn toàn với bảng thực đơn mẫu `menus` của Admin.
- **Chức năng và API dự kiến (`ROLE_USER`):** Khách hàng đã đăng nhập có thể đặt tên và lưu thực đơn đang phối từ `/menu-builder` hoặc phương án vừa chọn ở `/ai-menu`; xem danh sách, đổi tên, chỉnh sửa món, xóa thực đơn của chính mình qua nhóm endpoint `/api/v1/customer/saved-menus`.
- **Nạp lại và tính toán giá thời gian thực:** Khi nạp lại thực đơn cá nhân đã lưu vào `/menu-builder` hoặc `/checkout`, hệ thống đọc giá bán, trạng thái `ACTIVE`/`HIDDEN` của từng món và kiểm tra tồn kho khả dụng hiện hành từ CSDL (không dùng giá cũ tại thời điểm lưu nháp), đồng thời cảnh báo nếu có món đã ngừng phục vụ.
- **Bảo toàn lịch sử đơn cũ:** Chỉnh sửa hoặc xóa thực đơn cá nhân đã lưu không làm thay đổi dữ liệu snapshot (`order_items`) của các đơn đặt tiệc đã tạo trước đó.

### 3. Tiêu chí nghiệm thu (Acceptance Criteria)

1. Khách hàng đăng nhập bằng `ROLE_USER` có thể lưu cấu hình món và số phần/bàn từ `/menu-builder` thành một thực đơn cá nhân có tên tùy chọn, đăng xuất hoặc đổi trình duyệt vẫn xem và nạp lại được.
2. Khách hàng có thể xem danh sách, chỉnh sửa tên/món và xóa các thực đơn do chính mình tạo; truy cập hoặc chỉnh sửa thực đơn của `user_id` khác bị chặn với HTTP `403` hoặc `404`.
3. Thực đơn cá nhân của khách hàng không xuất hiện trong danh mục thực đơn mẫu công khai (`/menus`) và không trộn lẫn với dữ liệu quản trị tại `/admin/menus`.
4. Khi nạp thực đơn đã lưu có chứa món bị Admin chuyển sang `HIDDEN`, giao diện thông báo rõ món tạm ngừng phục vụ và tính tổng tiền theo đơn giá hiện hành của các món còn hoạt động.

---

## ISS-04: Lệch khóa `sessionStorage` và thiếu `guestCount` ở luồng tái tạo đơn tiệc từ lịch sử

- **Loại Issue:** Bug / Functional Sync (Phát hiện khi rà soát mã nguồn phục vụ báo cáo)
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `PARTIAL` (`OrderDetailPage.tsx` đã sửa dùng `banquethub_builder_draft` và truyền `guestCount`; `MenuBuilderPage.tsx` còn lọc im lặng món `HIDDEN`)

### 1. Hiện trạng mã nguồn
- Trong [OrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/OrderDetailPage.tsx#L125-L138), hàm `handleReorder` (nút *"Tái tạo đơn tiệc này"*) lưu bản nháp vào `sessionStorage.setItem('banquet_menu_builder_draft', JSON.stringify(draft))` và chỉ truyền `items`, `tableCount`, `menuId` (không truyền `guestCount`).
- Trong [MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx#L40) và các màn hình phối thực đơn khác (`CatalogPage.tsx`, `DishDetailPage.tsx`, `AiMenuPage.tsx`, `ChatbotWidget.tsx`, `CheckoutPage.tsx`), hệ thống đều đọc/ghi khóa `'banquethub_builder_draft'`.
- Ngoài ra, khi nạp bản nháp tại `MenuBuilderPage`, các món đã bị chuyển trạng thái `HIDDEN` hiện bị lọc bỏ âm thầm mà chưa có thông báo cho khách hàng.

### 2. Hướng xử lý dự kiến
1. Thống nhất `OrderDetailPage.tsx` ghi vào khóa `'banquethub_builder_draft'` và truyền kèm `guestCount`.
2. Hiển thị cảnh báo rõ trên `MenuBuilderPage` nếu đơn cũ có món đã ngừng phục vụ (`HIDDEN`).

---

## ISS-05: Chênh lệch cộng `spoilageCost` trong `totalExpenses` tại `ProfitReportService.getProfitReport`

- **Loại Issue:** Bug / Calculation Consistency
- **Mức độ ưu tiên:** Trung bình
- **Trạng thái:** `DONE` (`ProfitReportService.java` dòng 103 đã sử dụng `totalMaterialCost`)

### 1. Hiện trạng mã nguồn
- Tại [ProfitReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ProfitReportService.java#L63-L67), hàm `getProfitReport` tính `totalMaterialCost = materialCost.add(spoilageCost)` để tính `grossProfit = revenue.subtract(totalMaterialCost)`.
- Tuy nhiên tại dòng 103 cùng hàm ([ProfitReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ProfitReportService.java#L102-L108)), biến `totalExpenses` cộng `materialCost.add(payrollCost).add(opExpenses)` nên `estimatedProfit` chưa phản ánh khoản `spoilageCost` (dù `calculateMonthlyBreakdown` có cộng đủ).

### 2. Hướng xử lý dự kiến
1. Thay `materialCost` bằng `totalMaterialCost` tại dòng 103 của `ProfitReportService.java`.
2. Bổ sung ca kiểm thử đối chiếu số liệu tổng kỳ với tổng các tháng cho trường hợp có điều chỉnh giảm tồn kho.

---

## ISS-06: Bổ sung kiểm thử giao diện tự động, E2E, kiểm thử tải và cập nhật nhật ký chạy 182 ca JUnit 5

- **Loại Issue:** Quality Assurance / Testing Gap
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Chưa triển khai kiểm thử UI/E2E/tải; mã nguồn Backend hiện có 182 `@Test` trên 12 tệp)

### 1. Hiện trạng mã nguồn
- Backend (`backend/src/test/java/com/banquethub/`) hiện có 10 tệp kiểm thử với 173 `@Test` JUnit 5, nhưng thư mục `backend/target/` hiện chưa chứa `surefire-reports` cho phiên bản mới nhất (`README.md` đang ghi mốc 169 ca, `docs/ROADMAP.md` ghi mốc 157 ca).
- Frontend (`frontend/src/`) hiện chưa có tệp kiểm thử tự động nào (unit/component test hoặc E2E trình duyệt).
- Chưa có kịch bản đo tải (load testing) cho các luồng tranh chấp giữ kho và giới hạn gọi Gemini AI (`concurrentCallLimiter = new Semaphore(10)` trong `AiRecommendationService.java`).

### 2. Hướng xử lý dự kiến
1. Chạy lại toàn bộ `mvn test` trên PostgreSQL thử nghiệm và lưu báo cáo Surefire khớp mốc 173 ca.
2. Bổ sung kiểm thử giao diện cơ bản (Vitest / Testing Library), kiểm thử đầu cuối (Playwright) và kiểm thử tải cho đặt tiệc đồng thời.

---

## ISS-07: Lưu trữ cấu hình triển khai Vercel / Render và chuẩn hóa dịch vụ ngoài cho môi trường vận hành

- **Loại Issue:** Deployment / Operations
- **Mức độ ưu tiên:** Trung bình
- **Trạng thái:** `OPEN` (Đang dùng Sandbox và thiếu tệp cấu hình PaaS trong repo)

### 1. Hiện trạng mã nguồn
- Kho mã nguồn hiện có `backend/Dockerfile`, `frontend/Dockerfile`, `frontend/nginx.conf`, `infra/docker-compose.yml` và `infra/docker-compose.full.yml`, nhưng chưa lưu tệp cấu hình riêng cho Vercel (`vercel.json` rewrite SPA route) và Render (`render.yaml`) cũng như tài liệu URL/DB hosting thực tế.
- Cổng thanh toán đang cấu hình mặc định ở chế độ `SePay Sandbox`, chưa chuyển sang thông tin merchant production và đánh giá định lượng chất lượng gợi ý Gemini AI.

### 2. Hướng xử lý dự kiến
1. Bổ sung `frontend/vercel.json` xử lý SPA fallback khi truy cập trực tiếp route con trên Vercel và `render.yaml` (hoặc hướng dẫn biến môi trường Render/PostgreSQL Cloud).
2. Ghi nhận URL triển khai chính thức, cấu hình webhook HTTPS IPN production và thực hiện đánh giá định lượng chất lượng gợi ý thực đơn AI.

---

## ISS-08: Đồng bộ kiểm tra tồn kho nguyên liệu cho thẻ `[MENU_ACTION]` trong `ChatbotService`

- **Loại Issue:** Enhancement / Validation Consistency
- **Mức độ ưu tiên:** Trung bình
- **Trạng thái:** `OPEN` (Chưa triển khai trong mã nguồn hiện tại)

### 1. Hiện trạng mã nguồn
- Tại phân hệ gợi ý thực đơn (`/ai-menu`), [RecommendationValidationService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/RecommendationValidationService.java#L205-L229) tính nhu cầu nguyên liệu từ công thức món và đối chiếu tồn khả dụng qua `StockReservationService.getAvailableStocks(...)` (song chưa khóa giữ kho tại bước xem gợi ý).
- Trong khi đó, tại [ChatbotService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/ChatbotService.java#L168-L212), khi trích xuất thẻ `[MENU_ACTION]`, backend chỉ lọc theo danh sách món `ACTIVE` và đơn giá hiện hành từ `DishRepository`, chưa kiểm tra tồn kho nguyên liệu ngay trong phản hồi chat (tồn kho chỉ được kiểm tra sau khi người dùng chuyển sang `/menu-builder`).
- Ngoài ra, `ChatbotService` đang nhúng thông tin liên hệ/quy chuẩn mẫu trong system prompt (`1900 8899`, `cskh@banquethub.vn`) chưa đọc từ cấu hình động của cơ sở.

### 2. Hướng xử lý dự kiến
1. Gọi chung `RecommendationValidationService` hoặc `StockReservationService` cho danh sách `dishIds` của `[MENU_ACTION]` trong `ChatbotService` để cảnh báo sớm món thiếu nguyên liệu ngay trên khung chat.
2. Đưa thông tin hotline, email và quy chuẩn bàn tiệc vào cấu hình hệ thống thay vì gán tĩnh trong prompt.

---

## ISS-09: Đồng bộ luồng xác thực email OTP (V22) cho `Phase1IntegrationTest` và `Phase3IntegrationTest`

- **Loại Issue:** Test Maintenance / Regression
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `DONE` (Đã cập nhật bước lấy OTP và xác thực email trong mã nguồn kiểm thử hiện tại)

### 1. Hiện trạng mã nguồn
- Sau khi migration `V22__order_event_contact_and_email_verification.sql` và `AuthService.register(...)` áp dụng quy trình xác thực email bằng mã OTP (trả về `accessToken = null`, `emailVerificationRequired = true` đến khi hoàn tất `/api/v1/auth/verify-email`), hai bộ kiểm thử tích hợp viết trước đó chưa được cập nhật bước xác thực OTP:
  - [Phase1IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase1IntegrationTest.java#L108) (`userRegistrationAndLoginShouldSucceed`): kỳ vọng nhận ngay `$.data.accessToken` khác rỗng tại bước `/api/v1/auth/register`.
  - [Phase3IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase3IntegrationTest.java#L156-L185) (`createAndObtainSecondUserToken`): gọi `/api/v1/auth/login` ngay sau `/register` nên nhận token rỗng, làm `tc16_userIsolationCannotAccessOtherOrders` nhận HTTP `401` thay vì `201`, kéo theo biến tĩnh `userBOrderId` giữ giá trị `null` gây `NoSuchElementException` tại `tc19_recipeSnapshotImmutability` (dòng 897) và HTTP `500` chuyển kiểu tại `tc24_employeeAccessRestrictions` (dòng 993).

### 2. Hướng xử lý dự kiến
1. Cập nhật `Phase1IntegrationTest` và `Phase3IntegrationTest.createAndObtainSecondUserToken()` thực hiện bước đọc `verification_code` từ bảng `users` (hoặc gọi `/api/v1/auth/verify-email`) trước khi kiểm tra JWT và tạo đơn hàng.
2. Cô lập trạng thái test trong `Phase3IntegrationTest` để các ca sau không phụ thuộc biến tĩnh `userBOrderId` từ ca trước.

---

## ISS-10: Thống nhất chính sách truy cập `GET /api/v1/payments/reference/{reference}` trong `Phase4IntegrationTest`

- **Loại Issue:** Security & Test Alignment
- **Mức độ ưu tiên:** Trung bình
- **Trạng thái:** `DONE` (Đã thống nhất: `PaymentService.reference` chặn người dùng đã đăng nhập không phải chủ đơn, cho phép ẩn danh để polling `/payment/result`)

### 1. Hiện trạng mã nguồn
- Tại [SecurityConfig.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/common/config/SecurityConfig.java), endpoint `GET /api/v1/payments/reference/**` đang được mở `.permitAll()` để giao diện `/payment/result` polling trạng thái sau khi quay về từ SePay Sandbox.
- Trong khi đó, [Phase4IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase4IntegrationTest.java#L215-L224) (`ownershipAndRoleChecksProtectPayments`, dòng 222) kỳ vọng một người dùng khác gọi endpoint này sẽ bị chặn `4xx`, nhưng hệ thống trả về HTTP `200` (như thiết kế công khai hiện tại).

### 2. Hướng xử lý dự kiến
1. Xác định rõ hợp đồng bảo mật cho `/api/v1/payments/reference/{reference}` (yêu cầu đăng nhập + kiểm tra chủ sở hữu đơn hàng, hoặc dùng token tham chiếu rút gọn không lộ thông tin nhạy cảm).
2. Đồng bộ giữa `SecurityConfig` / `PaymentController` và assertion của `Phase4IntegrationTest` dòng 222.

---

## ISS-11: Sửa nhãn chú giải (`amount`) trên biểu đồ tròn cơ cấu chi phí ở `AdminDashboardPage`

- **Loại Issue:** Frontend UI Polish
- **Mức độ ưu tiên:** Thấp
- **Trạng thái:** `OPEN` (Quan sát trực tiếp trên ảnh chụp thực tế màn hình `18_admin_dashboard_kinh_doanh.png`)

### 1. Hiện trạng mã nguồn
- Trên màn hình `Bảng điều khiển kinh doanh & tài chính` (`/admin/dashboard`), khối biểu đồ tròn `Cơ cấu chi phí trong kỳ` (Recharts) hiển thị ba mục chú giải lặp chuỗi `amount`, `amount`, `amount` thay vì tên tiếng Việt của ba nhóm chi phí (giá vốn nguyên liệu, lương nội bộ, chi phí vận hành khác).

### 2. Hướng xử lý dự kiến
1. Cấu hình lại `nameKey` hoặc formatter của thành phần `Legend` / `Pie` trong `AdminDashboardPage` để hiển thị đúng nhãn từng khoản chi phí.
2. Đồng thời cân nhắc tách chunk bằng `React.lazy` (hiện toàn bộ Vite bundle cảnh báo dung lượng `1.898,73 kB` vượt ngưỡng `500 kB`).

---

## ISS-12: Khóa và mở khóa tài khoản người dùng theo lịch thiết lập trước

- **Loại Issue:** Feature Request / User Account Scheduling
- **Mức độ ưu tiên:** Trung bình
- **Trạng thái:** `OPEN` (Chưa triển khai trong mã nguồn hiện tại)

### 1. Vấn đề và hiện trạng mã nguồn

Hệ thống hiện chỉ hỗ trợ Admin khóa hoặc mở khóa tài khoản **thủ công ngay lập tức**, chưa có cơ chế đặt lịch khóa trước theo thời điểm định sẵn hoặc tự động mở khóa khi hết thời hạn tạm khóa.

- Tại bảng `users` ([V1__init_phase1_schema.sql](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/resources/db/migration/V1__init_phase1_schema.sql#L6-L16), [V21__user_management_enhancements.sql](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/resources/db/migration/V21__user_management_enhancements.sql#L6-L9), [V22__order_event_contact_and_email_verification.sql](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/resources/db/migration/V22__order_event_contact_and_email_verification.sql#L5-L8)) và thực thể [User.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/entity/User.java#L43-L62), tài khoản chỉ có cờ `active` (`BOOLEAN`). Chưa có cột mốc thời gian hẹn khóa/mở khóa hoặc bảng lưu lịch trình khóa tài khoản.
- Tại tầng điều phối và nghiệp vụ ([AdminUserController.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/controller/AdminUserController.java#L89-L101), [UserService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/service/UserService.java#L267-L286)), endpoint `PATCH /api/v1/admin/users/{id}/status` cập nhật trực tiếp `user.setActive(request.getActive())`; trường `reason` trong [UpdateUserStatusRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/dto/UpdateUserStatusRequest.java#L10) hiện cũng chưa được lưu xuống CSDL.
- Tại giao diện quản trị ([AdminUsersPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminUsersPage.tsx#L1135-L1186)), modal *Khóa / Mở khóa tài khoản* chưa có trường nhập thời điểm bắt đầu khóa hoặc thời điểm kết thúc khóa dự kiến.
- Toàn bộ tác vụ nền `@Scheduled` hiện hành chỉ gồm [EmailOutboxWorker.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/notifications/service/EmailOutboxWorker.java#L29) và [ReservationExpiryScheduler.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reservations/service/ReservationExpiryScheduler.java#L44), chưa có tác vụ nền thực thi chuyển trạng thái tài khoản theo lịch.

### 2. Phạm vi thiết kế dự kiến (Chưa cài đặt)

- **Cơ sở dữ liệu (Migration mới):** Bổ sung các trường (hoặc bảng lịch khóa riêng liên kết `user_id`) lưu thông tin lịch khóa theo múi giờ `Asia/Ho_Chi_Minh`: thời điểm dự kiến khóa (`scheduled_lock_at`), thời điểm tự động mở khóa (`scheduled_unlock_at`), lý do khóa (`lock_reason`), trạng thái lịch (`PENDING`, `EXECUTED`, `CANCELLED`) và người tạo lịch.
- **API & Tác vụ nền (Backend):**
  - Bổ sung endpoint cho `ROLE_ADMIN` thiết lập, chỉnh sửa hoặc hủy lịch khóa/mở khóa tài khoản trong module `users`, giữ nguyên ràng buộc không cho đặt lịch khóa chính tài khoản đang thao tác và không khóa tài khoản `ROLE_ADMIN` hoạt động cuối cùng.
  - Bổ sung `@Scheduled` worker định kỳ kiểm tra các bản ghi đến hạn để cập nhật `users.active` và lưu lý do khóa; đồng thời đảm bảo `JwtAuthenticationFilter` và `AuthService.login(...)` chặn ngay mọi phiên JWT sau khi tài khoản chuyển sang `active = false`.
- **Giao diện quản trị (Frontend):** Mở rộng modal trên `AdminUsersPage.tsx` cho phép Admin chọn chế độ *Khóa ngay* hoặc *Khóa theo lịch* (chọn ngày giờ bắt đầu khóa và tùy chọn thời điểm mở khóa lại), hiển thị trạng thái lịch đang chờ và nút hủy lịch trên danh sách/chi tiết tài khoản.

### 3. Tiêu chí nghiệm thu (Acceptance Criteria)

1. Admin có thể tạo lịch khóa trước (kèm tùy chọn hẹn giờ tự động mở khóa và lý do) cho tài khoản `ROLE_USER`, `ROLE_EMPLOYEE` hoặc `ROLE_ADMIN` khác mà không khóa ngay trước giờ hẹn.
2. Khi đến mốc `scheduled_lock_at`, tác vụ nền tự động chuyển `active = false`, làm vô hiệu các lần đăng nhập mới lẫn token JWT đang lưu ở client theo [JwtAuthenticationFilter.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/common/security/JwtAuthenticationFilter.java#L40).
3. Nếu có cấu hình `scheduled_unlock_at`, khi đến hạn mở khóa hệ thống tự động khôi phục `active = true` nếu Admin chưa hủy hoặc thay đổi lịch trước đó.
4. Hệ thống từ chối đặt lịch khóa đối với chính tài khoản Admin đang đăng nhập hoặc khi thao tác sẽ làm hệ thống không còn tài khoản `ROLE_ADMIN` nào hoạt động.

---

## ISS-13: Tách 23 bảng Use Case nhỏ, chuẩn hóa FR/NFR, Ma trận phân quyền 6 cột và Bảng truy vết RTM

- **Loại Issue:** Report Structure & Traceability Alignment
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Cần cập nhật `TranVanKhien-22014013-ĐATN-New.docx`)
- **Tham chiếu mẫu Quốc:** `Bảng 2.2` (Danh mục FR), `Bảng 2.3` (Ma trận quyền 6 cột), `Bảng 2.4–2.20` (17 bảng Use Case tách riêng), `Bảng 2.23` (NFR có phương pháp kiểm chứng), `Bảng 2.24` (RTM Truy vết thiết kế đến kiểm thử).

### 1. Hiện trạng & Lý do cần sửa
- `Bảng 3.5` (Yêu cầu chức năng) mới có 3 cột, không cho biết mỗi FR được kiểm thử ở đâu và chưa có dòng `FR-32` cho hủy hoàn tiền.
- `Bảng 3.6` (Yêu cầu phi chức năng) thiếu mã `NFR-01`..`NFR-08` và chưa phân tách phần đã kiểm Backend với phần chưa đo tải/độ trễ.
- `Bảng 3.14` (Ma trận phân quyền) trình bày dạng 2 cột văn xuôi, khó đối chiếu quyền đọc, ghi, chặn của từng vai trò trên cùng một nghiệp vụ.
- `Bảng 3.8` gộp 12/22 Use Case vào một bảng lớn, thiếu 10 ca sử dụng (`UC-02, 03, 06, 07, 11, 12, 14, 15, 18, 19`) và thiếu các mục `Tác nhân`, `Điều kiện trước`, `Kết quả`.
- Văn bản Chương 3 có nhắc tới ma trận truy vết nhưng thiếu hoàn toàn bảng `RTM`.

### 2. Nội dung cần sửa
1. Bổ sung cột `Cách kiểm tra / Nguồn kiểm chứng` vào `Bảng 3.5` (đủ `FR-01`..`FR-32`); đánh mã `NFR-01`..`NFR-08` kèm cột nguồn kiểm chứng vào `Bảng 3.6`.
2. Đổi `Bảng 3.14` sang ma trận 6 cột (`Nghiệp vụ`, `Khách truy cập`, `Khách hàng`, `Nhân viên`, `Quản trị viên`, `Hệ thống ngoài`).
3. Thay `Bảng 3.8` gộp bằng **23 bảng đặc tả nhỏ (`Bảng 3.8.1` đến `Bảng 3.8.23`)** theo khuôn 2 cột 5 dòng chuẩn bằng lời văn tự nhiên, và thêm `Bảng 3.8B` (RTM).

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Cấu trúc phần Phân tích yêu cầu của BanquetHub tương đồng hoàn toàn về khuôn mẫu với `Bảng 2.2–2.24` trong báo cáo Bùi Văn Quốc, mọi Use Case (`UC-01`..`UC-23`) có bảng riêng dễ tra cứu.

---

## ISS-14: Hoàn thiện bảng trách nhiệm xử lý, Từ điển dữ liệu đủ 40 bảng và danh mục 199 API (`Chương 3` & `Phụ lục C`)

- **Loại Issue:** Report Design Documentation Alignment
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Cần cập nhật `TranVanKhien-22014013-ĐATN-New.docx`)
- **Tham chiếu mẫu Quốc:** `Bảng 3.1` (Trách nhiệm các thành phần xử lý), `Bảng 3.2` (Trường dữ liệu chính quy trình đặt hàng), `Bảng 3.10–3.26` (Từ điển chi tiết từng bảng CSDL), `Bảng 3.28–3.30` (Xử lý API, vào/ra, mã HTTP) và `Phụ lục C` (Danh mục API).

### 1. Hiện trạng & Lý do cần sửa
- Chương 3 thiếu bảng trách nhiệm theo từng khối xử lý nghiệp vụ và bảng giải thích các trường dữ liệu cốt lõi đặt tiệc trước khi vào chi tiết CSDL.
- Mục `3.5.3` (`Bảng 3.10`) chỉ tóm tắt 9 nhóm trên 40 bảng ứng dụng (`422` cột từ `V1` đến `V25`), thiếu thông tin từng cột và khóa ngoại của 31 bảng còn lại.
- Mục `3.6` nêu con số `199` cặp phương thức nhưng thiếu bảng phân bước đặt tiệc, bảng vào/ra nhóm API, bảng mã HTTP và danh mục đối chiếu đầy đủ.

### 2. Nội dung cần sửa
1. Thêm `Bảng 3.1B` (trách nhiệm các khối xử lý) và `Bảng 3.2B` (trường dữ liệu cốt lõi).
2. Thay tóm tắt 9 nhóm bằng **Từ điển dữ liệu đầy đủ 40 bảng (`Bảng 3.10.1` đến `Bảng 3.10.40`)** dạng 4 cột (`Tên trường`, `Kiểu dữ liệu`, `Ràng buộc`, `Ý nghĩa`).
3. Bổ sung `Bảng 3.13B`, `Bảng 3.13C`, `Bảng 3.11B` và `Phụ lục C` (`Bảng C.1–C.2`) liệt kê đủ `199` ánh xạ phương thức/đường dẫn từ 38 Controller.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Toàn bộ 40 bảng CSDL và 199 API của BanquetHub được liệt kê đối chiếu minh bạch tương đương chuẩn Chương 3 và Phụ lục C của báo cáo tham khảo.

---

## ISS-15: Hoàn thiện khung kiểm thử Chương 4, ghi nhận số liệu XML thực tế, kiểm thử UI đa kích thước và `Phụ lục D`

- **Loại Issue:** Verification & Report Completeness Alignment
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Cần cập nhật `Chương 4` và chạy lại đủ 12 lớp test sau `ISS-25`)
- **Tham chiếu mẫu Quốc:** `Bảng 3.32` (Tiêu chí Đạt/Không đạt), `Bảng 3.33–3.34` (Thao tác & kết quả chức năng, kiểm thử giao diện đa kích thước), `Bảng 3.35` (Tổng hợp đánh giá kiểm thử) và `Phụ lục D` (`Bảng D.1`, `Bảng D.2`, `Hình D.1–D.5`).

### 1. Hiện trạng & Lý do cần sửa
- Chương 4 hiện chưa có bảng tiêu chí `Đạt / Không đạt` tường minh cho 14 ca thủ công (`9` chức năng + `5` bảo mật) và chưa có bảng kiểm thử UI đa độ rộng màn hình (`320 px` đến `1440 px`).
- Nhật ký thực tế trong `backend/target/surefire-reports/*.xml` hiện ghi nhận: `6` lớp ngày `02/12/2026` đạt `111/111`, `BugFixesUnitTest` ngày `05/12/2026` đạt `3/4` (lỗi 1 ca do `ISS-25`), và `5` lớp (`67` ca) chưa có tệp XML mới; kiểm tra TypeScript `npx tsc --noEmit` thoát mã `0` và `4` API công khai trả HTTP `200`.

### 2. Nội dung cần sửa
1. Bổ sung `Bảng 4.3B` (14 tiêu chuẩn Đạt/Không đạt), `Bảng 4.4B` (6 độ rộng UI từ `320 px` đến `1440 px`, giữ trạng thái `CHƯA KIỂM CHỨNG` đến khi chạy thực tế) và `Bảng 4.7B` (Tổng hợp kiểm thử toàn hệ thống).
2. Cập nhật `Bảng 4.6` ghi trung thực kết quả từng lớp từ Surefire XML và bổ sung `Phụ lục D` (`Bảng D.1` đối chiếu CSDL trước/sau, `Bảng D.2` nhật ký từng lượt kiểm thử).

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Người đọc phân biệt rõ phần đã đo đạt (`114` ca JUnit có XML + `tsc` + `4` API HTTP `200`), ca lỗi cần sửa (`1`) và phần chưa chạy (`67` ca JUnit chưa XML mới, `9` ca chức năng, `5` ca bảo mật, `6` độ rộng UI).

---

## ISS-16: Đính chính các số liệu sai lệch giữa bản thảo báo cáo và mã nguồn thực tế

- **Loại Issue:** Documentation Consistency Bug
- **Mức độ ưu tiên:** Trung bình
- **Trạng thái:** `OPEN` (Đã đối soát mã nguồn, chờ sửa vào DOCX)
- **Tham chiếu mẫu Quốc:** Nguyên tắc số liệu khớp nhất quán giữa phân tích, triển khai và đánh giá (`Bảng 3.35–3.36`).

### 1. Hiện trạng & Lý do cần sửa
- `Bảng 4.6` và `Chương 5` ghi `181` ca JUnit 5 (do ghi `Phase9` có 4 ca), trong khi mã nguồn có **`182`** `@Test` trên 12 tệp (`Phase9AuditFixesIntegrationTest` có `5` ca `tc01–tc05`).
- Dòng `R8` trong `Bảng 3.16` nhận xét nút xuất CSV dòng tiền chưa khớp API máy chủ, nhưng thực tế [AdminCashFlowReportPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminCashFlowReportPage.tsx#L69) truyền `'cash-flow'` và [ReportExportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ReportExportService.java#L59-L61) đã hỗ trợ cả `CASHFLOW` lẫn `CASH-FLOW`.
- Hai lỗi nhỏ còn tồn đọng chưa được phản ánh rõ đúng hiện trạng là `ISS-04` (`MenuBuilderPage.tsx` dòng `177–186`) và `ISS-11` (`Hình 4.17`).

### 2. Nội dung cần sửa
1. Sửa mọi mốc `181` thành `182` ca JUnit 5; xóa nhận xét sai ở dòng `R8 Bảng 3.16`.
2. Ghi nhận đúng phạm vi lỗi còn lại của `ISS-04`, `ISS-11` và `ISS-25` trong Chương 4 và Chương 5.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Toàn văn báo cáo thống nhất `182` ca kiểm thử Backend, `199` ánh xạ API, `40` bảng CSDL và không còn nhận xét mâu thuẫn với mã nguồn.

---

## ISS-17: Hoàn thiện luồng hủy đơn trước thanh toán trong `OrderService.cancelOrder`

- **Loại Issue:** Backend Bug / Incomplete Logic
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Yêu cầu sửa code dự án; thuộc Bài toán 1 / `V26`)
- **Tham chiếu mẫu Quốc:** `Hình 2.7` (Quy trình xử lý và hủy đơn), `Mục 3.2.2.6` (Hủy đơn hàng và cập nhật trạng thái).

### 1. Hiện trạng & Lý do cần sửa
- Tại [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L473-L570), hệ thống đang chặn hủy nếu còn giao dịch SePay đang chờ chưa hết hạn, buộc khách chờ hết `15` phút dù chỉ vừa mở rồi đóng trang QR; đồng thời chưa lưu lý do hủy, thời điểm, người hủy trực tiếp trên bảng `orders` và [EmailOutboxService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/notifications/service/EmailOutboxService.java#L36) chặn gửi thư khi đơn chưa thanh toán đủ.

### 2. Nội dung cần sửa
1. Khi khách gửi hủy đơn `PENDING_PAYMENT` còn phiên SePay đang chờ, gọi [SePayQueryService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payments/service/SePayQueryService.java#L1-L69) hỏi lại cổng: nếu đã thu thì chặn hủy và quyết toán `PAID`; nếu chưa thu thì đóng phiên cũ, hoàn giữ chỗ, hoàn ưu đãi và hủy ngay.
2. Lưu `cancellation_reason`, `cancelled_at`, `cancelled_by` lên bảng `orders` và xếp hàng gửi thư xác nhận hủy (`ORDER_CANCELLED`).

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Khách hàng hủy được ngay đơn chưa trả tiền (kể cả vừa mở trang QR) kèm lý do bắt buộc và nhận thư xác nhận, nhưng không hủy nhầm đơn cổng SePay vừa thu tiền.

---

## ISS-18: Mở rộng chức năng gửi yêu cầu hủy có lý do và Admin duyệt hủy hoàn tiền cho đơn đã thanh toán (`V26`)

- **Loại Issue:** Feature Request / Cancellation & Refund Workflow
- **Mức độ ưu tiên:** Rất cao
- **Trạng thái:** `OPEN` (Đã đặc tả kèm sơ đồ logic `logic_01`; chưa sửa code)
- **Tham chiếu mẫu Quốc:** `Hình 2.7` (Hai lối hủy từ khách hàng và cửa hàng), `Phụ lục E` (`Bảng E.1`: `order_cancellation_requests`).

### 1. Hiện trạng & Lý do cần sửa
- [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L532-L534) từ chối mọi yêu cầu hủy sau khi đã thu tiền. Hệ thống thiếu bảng `order_cancellation_requests`, chưa khóa [OrderFulfillmentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderFulfillmentService.java#L18-L33) khi đơn đang chờ duyệt hủy và [CashFlowReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/CashFlowReportService.java#L36-L39) chưa cộng khoản chi hoàn tiền.

### 2. Nội dung cần sửa
1. Cài đặt migration `V26` (`order_cancellation_requests`, cột lý do hủy trên `orders`, sự kiện email hủy/từ chối/hoàn tiền) theo đặc tả tại [BAO_CAO_YEU_CAU_SUA_CODE_CHUC_NANG_HUY_DON.md](file:///c:/DATN---Book-catering-services/source_code/docs/report/BAO_CAO_YEU_CAU_SUA_CODE_CHUC_NANG_HUY_DON.md) và sơ đồ [logic_01_order_cancellation_refund.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/logic_01_order_cancellation_refund.png).
2. Mở `7` API gửi/xem/duyệt/từ chối/hoàn tiền, khóa bước chuyển `PREPARING`/`COMPLETED` trong lúc chờ duyệt hủy, cho phép Quản trị chọn phương án hoàn giữ hàng tuần tiệc hoặc giữ chi phí khi bếp đã xuất nấu, và cộng khoản hoàn tiền vào Báo cáo Dòng tiền.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Đơn đã trả tiền (chưa hoàn thành) gửi được yêu cầu hủy kèm lý do; bếp không thể chuyển tiếp bước chế biến khi đang chờ duyệt; khi Admin duyệt thì trạng thái đơn và thanh toán chuyển `CANCELLED`/`REFUNDED` kèm mã chứng từ, cập nhật đúng tồn giữ tuần và Dòng tiền.

---

## ISS-19: Bổ sung giao diện Khách hàng và Quản trị viên cho yêu cầu hủy đơn, duyệt hoàn tiền và hiển thị lý do hủy

- **Loại Issue:** Frontend Enhancement
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Phụ thuộc `ISS-17` và `ISS-18`)
- **Tham chiếu mẫu Quốc:** `Mục 3.2.2.6` và `Phụ lục E` (Theo dõi trạng thái hủy/hoàn tiền trên chi tiết đơn và màn hình quản trị).

### 1. Hiện trạng & Lý do cần sửa
- [OrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/OrderDetailPage.tsx#L172-L184) và [AdminOrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminOrderDetailPage.tsx#L53-L61) chỉ cho hủy khi `PENDING_PAYMENT && UNPAID` và chặn nút khi còn phiên chờ thanh toán.

### 2. Nội dung cần sửa
1. Mở nút Hủy kèm lý do cho đơn `PENDING_PAYMENT`, nút Gửi yêu cầu hủy & hoàn tiền cho đơn `PAID`/`PREPARING` và khung theo dõi trạng thái duyệt trên `OrderDetailPage`.
2. Bổ sung hàng chờ duyệt hủy, lựa chọn hoàn giữ hàng/chi phí và nhập mã tham chiếu hoàn tiền trên `AdminOrdersPage`/`AdminOrderDetailPage`; khóa nút chuyển tiến độ bếp khi đang chờ duyệt hủy; cập nhật lọc `REFUNDED` ở `AdminPaymentsPage` và dòng chi hoàn tiền ở `AdminCashFlowReportPage`.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Khách hàng và Quản trị viên thao tác trọn vẹn quy trình gửi yêu cầu hủy, xét duyệt, hoàn tiền và xem lại lý do hủy trên giao diện cả desktop lẫn mobile.

---

## ISS-20: Chuẩn hóa và vẽ lại toàn bộ 19 sơ đồ trạng thái, sơ đồ quy trình nét đậm chữ lớn có swimlane

- **Loại Issue:** Diagram Quality & Style Alignment
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `RESOLVED` (Đã vẽ lại `19` sơ đồ SVG/PNG `2x`, kiểm tra hình ảnh sạch)
- **Tham chiếu mẫu Quốc:** Phong cách đen trắng swimlane nét đậm, rẽ nhánh hình thoi, lời văn tự nhiên không tên hàm tại `Hình 2.2–2.14`.

### 1. Hiện trạng & Lý do cần sửa
- Nhiều sơ đồ cũ trong `TranVanKhien-22014013-ĐATN-New.docx` bị thu gọn thành 3–4 hộp dọc, thiếu nhánh ngoại lệ/đối soát trên `Hình 3.15`, chữ nhỏ khó đọc trên trang A4 đứng và chứa tên hàm/biến.

### 2. Nội dung đã hoàn tất
- Đã vẽ mới `19` sơ đồ (`proc_01`..`16`, `state_01`..`03`) tại [BanquetHub_So_do_quy_trinh_va_trang_thai](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/), viết chi tiết đối chiếu trong [BAO_CAO_RA_SOAT_VA_VE_LAI_SO_DO_TRANG_THAI_QUY_TRINH.md](file:///c:/DATN---Book-catering-services/source_code/docs/report/BAO_CAO_RA_SOAT_VA_VE_LAI_SO_DO_TRANG_THAI_QUY_TRINH.md) và nhúng vào Phần 4 của tài liệu DOCX mẫu.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Thay toàn bộ hình cũ bằng `19` sơ đồ mới trên trang A4 nằm ngang trong `TranVanKhien-22014013-ĐATN-New.docx`.

---

## ISS-21: Bổ sung giao diện và quy trình kho ghi nhận nguyên liệu hư hỏng kèm ảnh minh chứng (`V27`)

- **Loại Issue:** Inventory Enhancement / Loss Evidence Tracking
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Đã đặc tả kèm sơ đồ logic `logic_02`; chưa sửa code)
- **Tham chiếu mẫu Quốc:** Tiêu chuẩn kiểm soát chứng từ, trạng thái duyệt và đối chiếu lịch sử thay đổi (`Bảng 3.21` `stock_adjustments` + chứng từ kèm theo như hủy nhập `V25`).

### 1. Hiện trạng & Lý do cần sửa
- Tại [AdminIngredientsInventoryPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminIngredientsInventoryPage.tsx#L645-L750), hộp thoại *"Điều Chỉnh Tồn Kho Thủ Công"* mới có ô số lượng thay đổi và ô lý do chữ tự do, chưa có ô tải ảnh minh chứng mặc dù máy chủ đã có sẵn dịch vụ tải ảnh tại [MediaUploadController.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/common/controller/MediaUploadController.java#L28-L75).
- Bảng `stock_adjustments` chưa có phân loại chuẩn, chưa bắt buộc ảnh minh chứng khi báo hỏng, chưa có luồng nhân viên báo hỏng chờ Admin duyệt và chưa chụp cứng đơn giá bình quân tại thời điểm phát sinh hư hỏng.

### 2. Nội dung cần sửa (`V27`)
1. Mở rộng `stock_adjustments` (`adjustment_category`, `evidence_image_url`, `unit_cost_snapshot`, `approval_status`, `reviewed_by`, `reviewed_at`) theo thiết kế [YEU_CAU_SUA_MA_NGUON_BANQUETHUB.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/YEU_CAU_SUA_MA_NGUON_BANQUETHUB.docx) (Mục `2.2`) và sơ đồ [logic_02_inventory_spoilage_evidence.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/logic_02_inventory_spoilage_evidence.png).
2. Tái sử dụng `POST /api/v1/uploads/images` trên hộp thoại kho để bắt buộc đính kèm ảnh chụp thực tế khi chọn loại hư hỏng; mở luồng nhân viên gửi phiếu Chờ duyệt và Admin kiểm ảnh trước khi trừ tồn vật lý, chốt đơn giá lúc hỏng cho Báo cáo Lợi nhuận.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Phiếu báo nguyên liệu hỏng không có ảnh bị chặn ở cả giao diện lẫn máy chủ; chỉ sau khi Admin kiểm ảnh và duyệt thì tồn vật lý mới giảm, ảnh xem lại được ngay trên bảng lịch sử biến động kho và chi phí hao hụt trên P&L cố định theo thời điểm hỏng.

---

## ISS-22: Tách kho vật lý thực tế và lập lịch giữ chỗ, lượng hàng ảo theo tuần tiệc diễn ra (`V28`)

- **Loại Issue:** Architecture / Weekly Virtual Stock Scheduling
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Đã đặc tả kèm sơ đồ logic `logic_03`; chưa sửa code)
- **Tham chiếu mẫu Quốc:** Mô hình quản trị vòng đời giữ tồn tách biệt giữa cam kết đặt trước và xuất kho thực tế.

### 1. Hiện trạng & Lý do cần sửa
- Bộ giữ chỗ tại [StockReservationService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reservations/service/StockReservationService.java#L141-L200) và [StockReservationRepository.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reservations/repository/StockReservationRepository.java#L28-L45) đang kiểm tra khả dụng dựa trên tồn kho vật lý hôm nay bất kể ngày tổ chức tiệc (`event_date_time`) cách đó nhiều tuần; đồng thời [PaymentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payments/service/PaymentService.java#L297-L337) trừ ngay tồn kho vật lý hiện tại khi khách trả tiền. Điều này chặn nhầm đơn tuần tương lai và làm lệch lượng nguyên liệu phục vụ các bữa tiệc ngay trong tuần này.

### 2. Nội dung cần sửa (`V28`)
1. Tách thành hai lớp độc lập: Kho vật lý thực tế (chỉ tăng khi nhập kho thật, chỉ trừ khi bếp xuất nấu thật theo đợt hoặc duyệt trừ hàng hỏng thật) và Lịch giữ chỗ cùng lượng hàng ảo tính theo tuần diễn ra tiệc (Thứ Hai đến Chủ Nhật chứa `event_date_time`) theo thiết kế [YEU_CAU_SUA_MA_NGUON_BANQUETHUB.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/YEU_CAU_SUA_MA_NGUON_BANQUETHUB.docx) (Mục `2.3`) và sơ đồ [logic_03_weekly_virtual_stock_allocation.png](file:///c:/DATN---Book-catering-services/source_code/docs/diagram/BanquetHub_So_do_quy_trinh_va_trang_thai/png/logic_03_weekly_virtual_stock_allocation.png).
2. Bước tạo đơn kiểm tra hạn mức/cung ứng của riêng tuần tiệc để khóa giữ ảo `15` phút; thanh toán thành công chỉ chuyển giữ chỗ sang đã chốt giữ hàng ảo cho tuần tiệc đó và bật cảnh báo kế hoạch nhập hàng tuần; đến tuần tiệc khi thủ kho xuất nấu thật mới trừ kho vật lý.

### 3. Phân tích phạm vi ảnh hưởng và phương án xử lý theo từng phân hệ

| Phân hệ / Tệp bị ảnh hưởng | Tác động khi chuyển sang giữ hàng ảo theo tuần | Phương án xử lý chi tiết |
| :--- | :--- | :--- |
| CSDL & Thực thể giữ chỗ (`stock_reservations`, `ReservationStatus`, `StockReservationRepository.java`) | Bảng `stock_reservations` hiện chỉ có `ACTIVE`, `RELEASED`, `EXPIRED`, `CONSUMED`, `FULFILLED`, chưa gắn tuần tiệc và chưa phân biệt giữa giữ ảo tuần tương lai với đã xuất kho thật. | Bổ sung cột tuần tiệc (`event_week_start`, `event_week_end`) và trạng thái `WEEKLY_COMMITTED` (đã trả tiền, chốt giữ hàng ảo cho tuần tiệc nhưng chưa trừ `current_stock`); lưu `FULFILLED` khi bếp xuất nấu thật. Bổ sung ngưỡng năng lực cung ứng theo tuần cho nguyên liệu. |
| Xem trước & Tạo đơn (`OrderPreviewService.java`, `OrderService.java`, `MenuBuilderPage.tsx`, `CheckoutPage.tsx`) | Hiện đối chiếu `current_stock - activeReserved` trên kho hôm nay cho mọi đơn (`OrderPreviewService` dòng `195–212`), khiến đơn tuần sau bị chặn nếu hàng tươi hôm nay bằng `0`; `MenuBuilderPage` chưa có ngày tiệc khi gọi preview. | Với tiệc trong tuần hiện tại: kiểm tra theo `tồn vật lý - lượng giữ tuần này`. Với tiệc tuần tương lai: kiểm tra theo `hạn mức cung ứng tuần - lượng giữ tạm và đã chốt của riêng tuần đó`. Khi `MenuBuilderPage` chưa chọn ngày tiệc, tách nhãn *"tồn kho hiện tại"* và đối chiếu lại khi chọn ngày ở Checkout. |
| Thanh toán & Đối soát (`PaymentService.java`) | Hàm `consume(...)` (dòng `297–337`) đang trừ ngay `current_stock`, ghi `StockMovement (EXPORT)` và chèn `order_ingredient_consumptions` ngay lúc `PAID`, làm sụt tồn kho hiện tại cho tiệc tuần sau. | Tách bước thu tiền khỏi bước xuất kho: lúc `PAID` chỉ chuyển giữ chỗ sang `WEEKLY_COMMITTED` theo tuần tiệc và sinh cảnh báo thiếu hàng cần nhập cho tuần đó; chỉ trừ `current_stock` khi xuất nấu thật. Nếu IPN đến trễ sau hạn `15` phút, kiểm tra lại năng lực tuần tiệc thay vì tồn kho hôm nay. |
| Xuất kho nhiều đợt & Phục vụ (`StockExportRequestService.java`, `OrderFulfillmentService.java`, `AdminStockExportsPage.tsx`) | `StockExportRequestService.issueBatch` (dòng `130–218`) đang trừ `current_stock` nhưng không đóng `stock_reservations`, dễ gây trừ kho hai lần nếu kết hợp luồng cũ; `OrderFulfillmentService` chưa kiểm tra xuất kho khi sang `PREPARING`. | Giao hoàn toàn thao tác trừ `current_stock` thật và ghi `order_ingredient_consumptions` cho bước xuất kho gắn `order_id`, đồng thời chuyển phần giữ ảo sang `FULFILLED`. Khi bấm `PREPARING`/`COMPLETED` mà chưa có phiếu xuất, tự kiểm tra và yêu cầu xuất đủ hoặc báo thiếu hàng vật lý. |
| Điều chỉnh kho & Hủy nhập (`InventoryService.java`, `StockReceiptService.java`) | `InventoryService.adjustStock` (dòng `198–205`) và `cancelConfirmedReceipt` đang so sánh tồn kho với `activeReserved` chung, dễ bị lượng giữ của tiệc tháng sau chặn thao tác hủy hàng hỏng tuần này. | Chỉ cộng lượng giữ `ACTIVE` và `WEEKLY_COMMITTED` thuộc **tuần hiện tại** khi tính ngưỡng sàn bảo vệ tồn vật lý lúc kiểm kê/hủy nhập. |
| **Báo cáo Lợi nhuận & Tổng quan kho (`ProfitReportService.java`, `InventoryReportService.java`, `DashboardService.java`)** | Báo cáo hiện lọc cả doanh thu `A` và giá vốn `B` theo ngày khách trả tiền (`paid_at`). Khi khách trả đủ 100% tiền cuối tháng 3 (`28/03`) cho tiệc tổ chức đầu tháng 4 (`05/04`), tiền đã vào ngay nhưng tháng 4 mới xuất kho nấu thật: giữ công thức cũ sẽ làm tháng 3 có doanh thu `A` nhưng giá vốn `B = 0`, đội ảo lãi tháng 3 và lỗ ảo tháng 4. | Tách rạch ròi: Báo cáo Dòng tiền vẫn ghi nhận tiền thu thực tế theo `paid_at` (`28/03`); còn Báo cáo Lợi nhuận chuyển sang ghi nhận đồng bộ Doanh thu `A` và Giá vốn xuất kho `B` theo ngày diễn ra tiệc / xuất nấu (`event_date_time` của đơn đã thu tiền hoặc đã hoàn tất), kèm nhóm hiển thị riêng *"Doanh thu nhận trước chờ tổ chức"* cho các đơn tuần tương lai chưa xuất kho. |
| Hủy đơn hoàn tiền (`ISS-18`) & AI/Chatbot (`MenuCandidateService.java`, `RecommendationValidationService.java`, `ChatbotService.java`) | Khi hủy đơn tuần sau (chưa xuất kho), nếu cộng nhầm vào `current_stock` sẽ làm phình kho ảo; mô-đun AI/Chatbot đang kiểm tồn hôm nay (`getAvailableStocks`) và mô tả cố định giữ kho trung tâm. | Hủy đơn `WEEKLY_COMMITTED` chỉ giải phóng lượng giữ ảo của riêng tuần tiệc đó (chỉ hoàn kho thật nếu đã xuất qua `StockExportRequest`). Truyền `eventDateTime` vào bộ gợi ý AI để kiểm khả dụng theo tuần và cập nhật câu trả lời Chatbot. |
| Giao diện Quản trị giữ kho (`AdminReservationsPage.tsx`) & Bộ kiểm thử (`182 @Test`) | Màn hình hiện chỉ hiển thị tồn khả dụng phẳng (`availableStock`), chưa thấy nhu cầu cần nhập theo từng tuần; các test Phase 3–7 đang kiểm tra trừ kho ngay khi `PAID`. | Bổ sung lọc theo **Tuần tiệc (Thứ Hai–Chủ Nhật)** với 4 cột (`Tồn vật lý hiện có`, `Đang giữ tuần này`, `Đã chốt tuần sau`, `Cần nhập bổ sung`); cập nhật test tích hợp tách riêng ca tuần hiện tại và ca tuần tương lai. |

### 4. Kết quả mong muốn (Tiêu chí Đạt)
- Đơn đặt cho các tuần sau không bị chặn khi tồn thực phẩm tươi hôm nay bằng `0` nhưng năng lực cung ứng tuần sau còn cho phép; đơn đã trả tiền của tuần sau không làm sụt tồn kho vật lý hiện tại và màn hình quản trị hiển thị rõ lượng cần nhập bổ sung cho từng tuần.

---

## ISS-23: Chuẩn hóa trích dẫn và Tài liệu tham khảo theo mẫu Bùi Văn Quốc

- **Loại Issue:** Citation & Reference Integrity
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Cần cập nhật `TranVanKhien-22014013-ĐATN-New.docx`)
- **Tham chiếu mẫu Quốc:** Chuẩn trích dẫn khớp 1-1 (`[1]–[15]`) giữa thân bài/bảng biểu và Danh mục Tài liệu tham khảo.

### 1. Hiện trạng & Lý do cần sửa
- Hàng `Flyfood` trong `Bảng 1.1` chưa gắn số `[2]`; văn bản mục `1.2` chưa giới thiệu nguồn `[3]` (`PasGo`), `[4]` (`MISA CukCuk`) trước bảng; toàn bộ mục công nghệ `2.4.1–2.4.8` và mục kiểm thử `4.3` (trừ `[17]` SePay Sandbox) hiện thiếu trích nguồn tài liệu chính thức; các quy tắc lặp lại ở Chương 3 chưa dẫn chéo `[6]`, `[10]–[16]` và thiếu ghi chú nguồn hiện vật nội bộ.

### 2. Nội dung cần sửa
1. Gắn `[2]` vào ô `Flyfood` trong `Bảng 1.1` và thêm `2–3` câu dẫn nguồn `[3]`, `[4]` ở mục `1.2`.
2. Bổ sung tài liệu chính thức cho mục `2.4.1–2.4.8` (`Spring Boot`, `React`, `TypeScript`, `OpenLayers`, `OpenPDF`, `OpenAPI`, `Recharts`, `Flyway`) và mục `4.3` (`ISTQB CTFL v4.0.1`, `JUnit 5 User Guide`) vào cuối bài và gắn số trích dẫn vào đúng đoạn tương ứng.
3. Gắn dẫn chéo `[6]`, `[10]–[16]` và chú thích nguồn nội bộ (`V1–V25`, `38` Controller, `target/surefire-reports/*.xml`) dưới các bảng tổng hợp Chương 3 và 4.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- `100%` nhận định kỹ thuật, số liệu đối chiếu đối thủ và tiêu chí kiểm thử có trích dẫn rõ ràng, toàn bộ danh mục `[n]` cuối bài khớp 1-1 với thân bài.

---

## ISS-24: Bổ sung ví dụ minh họa dữ liệu thật cho 28 màn hình Chương 4 và cột giới hạn trong `Bảng 5.1`

- **Loại Issue:** UI Evidence & Objective Evaluation Alignment
- **Mức độ ưu tiên:** Trung bình
- **Trạng thái:** `OPEN` (Cần cập nhật Chương 4 và Chương 5 trong DOCX)
- **Tham chiếu mẫu Quốc:** Cách minh họa `Hình 3.10–3.15` kèm số tiền/trạng thái cụ thể trong văn bản và `Bảng 3.36` (Đánh giá mục tiêu theo bằng chứng gồm cột giới hạn).

### 1. Hiện trạng & Lý do cần sửa
- Phần mô tả `Hình 4.1–4.28` trong bản thảo mới nêu chức năng nút bấm chung chung, không nêu ví dụ số liệu thực tế trên ảnh; còn `Bảng 5.1` mới có 3 cột, chưa đánh giá mức đáp ứng và giới hạn của từng mục tiêu.

### 2. Nội dung cần sửa
1. Giữ đủ `28` ảnh và bổ sung ngay dưới mỗi hình mục đích nghiệp vụ kèm ví dụ dữ liệu thật khớp ảnh chụp (đã biên soạn đủ tại `Bảng 5.1M–5.3M` trong Phần 5 của tài liệu Word yêu cầu).
2. Bổ sung cột thứ tư `Mức đáp ứng và giới hạn` vào `Bảng 5.1` đối chiếu thẳng từ bằng chứng Chương 4.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Người chấm đọc mô tả từng hình đối chiếu được ngay với con số hiển thị trên ảnh, và `Bảng 5.1` phản ánh trung thực phạm vi đạt cũng như giới hạn còn lại.

---

## ISS-25: Khôi phục múi giờ `Asia/Ho_Chi_Minh` tại `AuthService.java:30` và chạy lại đủ 12 lớp kiểm thử Backend

- **Loại Issue:** Blocking Test Bug
- **Mức độ ưu tiên:** Rất cao
- **Trạng thái:** `OPEN` (Lỗi đang tồn tại trên tệp chưa commit)
- **Tham chiếu mẫu Quốc:** Chuẩn nhật ký kiểm thử sạch từ mã nguồn thực thi (`Bảng D.2`).

### 1. Hiện trạng & Lý do cần sửa
- [AuthService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/auth/service/AuthService.java#L30) đang đặt `VN_ZONE = ZoneId.of("Asia/HA_NOI")` (mã múi giờ không hợp lệ), làm ca `forgotPasswordAndResetPasswordFlow` trong `BugFixesUnitTest` bị lỗi khi chạy ngày `05/12/2026`. Đồng thời `5` tệp kiểm thử (`67` ca) chưa có tệp Surefire XML cập nhật.

### 2. Nội dung cần sửa
1. Sửa `"Asia/HA_NOI"` thành `"Asia/Ho_Chi_Minh"`.
2. Chạy lại toàn bộ `mvn test` cho đủ `12` lớp (`182` ca `@Test`) và lưu nhật ký XML vào báo cáo Chương 4 / `Phụ lục D`.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Toàn bộ `182/182` ca JUnit 5 đạt `0` lỗi trên `12` tệp XML để làm nguồn dẫn chứng xác thực cho Chương 4.

---

## ISS-26: Sửa văn phong từ kiểu *"văn bản AI mô tả dự án"* sang văn phong bài báo cáo ĐATN (ảnh dẫn chứng Mục `3.2.1.1` & `Bảng 3.3`)

- **Loại Issue:** Academic Report Prose & Tone Correction
- **Mức độ ưu tiên:** Rất cao
- **Trạng thái:** `OPEN` (Cần viết lại các đoạn mô tả nén từ khóa ở Chương 1–5)
- **Tham chiếu mẫu Quốc:** Cách diễn đạt phân tích bài toán nghiệp vụ trước rồi mới rút ra chức năng thiết kế tại `Mục 2.1.3–2.2` của [Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/m%E1%BA%ABu%20b%C3%A1o%20c%C3%A1o%20tham%20kh%E1%BA%A3o/Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx).
- **Ảnh dẫn chứng:** [media_1796444153715_5f89d240.jpg](file:///C:/Users/Lenovo/.gemini/antigravity/brain/c904643b-1faf-40ee-a4b2-9f0139be5386/.user_uploaded/media_1796444153715_5f89d240.jpg) (được nhúng làm `Hình 1.1` trong [YEU_CAU_CHINH_SUA_BAO_CAO_DATN_BANQUETHUB.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/YEU_CAU_CHINH_SUA_BAO_CAO_DATN_BANQUETHUB.docx)).

### 1. Hiện trạng & Lý do cần sửa
Qua kiểm tra trực tiếp Mục `3.2.1.1` và `Bảng 3.3` trong ảnh chụp bạn cung cấp:
1. **Đứng ở góc nhìn tổng kết dự án đã làm xong giữa chương Phân tích yêu cầu:** Tiêu đề bảng ghi *"Bảng 3.3. Tổng hợp phạm vi chức năng **đã cài đặt** theo từng phân hệ"*. Trong một báo cáo ĐATN, Mục `3.2` phải trình bày ranh giới bài toán và nhu cầu nghiệp vụ mà hệ thống phải đáp ứng, không phải liệt kê lại phần mềm vừa viết xong.
2. **Câu văn rời rạc `8–12` chữ và liệt kê từ khóa nén:** Các câu *"Đặt tiệc, giữ nguyên liệu và thanh toán cùng dựa trên thông tin của một đơn. Công lương và báo cáo dùng dữ liệu vận hành của cơ sở."* và các ô bảng như *"Gợi ý có cấu trúc, chatbot, dự toán, lịch và sức chứa, địa điểm, mã giảm giá, tạo đơn và giữ kho"* là cách AI tóm tắt tính năng cho người đọc kỹ thuật, không dẫn giải được quy trình vận hành dịch vụ nấu tiệc.
3. **Nhắc siêu dữ liệu cấu trúc kiểu AI tóm tắt dự án:** Những đoạn liền kề (`3.2.1.2`, `3.3.1`) dùng các câu *"Ma trận kèm báo cáo liên kết yêu cầu với sơ đồ và ca kiểm thử"*, *"với kết quả thử nghiệm trình bày ở Chương 4"*, *"FR-09 cho khách xem trước... FR-10 ghi đơn..."* thay cho mạch văn phân tích thiết kế liền mạch.

### 2. Nội dung cần sửa
1. Chuyển giọng văn tại Mục `3.2`, `3.3`, `3.5`, `3.6` và Chương 4 từ *"AI mô tả dự án đã cài đặt"* sang văn phong phân tích bài toán thực tế: nêu bài toán của cơ sở đặt tiệc -> quy tắc nghiệp vụ cần kiểm soát -> giới thiệu bảng/sơ đồ.
2. Đổi tiêu đề *"Phạm vi đã cài đặt"* ở `Bảng 3.3` thành *"Phạm vi chức năng của hệ thống"* và thay các cụm từ khóa nén bằng câu giải thích hành vi nghiệp vụ đầy đủ như `Mục 2.1.3` và `Mục 2.2` trong báo cáo Bùi Văn Quốc.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Người đọc nhận diện đúng văn phong bài báo cáo ĐATN phân tích hệ thống theo trình tự bài toán -> yêu cầu -> thiết kế -> kiểm chứng, không còn cảm giác đọc bản ghi chú dự án do AI tóm tắt.

---

## ISS-27: Hoàn thiện cấu hình Admin tự đặt quy tắc thời gian tiệc ở tương lai và cách hiện tại tối thiểu `X` giờ

- **Loại Issue:** Feature Enhancement / Admin Scheduling Rule (`catering_booking_settings`)
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `PARTIAL` (Đã có ô nhập `minLeadTimeHours` từ `1..720` giờ trong `V24` và `AdminBookingSettingsPage`; cần hoàn thiện công tắc bật/tắt, ngưỡng trần tương lai và đồng bộ toàn luồng)
- **Liên kết nghiệp vụ:** Bổ trợ cho `ISS-02` (khung giờ phục vụ) và `ISS-22` (`V28` giữ kho theo tuần tiệc).

### 1. Hiện trạng mã nguồn và điểm còn thiếu
Qua kiểm tra mã nguồn hiện hành:
1. **Phần đã cài đặt:**
   - Giao diện quản trị ([AdminBookingSettingsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminBookingSettingsPage.tsx#L360-L371)) đã có ô *"Đặt trước tối thiểu (giờ)"* (`minLeadTimeHours`, giới hạn `1..720`).
   - Máy chủ ([UpdateBookingSettingsRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/UpdateBookingSettingsRequest.java#L49-L52), [BookingSettingsService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/BookingSettingsService.java#L225-L240)) kiểm tra `eventDateTime` phải lớn hơn thời điểm hiện tại (`now`) và tối thiểu `now + minLeadTimeHours` theo múi giờ `Asia/Ho_Chi_Minh`.
   - Giao diện đặt tiệc ([CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L159-L179)) đọc động `minLeadTimeHours` từ API công khai để kiểm tra ngày/giờ trước khi gửi đơn.
2. **Phần chưa hoàn thiện cần bổ sung:**
   - **Thiếu công tắc bật/tắt độc lập quy tắc lead time:** Hiện công tắc bật/tắt ở Card 2 ([AdminBookingSettingsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminBookingSettingsPage.tsx#L327-L337)) chỉ bật/tắt kiểm tra khung giờ/ca (`serviceHoursEnabled`), chưa cho phép Admin bật/tắt riêng việc kiểm tra khoảng cách tối thiểu `X` giờ (hoặc đặt `X = 0` giờ khi nhận tiệc gấp trong ngày) và chưa cho cấu hình giới hạn tối đa bao nhiêu ngày ở tương lai (ví dụ `maxAdvanceBookingDays`).
   - **Còn giá trị `24 giờ` cố định ngoài `BookingSettingsService`:** Nhánh dự phòng trong [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L186-L192) và câu trả lời chính sách trong [ChatbotService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/ChatbotService.java#L281) vẫn ghi cứng `24 giờ` thay vì đọc động `minLeadTimeHours`.
   - **Thiếu kiểm tra sớm ở trang Tự phối & tách thông báo quá khứ với thiếu giờ chuẩn bị:** [MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx) chưa kèm mốc ngày/giờ dự kiến khi xem trước; [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L172-L179) gộp chung thông báo lỗi quá khứ và chưa đủ `X` giờ thành một câu *"cách hiện tại tối thiểu X giờ"*.

### 2. Nội dung cần sửa
1. **Mở rộng cấu hình quản trị (`catering_booking_settings`, `BookingSettingsService.java`, `AdminBookingSettingsPage.tsx`):**
   - Bổ sung cờ bật/tắt quy tắc `leadTimeEnabled`, cho phép đặt `minLeadTimeHours` từ `0` giờ trở lên (khi `X = 0` vẫn bắt buộc `eventDateTime > now` theo múi giờ Việt Nam), và thêm trường `maxAdvanceBookingDays` để Admin giới hạn tiệc chỉ được đặt tối đa trong tương lai bao nhiêu ngày (phối hợp với lịch tuần tiệc của `V28`).
2. **Đồng bộ kiểm tra và phản hồi thông báo ở Backend/Frontend/Chatbot:**
   - Tại [BookingSettingsService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/BookingSettingsService.java#L225-L240) và [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L172-L179): tách rõ thông báo *"Thời gian tổ chức tiệc phải ở tương lai"* khi chọn mốc quá khứ với thông báo *"Cần đặt trước tối thiểu X giờ"* hoặc *"Vượt quá giới hạn đặt trước N ngày"*.
   - Đồng bộ [ChatbotService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/ChatbotService.java#L273-L284) lấy `minLeadTimeHours` động từ `BookingSettingsService` khi trả lời khách hàng.
3. **Cập nhật bộ kiểm thử:** Bổ sung ca kiểm thử trong `Phase8ExtensionIntegrationTest` khi Admin đổi `minLeadTimeHours` sang giá trị `X` khác `24` (ví dụ `48` giờ hoặc `6` giờ), kiểm tra từ chối đơn quá khứ và đơn nhỏ hơn `X` giờ, chấp nhận đơn từ `X` giờ trở lên.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Admin chủ động bật/tắt và chỉnh được số giờ tối thiểu `X` (cũng như số ngày tối đa ở tương lai) ngay trên `/admin/booking-settings` mà không sửa mã nguồn.
- Mọi đơn đặt ở quá khứ luôn bị chặn cả ở giao diện lẫn API; đơn hợp lệ ở tương lai nhưng nhỏ hơn `X` giờ bị từ chối rõ lý do đúng theo giá trị `X` hiện hành của Admin, và Chatbot thông tin đồng nhất với cấu hình đó.

---

## ISS-28: Nâng cấp kiểm soát giá bán món, hoàn giá vốn khi hủy phiếu nhập và đồng bộ Báo cáo Lợi nhuận

- **Loại Issue:** Cost Control & Financial Reporting Accuracy
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Cần sửa mã nguồn Backend và giao diện Admin)

### 1. Hiện trạng & Vấn đề cần làm rõ
1. **Kiểm soát giá bán món ăn mới chỉ kiểm ở ngưỡng cứng `1.000 VND`:** Giao diện [DishFormModal.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/features/admin/DishFormModal.tsx#L244-L257) và [CatalogService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/catalog/service/CatalogService.java#L421-L429) đã cho phép sửa giá từng món, nhưng hộp thoại chưa tự tính giá vốn công thức của món từ `avg_unit_cost` nguyên liệu nên Admin dễ đặt nhầm giá bán thấp hơn giá vốn; đồng thời chưa có bảng lưu lịch sử các lần thay đổi giá bán.
2. **Hủy phiếu nhập chưa đảo ngược lại giá vốn bình quân:** Tại [StockReceiptService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/inventory/service/StockReceiptService.java#L268-L291), khi Admin hủy một phiếu nhập đã xác nhận (do nhập nhầm giá hoặc sai hàng), hệ thống hoàn lại tồn kho `current_stock` nhưng giữ nguyên `avg_unit_cost` đang bị giá nhập sai kéo lệch.
3. **Báo cáo Lợi nhuận (`ProfitReportService.java`) chưa khớp 4 tình huống nâng cấp:**
   - **Tổn thất hàng hỏng (`V27`):** Đang nhân `ABS(sa.quantity_change) * i.avg_unit_cost` theo giá vốn hiện hành thay vì đơn giá cố định tại lúc phát sinh hỏng ([ProfitReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ProfitReportService.java#L55-L60), `#L190-L193`).
   - **Lệch tháng khi giữ hàng ảo theo tuần (`V28`):** Dù khách trả 100% tiền ngay khi đặt tiệc, nếu đơn ngày `28/03` đặt cho tiệc tổ chức ngày `05/04` thì theo `V28` sang tháng 4 mới xuất kho nấu thật. Công thức hiện tại lọc cả doanh thu `A` và giá vốn `B` theo `paid_at` sẽ làm tháng 3 có doanh thu `A` nhưng giá vốn `B = 0`.
   - **Đơn hủy và hoàn tiền (`V26`):** Chưa tách hạch toán doanh thu phạt hủy giữ lại (khi hoàn tiền nhỏ hơn tổng đơn) và phần giá vốn nguyên liệu đã xuất nấu không thu hồi được của đơn `REFUNDED`.
   - **Chi tiết theo món/đơn:** Mới tổng hợp theo tháng, chưa xem được biên lợi nhuận từng món ăn hoặc từng đơn đặt tiệc.

### 2. Hướng sửa chi tiết
1. **Giao diện và dịch vụ kiểm soát giá món (`DishFormModal.tsx`, `CatalogService.java`, migration mới):**
   - Trong [DishFormModal.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/features/admin/DishFormModal.tsx), tự động tính theo thời gian thực ngay dưới ô đơn giá bán: `Giá vốn ước tính = SUM(định lượng * avgUnitCost)`, `Lãi gộp dự kiến` và `% biên lãi gộp`; bật cảnh báo nổi bật nếu giá bán thấp hơn giá vốn nguyên liệu.
   - Bổ sung bảng lịch sử đổi giá (`dish_price_histories`) lưu giá cũ, giá mới, người sửa, lý do và thời điểm sửa.
2. **Đảo ngược `avg_unit_cost` khi hủy phiếu nhập (`StockReceiptService.java`):**
   - Trong `cancelConfirmedReceipt`, tính đảo ngược lại giá vốn bình quân: `Giá vốn cũ = (Tồn hiện tại * Giá vốn hiện tại - Lượng phiếu hủy * Đơn giá phiếu) / (Tồn hiện tại - Lượng phiếu hủy)` (khi tồn còn lại `> 0`, hoặc đặt về `0` khi tồn về `0` nếu không còn phiếu nhập trước đó; kiểm tra trường hợp đã có xuất kho xen giữa để ghi chênh lệch điều chỉnh nếu cần).
3. **Nâng cấp Báo cáo Lợi nhuận (`ProfitReportService.java` & `AdminProfitReportPage.tsx`):**
   - **Chuẩn hóa mốc thời gian với `V28`:** Chuyển Báo cáo Lợi nhuận sang ghi nhận đồng bộ Doanh thu `A` và Giá vốn xuất kho `B` của đơn đã thanh toán theo `event_date_time` (đã phục vụ / xuất kho trong kỳ); hiển thị thêm thẻ riêng *"Doanh thu nhận trước chờ tổ chức"* cho các đơn `PAID` có ngày tiệc ở tuần sau (trong khi Báo cáo Dòng tiền vẫn giữ nguyên theo `paid_at` để phản ánh tiền vào két).
   - **Chốt giá vốn hàng hỏng (`V27`):** Đổi câu truy vấn tổn thất sang `SUM(ABS(sa.quantity_change) * COALESCE(sa.unit_cost_snapshot, i.avg_unit_cost))` và chỉ tính các phiếu đã được Admin duyệt (`APPROVED`).
   - **Bổ sung hạch toán đơn hủy (`V26`) & chi tiết biên lợi nhuận:** Cộng phần phí phạt hủy giữ lại (nếu có) và phần chi phí nguyên liệu hao hụt không thể hoàn kho của các đơn hủy sau thanh toán; bổ sung bảng đối chiếu biên lợi nhuận theo từng món và từng đơn tiệc.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Admin thấy ngay giá vốn và cảnh báo lỗ ngay lúc chỉnh giá món ăn; hủy phiếu nhập sai giá đưa `avg_unit_cost` về đúng giá trị thực.
- Báo cáo Lợi nhuận phản ánh khớp cặp Doanh thu và Giá vốn của cùng bữa tiệc (không bị ảo lãi khi đơn cuối tháng đặt cho đầu tháng sau), cố định số liệu hao hụt lịch sử và tính đủ các đơn hủy/hoàn tiền.

---

## ISS-29: Chọn loại bàn `6` người hoặc `10` người/bàn, co giãn định lượng theo `%` và Admin điều chỉnh giá hai loại bàn

- **Loại Issue:** Feature Upgrade / Menu Scaling & Dual Table Pricing (Dự kiến: Pha 7 / `V31`, tích hợp sau cùng)
- **Mức độ ưu tiên:** Cao
- **Trạng thái:** `OPEN` (Đã chốt kiến trúc kế hoạch, triển khai sau Pha 6)

### 1. Hiện trạng & Vấn đề cần làm rõ
1. **Hệ thống đang cố định chuẩn bàn `10` khách và không co giãn định lượng:** Trong [V2__seed_demo_catalog.sql](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/resources/db/migration/V2__seed_demo_catalog.sql#L34), [OrderPreviewService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderPreviewService.java#L142-L173) và [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L212-L291), đơn giá món và công thức `recipe_items.quantity` đều tính theo 01 phần cố định (`tableCount × quantityPerTable`), còn `guestCount` chỉ kiểm tra trong khoảng `[4 × tableCount, 15 × tableCount]`. Khách hàng không thể chọn loại bàn `6 người/bàn` hoặc `10 người/bàn`.
2. **Thiếu cấu hình phần trăm tăng định lượng và giá ở phía Quản trị:** Quản trị viên chưa có công cụ cấu hình `%` tăng định lượng khi chuyển từ mốc chuẩn `6 người/bàn` lên `10 người/bàn`, cũng như chưa chỉnh được đơn giá riêng cho bàn `6` khách và bàn `10` khách trên từng món ăn tại [DishFormModal.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/features/admin/DishFormModal.tsx).
3. **Lệch tham số mặc định ở mô-đun AI:** [AiMenuRecommendationRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/dto/AiMenuRecommendationRequest.java#L29) và [AiMenuPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/AiMenuPage.tsx#L103) mặc định `guestsPerTable = 6`, trong khi [MenuCandidateService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/MenuCandidateService.java#L84) chỉ nhân nhu cầu nguyên liệu với `tableCount`.

### 2. Hướng sửa chi tiết (`V31` - tích hợp sau Pha 6)
1. **Cơ sở dữ liệu (`V31__table_size_scaling_and_pricing.sql`):**
   - `catering_booking_settings`: thêm `table10_portion_increase_percent NUMERIC(5,2) NOT NULL DEFAULT 60.00` và `table10_price_increase_percent NUMERIC(5,2) NOT NULL DEFAULT 60.00` (đều kiểm `BETWEEN 0 AND 200`).
   - `dishes`: đổi nghĩa `price` thành đơn giá gốc **bàn `6` khách (`100%`)** và thêm `price_table_10 NUMERIC(15,2) NULL` (cho phép Admin ghi đè giá bàn `10` khách trên từng món; nếu `NULL` thì hệ thống tự quy đổi theo `table10_price_increase_percent` làm tròn bội số `1.000 VNĐ`). Thêm cột đối chiếu loại bàn trên `dish_price_histories` nếu ghi nhận lịch sử giá bàn `10`.
   - `orders`: thêm `guests_per_table INT NOT NULL DEFAULT 6 CHECK (guests_per_table IN (6, 10))`, `portion_scale_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00`, `price_scale_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00` làm snapshot bất biến cho đơn đặt (các đơn lịch sử cũ được backfill `guests_per_table = 10`, `portion_scale_percent = 0`, `price_scale_percent = 0`).
   - `customer_saved_menus`: thêm `default_guests_per_table INT NOT NULL DEFAULT 6 CHECK (default_guests_per_table IN (6, 10))`.
   - Quy đổi dữ liệu mẫu `dishes.price` và `recipe_items.quantity` từ quy mô `10` người cũ về mốc `6` người (`× 0.60`, làm tròn giá `1.000đ` và định lượng `3` chữ số thập phân) hoặc lưu giá bàn `10` tương ứng.
2. **Backend:**
   - Chuẩn hóa helper dùng chung giữa `OrderPreviewService`, `OrderService`, `MenuService`, `CustomerSavedMenuService` và `MenuCandidateService`: khi `guestsPerTable = 6` áp hệ số `1.0000`, khi `guestsPerTable = 10` nhân định lượng nguyên liệu với `(1 + table10PortionIncreasePercent / 100)` (làm tròn `3` số thập phân) và dùng `priceTable10` (nếu có) hoặc giá quy đổi làm tròn `1.000đ`.
   - Cập nhật biên `guestCount`: bàn `6` nhận `[4 × tableCount, 7 × tableCount]`; bàn `10` nhận `[8 × tableCount, 12 × tableCount]`.
3. **Frontend (Quản trị & Khách hàng):**
   - [AdminBookingSettingsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminBookingSettingsPage.tsx): cấu hình `%` tăng định lượng nguyên liệu và `%` tăng giá bán mặc định cho bàn `10` khách.
   - [DishFormModal.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/features/admin/DishFormModal.tsx): cho phép Admin chỉnh trực tiếp giá bàn `6` khách và tùy chọn chỉnh riêng giá bàn `10` khách, hiển thị đối chiếu công thức nguyên liệu và cảnh báo lỗ ở cả hai quy mô bàn.
   - [CatalogPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CatalogPage.tsx), [DishDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/DishDetailPage.tsx), [MenuDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuDetailPage.tsx), [MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx), [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx), [AiMenuPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/AiMenuPage.tsx): bổ sung chọn loại bàn `6 người/bàn` hoặc `10 người/bàn`, hiển thị định lượng và giá theo loại bàn đã chọn, đồng thời in rõ nhãn loại bàn trên màn hình chi tiết đơn hàng và xuất kho.

### 3. Kết quả mong muốn (Tiêu chí Đạt)
- Admin cấu hình được `%` co giãn định lượng/giá chung và chỉnh trực tiếp giá bàn `6` lẫn giá bàn `10` từng món mà không làm lệch chi phí hay biên lãi của đơn cũ.
- Khách hàng chọn bàn `6` người hoặc bàn `10` người ở mọi điểm vào (`MenuBuilderPage`, `Menus`, `CheckoutPage`, `AiMenuPage`) thấy giá bán và kiểm tra tồn kho cập nhật đúng theo hệ số thực tế.


