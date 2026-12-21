# Tài liệu viết lại hệ thống bảng biểu và mô tả bảng biểu, hình ảnh báo cáo BanquetHub

Tài liệu này viết lại toàn bộ hệ thống bảng biểu (`Bảng 0.1`–`0.2`, `Bảng 1.1`–`Bảng 5.1`, `24` bảng đặc tả Use Case `3.8.1`–`3.8.24`, `6` bảng mô tả biểu đồ lớp `3.8C.1`–`3.8C.6`, từ điển `41` bảng `3.10.1`–`3.10.41`, `Phụ lục C` `214` API và `Phụ lục D`) cùng phần câu dẫn, tiêu đề và đoạn phân tích cho các bảng biểu và hình ảnh (`Hình 3.1` đến `Hình 3.34` và `Hình 4.1` đến `Hình 4.28`) trong [TranVanKhien-22014013-ĐATN-New.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/TranVanKhien-22014013-%C4%90ATN-New.docx). Nội dung chuẩn hóa cấu trúc theo [Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/m%E1%BA%ABu%20b%C3%A1o%20c%C3%A1o%20tham%20kh%E1%BA%A3o/Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx), tuân thủ quy định trình bày của Trường Đại học Phenikaa trong [HUONG_DAN_TRINH_BAY_DAKLTN.md](file:///c:/DATN---Book-catering-services/source_code/docs/report/HUONG_DAN_TRINH_BAY_DAKLTN.md) và đồng bộ số liệu đã kiểm chứng trực tiếp từ mã nguồn hiện hành (`V1`–`V27`, `41` bảng ứng dụng, `40` controller, `214` ánh xạ API, `207` ca JUnit 5, `36` ca Vitest).

---

## Phần 1. Quy chuẩn trình bày và số liệu đã kiểm chứng

### 1.1. Quy chuẩn viết lại bảng biểu và mô tả hình ảnh theo báo cáo tham khảo

Khi đưa nội dung từ tài liệu này vào tệp Word chính thức, mỗi bảng biểu và hình ảnh tuân theo năm quy tắc sau:

1. **Vị trí và định dạng tiêu đề:** Tiêu đề bảng ghi phía trên bảng theo mẫu `Bảng X.Y: <Tên bảng>`; tiêu đề hình ghi phía dưới hình theo mẫu `Hình X.Y. <Tên hình>`. Cả hai tiêu đề đặt cỡ chữ `13`, in nghiêng trong Microsoft Word theo quy định tại [HUONG_DAN_TRINH_BAY_DAKLTN.md](file:///c:/DATN---Book-catering-services/source_code/docs/report/HUONG_DAN_TRINH_BAY_DAKLTN.md).
2. **Dẫn chiếu số hiệu trực tiếp:** Trong văn bản phải gọi rõ `Bảng X.Y` hoặc `Hình X.Y`, không dùng cụm `bảng dưới đây` hoặc `hình sau`.
3. **Cấu trúc ba phần quanh mỗi bảng và hình:** Đoạn trước bảng/hình nêu mục đích cần làm rõ; bảng/hình cung cấp dữ liệu hoặc minh họa; đoạn sau bảng/hình nêu kết luận, quy tắc ràng buộc, số liệu cụ thể hoặc giới hạn phạm vi quan sát, không lặp lại nguyên văn tiêu đề.
4. **Định dạng số liệu tiếng Việt:** Dùng dấu chấm (`.`) phân cách hàng nghìn và dấu phẩy (`,`) phân cách phần thập phân (ví dụ `116.970.000`, `2.135.384`).
5. **Tách bạch dữ liệu kiểm chứng và phần chưa kiểm chứng:** Các hạng mục đã có nhật ký chạy trên mã nguồn (`207` ca JUnit trong `target/surefire-reports/*.xml`, `36` ca Vitest, ảnh chụp SePay Sandbox ngày `03/12/2026`) ghi nhận kết quả thực tế; các kịch bản chạy tay toàn trình trên trình duyệt và 6 khung nhìn từ `320 px` đến `1440 px` giữ nguyên nhãn `CHƯA KIỂM CHỨNG` cho đến khi có biên bản thực thi riêng.

### 1.2. Tổng hợp các điểm cập nhật so với bản thảo cũ

Đối chiếu bản thảo [TranVanKhien-22014013-ĐATN-New.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/TranVanKhien-22014013-%C4%90ATN-New.docx) với mã nguồn hiện hành tại ngày `09/12/2026` cho thấy bảy nhóm chênh lệch cần cập nhật đồng bộ trong các bảng:

1. **Cơ sở dữ liệu mở rộng từ `V25` (`40` bảng) lên `V27` (`41` bảng):** Bản `V26` bổ sung bảng `order_cancellation_requests`, các cột hủy đơn trên `orders`, cờ `restocked` trên `order_ingredient_consumptions`, sự kiện hủy/hoàn tiền trên `email_outbox` và trạng thái `CANCELLED` trên `stock_export_requests`. Bản `V27` bổ sung quy trình báo hỏng nguyên liệu có ảnh minh chứng, quy trình duyệt/từ chối và cột chốt giá vốn `unit_cost_snapshot` trên `stock_adjustments`.
2. **Số lượng Controller và API tăng lên `40` Controller và `214` ánh xạ (`176` đường dẫn):** Đã bổ sung `OrderCancellationController` (`7` ánh xạ) và `EmployeeInventoryController` (`3` ánh xạ), cùng các tuyến duyệt/từ chối phiếu báo hỏng trên `AdminInventoryController` (`11` ánh xạ) và tuyến kiểm tra công suất quản trị trên `AdminBookingSettingsController`.
3. **Lỗi giao diện `ISS-04` và `ISS-11` đã được khắc phục trong mã nguồn:** Trang tự phối thực đơn ([MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx#L193-L197)) đã hiển thị thông báo khi loại bỏ món tạm ngừng phục vụ khỏi bản nháp; biểu đồ cơ cấu chi phí ([AdminDashboardPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminDashboardPage.tsx#L518-L545)) đã đọc đúng trường `name`; trang dòng tiền ([AdminCashFlowReportPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminCashFlowReportPage.tsx#L69)) đã thống nhất chuỗi `'cash-flow'`.
4. **Kiểm thử Backend tăng từ `181` ca (`12` tệp) lên `207` ca (`17` tệp):** Toàn bộ `17` tệp báo cáo XML trong `backend/target/surefire-reports/` ghi nhận `207/207` ca đạt, `0` thất bại, `0` lỗi, `0` bỏ qua (chạy ngày `08/12/2026`).
5. **Bổ sung bộ kiểm thử Frontend Vitest:** Mã nguồn `frontend/tests/` có `6` tệp với `36` ca kiểm thử, kết quả chạy `npm test` (`vitest run`) đạt `36/36` ca.
6. **Phân biệt thành phần đã cài đặt và thành phần dự kiến trong bộ sơ đồ lớp:** Bộ sơ đồ `04_bieu_do_lop` (`class_01`–`class_06`) có đề cập một số khái niệm thiết kế mở rộng chưa có trong mã nguồn `V1`–`V27` (như `DishPriceHistory`, `LockSchedule`, giữ kho ảo theo tuần). Các bảng và mô tả hình ở Phần 2 và Phần 3 chỉ ghi nhận những lớp thuộc phạm vi `V1`–`V27` là đã cài đặt và tách riêng phần mở rộng nếu nhắc tới.

---

## Phần 2. Toàn bộ các bảng viết lại (Phần mở đầu, Chương 1 đến Chương 5 và Phụ lục)

### 2.0. Các bảng phần mở đầu: Danh mục chữ viết tắt và Danh mục thuật ngữ (theo mẫu báo cáo tham khảo)

#### Bảng 0.1: Danh mục các chữ viết tắt

*Đoạn dẫn trước bảng:*
Để bảo đảm thống nhất cách đọc các ký hiệu kỹ thuật và viết tắt nghiệp vụ xuất hiện trong toàn bộ báo cáo và các bảng đặc tả, Bảng 0.1 liệt kê các chữ viết tắt sử dụng trong BanquetHub.

*Bảng 0.1: Danh mục các chữ viết tắt*

| STT | Từ viết tắt | Diễn giải đầy đủ |
| :---: | :--- | :--- |
| 1 | `ACID` | Atomicity, Consistency, Isolation, Durability (Bốn thuộc tính bảo toàn giao dịch cơ sở dữ liệu) |
| 2 | `AI` | Artificial Intelligence (Trí tuệ nhân tạo) |
| 3 | `API` | Application Programming Interface (Giao diện lập trình ứng dụng) |
| 4 | `BOM` | Bill of Materials (Bảng định mức nguyên vật liệu theo món ăn) |
| 5 | `COGS` | Cost of Goods Sold (Giá vốn nguyên liệu tiêu hao của đơn tiệc) |
| 6 | `CRUD` | Create, Read, Update, Delete (Bốn thao tác dữ liệu cơ bản) |
| 7 | `CSDL` | Cơ sở dữ liệu |
| 8 | `CSV` | Comma-Separated Values (Định dạng tệp dữ liệu phân tách bằng dấu phẩy) |
| 9 | `DTO` | Data Transfer Object (Đối tượng truyền tải dữ liệu giữa các tầng) |
| 10 | `ERD` | Entity-Relationship Diagram (Sơ đồ thực thể liên kết) |
| 11 | `FK` | Foreign Key (Khóa ngoại tham chiếu giữa các bảng) |
| 12 | `HMAC` | Hash-based Message Authentication Code (Mã xác thực thông điệp dựa trên hàm băm) |
| 13 | `HTTP` / `HTTPS` | Hypertext Transfer Protocol (và phiên bản mã hóa bảo mật) |
| 14 | `IPN` | Instant Payment Notification (Thông báo kết quả thanh toán giữa các máy chủ) |
| 15 | `JDBC` | Java Database Connectivity (Chuẩn kết nối cơ sở dữ liệu trong Java) |
| 16 | `JPA` | Java Persistence API (Chuẩn ánh xạ quan hệ đối tượng trong Java) |
| 17 | `JSON` | JavaScript Object Notation (Định dạng trao đổi dữ liệu có cấu trúc) |
| 18 | `JWT` | JSON Web Token (Mã thông báo có chữ ký dùng trong xác thực) |
| 19 | `LLM` | Large Language Model (Mô hình ngôn ngữ lớn) |
| 20 | `MWAC` | Moving Weighted Average Cost (Giá vốn bình quân gia quyền di động) |
| 21 | `NCC` | Nhà cung cấp |
| 22 | `OTP` | One-Time Password (Mã xác thực dùng một lần) |
| 23 | `P&L` | Profit and Loss (Báo cáo kết quả hoạt động kinh doanh lãi và lỗ) |
| 24 | `PDF` | Portable Document Format (Định dạng chứng từ di động) |
| 25 | `PII` | Personally Identifiable Information (Thông tin định danh cá nhân) |
| 26 | `PK` | Primary Key (Khóa chính định danh duy nhất bản ghi trong bảng) |
| 27 | `RBAC` | Role-Based Access Control (Kiểm soát truy cập dựa trên vai trò) |
| 28 | `REST` | Representational State Transfer (Phong cách kiến trúc API trên HTTP) |
| 29 | `RTM` | Requirements Traceability Matrix (Ma trận truy vết yêu cầu) |
| 30 | `SMTP` | Simple Mail Transfer Protocol (Giao thức truyền tải thư điện tử) |
| 31 | `SPA` | Single-Page Application (Ứng dụng web đơn trang) |
| 32 | `UI` | User Interface (Giao diện người dùng) |
| 33 | `VND` / `VNĐ` | Việt Nam đồng |

*Nhận xét sau bảng:*
Các chữ viết tắt trong Bảng 0.1 được viết đầy đủ ở lần xuất hiện đầu tiên trong phần nội dung chính trước khi dùng dạng viết tắt.

#### Bảng 0.2: Danh mục thuật ngữ

*Đoạn dẫn trước bảng:*
Một số khái niệm nghiệp vụ và kỹ thuật trong BanquetHub mang ý nghĩa gắn trực tiếp với quy tắc xử lý của đề tài. Bảng 0.2 giải thích phạm vi hiểu thống nhất của từng thuật ngữ.

*Bảng 0.2: Danh mục thuật ngữ sử dụng trong đồ án*

| Thuật ngữ | Diễn giải trong đồ án BanquetHub |
| :--- | :--- |
| Backend | Thành phần máy chủ Spring Boot xử lý quy tắc nghiệp vụ, phân quyền, giao dịch PostgreSQL và cung cấp API `/api/v1`. |
| Bundle | Gói tệp JavaScript và tài nguyên tĩnh do Vite tạo ra khi đóng gói bản dựng giao diện. |
| Controller | Lớp tiếp nhận yêu cầu HTTP, kiểm tra định dạng đầu vào và trả phản hồi JSON hoặc tệp PDF/CSV. |
| Fallback | Cơ chế chuyển sang bộ phối thực đơn theo quy tắc khi dịch vụ Gemini AI lỗi hoặc không trả phương án đạt ràng buộc. |
| Frontend | Ứng dụng React chạy trên trình duyệt đảm nhận hiển thị giao diện, giữ nháp tạm và điều hướng theo vai trò. |
| Idempotency | Tính chất bảo đảm cùng một yêu cầu đặt tiệc (`idempotencyKey`) hoặc thông báo IPN gửi lặp nhiều lần chỉ ghi dữ liệu một lần. |
| Migration | Tệp kịch bản SQL đánh số tuần tự dùng để khởi tạo và nâng cấp lược đồ PostgreSQL qua Flyway. |
| Outbox | Bảng hàng đợi `email_outbox` lưu yêu cầu gửi email trong cùng giao dịch nghiệp vụ để tiến trình nền gửi tách biệt khỏi lỗi SMTP. |
| Repository | Tầng truy xuất dữ liệu đọc ghi thực thể nghiệp vụ với cơ sở dữ liệu PostgreSQL. |
| Service | Tầng thực thi quy tắc nghiệp vụ, khóa dữ liệu đồng thời và điều phối giao dịch nguyên tử. |
| Snapshot | Bản chụp giá bán món, giá vốn nguyên liệu hoặc thông số lương được đóng băng tại thời điểm chốt đơn, thanh toán, duyệt báo hỏng hoặc chốt kỳ lương. |
| Tồn khả dụng | Lượng nguyên liệu còn có thể nhận cho đơn mới, bằng tồn vật lý trừ tổng lượng đang giữ còn hiệu lực (`max(0, Tồn vật lý - Tổng đang giữ)`). |
| Webhook / IPN | Cơ chế cổng thanh toán SePay gửi thông báo HTTP chứa kết quả giao dịch về địa chỉ máy chủ đã cấu hình. |

*Nhận xét sau bảng:*
Việc thống nhất nghĩa của các thuật ngữ trong Bảng 0.2 giúp tránh nhầm lẫn giữa tồn vật lý với tồn khả dụng, cũng như giữa chi phí phát sinh trong báo cáo Lợi nhuận với thực chi trong báo cáo Dòng tiền.

---

### 2.1. Các bảng Chương 1

#### Bảng 1.1: So sánh ưu nhược điểm các giải pháp hiện có và định hướng BanquetHub

*Đoạn dẫn trước bảng:*
Để làm rõ lý do xây dựng hệ thống quản lý đặt tiệc tập trung cho cơ sở kinh doanh tiệc lưu động, đề tài đối chiếu mô hình quản lý thủ công cùng tài liệu công khai của ba nền tảng gồm Flyfood [2], PasGo [3] và MISA CukCuk [4]. Bảng 1.1 tổng hợp ưu điểm, nhược điểm của từng phương án khi áp dụng vào bài toán thực tế của một cơ sở tiệc lưu động.

*Bảng 1.1: So sánh ưu nhược điểm các giải pháp hiện có*

| Giải pháp / Nền tảng | Ưu điểm | Nhược điểm đối với bài toán đặt tiệc lưu động |
| :--- | :--- | :--- |
| Quản lý thủ công bằng sổ sách, tin nhắn, bảng tính | Chi phí khởi tạo thấp, nhân viên quen thao tác và linh hoạt ghi chú khi khách trao đổi qua điện thoại. | Dữ liệu đơn tiệc, báo giá, kho và bếp tách rời; không kiểm tra tự động lượng nguyên liệu đang giữ cho các đơn khác nên dễ nhầm số phần ăn hoặc tính thiếu giá vốn khi khách đổi số bàn. |
| Dịch vụ đặt tiệc trực tuyến như Flyfood [2] | Công bố rõ thực đơn trọn gói, danh sách món ăn và hình thức đặt tiệc lưu động theo quy mô bàn để khách chọn nhanh. | Dựa trên tài liệu công khai, luồng đặt tập trung vào chọn gói món định sẵn cho khách; không hỗ trợ khách tự phối món kiểm tra tồn khả dụng tại thời điểm đặt, khóa giữ kho chờ thanh toán hay quản trị xuất kho và công lương nội bộ. |
| Nền tảng đặt chỗ trung gian như PasGo [3] | Tiếp nhận tốt thông tin đặt chỗ gồm ngày, giờ, số lượng khách, vị trí và xác nhận giữ bàn kèm ưu đãi theo khung giờ. | Tập trung vào đặt bàn ăn tại nhà hàng nên không lưu chi tiết thực đơn theo định mức khẩu phần, không tính dự toán tổng tiền tiệc và không nối sang trừ kho nguyên liệu, xuất kho bếp hay hạch toán chi phí sau tiệc. |
| Phần mềm quản lý nhà hàng POS / Order Online như MISA CukCuk [4] | Quản lý đặt bàn, chọn món trước có tạm tính qua Order Online, chuyển phiếu chế biến xuống bếp và trừ kho theo định lượng BOM. | Tối ưu cho mô hình bán hàng tại quán nhiều lượt khách trong ngày hoặc chuỗi nhà hàng; chưa thiết kế chuyên biệt cho tiệc đặt trước giữ nguyên liệu có thời hạn chờ thanh toán, duyệt hủy hoàn tiền theo trạng thái xuất kho và chốt công lương nhân sự trên cùng luồng đơn tiệc. |

*Nhận xét sau bảng:*
Việc đối chiếu trong Bảng 1.1 dựa trên phạm vi tài liệu hướng dẫn và giao diện công khai của từng nền tảng, chưa kiểm thử kiến trúc nội bộ của các đơn vị này. Kết quả cho thấy chưa có công cụ đơn lẻ nào kết nối trọn vẹn từ khâu khách tự phối thực đơn kiểm tra tồn khả dụng đến giữ chỗ nguyên liệu, xuất kho nhiều đợt, duyệt hủy hoàn tiền và hạch toán Lợi nhuận, Dòng tiền cho mô hình tiệc lưu động một cơ sở.

#### Bảng 1.2: Vấn đề nghiệp vụ và giải pháp trong BanquetHub

*Đoạn dẫn trước bảng:*
Từ thực trạng rời rạc dữ liệu giữa khâu tiếp nhận đơn, bếp, kho và kế toán đã phân tích ở mục 1.1, Bảng 1.2 ánh xạ từng vấn đề nghiệp vụ sang cơ chế xử lý cụ thể của BanquetHub.

*Bảng 1.2: Vấn đề nghiệp vụ và giải pháp trong BanquetHub*

| Vấn đề cần giải quyết | Giải pháp dự án đưa ra | Kết quả |
| :--- | :--- | :--- |
| Thông tin khách hàng, thực đơn và tiến độ đơn lưu phân tán nhiều nơi. | Lấy đơn tiệc làm bản ghi trung tâm liên kết khách hàng, dòng món, lịch sử trạng thái và thanh toán. | Mọi bộ phận tra cứu cùng một hồ sơ đơn theo mã định danh thống nhất. |
| Khách thay đổi món hoặc số bàn trước khi đặt làm lệch chi phí và nguyên liệu. | Cung cấp màn hình tự phối và API xem trước để tính lại dự toán cùng tổng định lượng nguyên liệu. | Khách đối chiếu chi phí và độ sẵn sàng kho trước khi gửi yêu cầu chính thức. |
| Khó xác định khả năng nhận thêm tiệc theo ngày, ca và nguyên liệu. | Kiểm tra quy tắc thời gian báo trước, giới hạn đơn ngày/ca và tồn khả dụng trong giao dịch tạo đơn. | Ngăn tiếp nhận đơn vượt quá sức chứa phục vụ hoặc vượt lượng nguyên liệu hiện có. |
| Nhiều khách đặt cùng lúc có nguy cơ giữ trùng một lượng nguyên liệu. | Khóa cấp dòng các bản ghi nguyên liệu theo thứ tự mã định danh và lập phiếu giữ chỗ tối đa 15 phút. | Chỉ các đơn đủ tồn khả dụng mới giữ được nguyên liệu, các đơn vượt tồn bị từ chối rõ ràng. |
| Khó kiểm soát thanh toán, hoàn tiền khi hủy đơn và tiến độ chuẩn bị của bếp. | Tách trạng thái phục vụ khỏi trạng thái tiền, xác thực IPN chống lặp và lưu quy trình duyệt hủy hoàn tiền. | Truy xuất được giao dịch thu, hoàn tiền và tiến độ chế biến từ cùng một đơn tiệc. |
| Thiếu liên kết giữa kho nguyên liệu, công lương và kết quả tài chính. | Tích hợp nhập kho bình quân gia quyền, xuất kho nhiều đợt, báo hỏng có ảnh, chấm công, lương và báo cáo. | Lập báo cáo lợi nhuận theo giá vốn tiêu hao, hao hụt, lương chốt và chi phí và dòng tiền từ nguồn gốc chung. |

*Nhận xét sau bảng:*
Các giải pháp trong Bảng 1.2 tách bạch thời điểm giữ chỗ nguyên liệu, thời điểm trừ tồn vật lý khi thu tiền và thời điểm giao nguyên liệu thực tế cho bếp. Nhân viên và quản trị viên theo dõi từng bước độc lập để xử lý các phần việc còn lại.

---

### 2.2. Các bảng Chương 2

#### Bảng 2.1: Tổng hợp công nghệ sử dụng trong hệ thống BanquetHub

*Đoạn dẫn trước bảng:*
Để đáp ứng các yêu cầu về giao dịch cơ sở dữ liệu, kiểm chứng dữ liệu đầu vào và hiển thị nhiều màn hình nghiệp vụ theo vai trò, BanquetHub phối hợp các công nghệ máy chủ, giao diện và dịch vụ ngoài nêu trong Bảng 2.1.

*Bảng 2.1: Tổng hợp công nghệ sử dụng trong hệ thống BanquetHub*

| Nhóm công nghệ | Công nghệ và phiên bản | Vai trò trong hệ thống |
| :--- | :--- | :--- |
| Máy chủ và bảo mật | Java 21, Spring Boot 3.5.16, Spring Security, JWT, BCrypt | Xây dựng API REST `/api/v1`, xác thực phiên làm việc, băm mật khẩu và phân quyền theo vai trò. |
| Cơ sở dữ liệu và truy xuất | PostgreSQL 17.10, Spring Data JPA, JdbcTemplate, Flyway | Lưu trữ quan hệ, khóa cấp dòng giao dịch, truy vấn tổng hợp báo cáo và quản lý phiên bản lược đồ. |
| Giao diện người dùng | React 19, TypeScript, Vite 6, React Router 7, Tailwind CSS 4, Axios | Xây dựng ứng dụng đơn trang cho khách hàng, nhân viên, quản trị viên và chuẩn hóa giao tiếp HTTP. |
| Bản đồ và biểu đồ | OpenLayers, Mapbox, Photon, OpenFreeMap, Recharts | Tìm địa chỉ, chọn tọa độ địa điểm tổ chức tiệc với nguồn dự phòng và vẽ biểu đồ doanh thu, chi phí. |
| Tích hợp và chứng từ | Gemini API, SePay Sandbox, JavaMail SMTP, OpenPDF, Springdoc OpenAPI | Gợi ý thực đơn có kiểm chứng, thanh toán thử nghiệm kèm IPN, gửi email bất đồng bộ và xuất phiếu PDF. |
| Kiểm thử tự động | JUnit 5, Spring Boot Test, MockMvc, Vitest 5.1.2, React Testing Library | Kiểm thử tích hợp các luồng nghiệp vụ máy chủ và kiểm thử giao diện, xử lý lỗi trên trình duyệt giả lập. |

*Nhận xét sau bảng:*
Việc tách lớp giao diện React khỏi máy chủ Spring Boot giúp quy trình kiểm tra giá, tồn kho và phân quyền luôn tập trung tại máy chủ, còn trình duyệt chỉ đảm nhận hiển thị và điều hướng theo trạng thái phản hồi.

#### Bảng 2.2: Căn cứ lựa chọn công nghệ

*Đoạn dẫn trước bảng:*
Những lựa chọn công nghệ cốt lõi ở Bảng 2.1 ảnh hưởng trực tiếp đến khả năng giữ nhất quán dữ liệu và kiểm soát lỗi biên dịch. Bảng 2.2 trình bày căn cứ kỹ thuật cho bốn quyết định công nghệ chính của đề tài.

*Bảng 2.2: Lý do lựa chọn các công nghệ chính*

| Hạng mục | Phương án sử dụng | Lý do |
| :--- | :--- | :--- |
| Kiến trúc máy chủ | Spring Boot theo mô hình đơn khối mô-đun | Dễ tổ chức mã nguồn theo từng phân hệ, dễ bảo trì và mở rộng tính năng mới; giữ trọn luồng đặt tiệc, giữ kho và thanh toán trong cùng một giao dịch nhất quán mà không tăng độ phức tạp vận hành nhiều dịch vụ rời. |
| Hệ quản trị dữ liệu | PostgreSQL kết hợp Flyway | Độ tin cậy cao với dữ liệu tài chính cần tính toán chính xác, hỗ trợ tốt xử lý đồng thời khi nhiều người đặt cùng lúc và quản lý nâng cấp cấu trúc bảng nhất quán giữa các môi trường. |
| Giao diện và kiểm thử | React, TypeScript, Vite và Vitest | Phát hiện sớm lỗi sai kiểu dữ liệu trước khi chạy, tái sử dụng tốt thành phần giao diện, tốc độ đóng gói nhanh và thuận tiện cho kiểm thử tự động các màn hình thao tác nhiều bước. |
| Hạ tầng triển khai | Vercel và Railway | Tách biệt rõ tầng giao diện tĩnh và tầng máy chủ API, triển khai nhanh từ mã nguồn, tự cấp chứng chỉ bảo mật HTTPS và giảm công sức tự cấu hình, bảo trì máy chủ vật lý. |
| Bản đồ địa điểm tiệc | OpenLayers kết hợp Mapbox, Photon và OpenFreeMap | Hỗ trợ trực quan cả tìm kiếm địa chỉ lẫn ghim vị trí tổ chức tiệc, đồng thời có phương án dự phòng miễn phí để không bị phụ thuộc hoàn toàn vào một nhà cung cấp thương mại. |

*Nhận xét sau bảng:*
Các lựa chọn trong Bảng 2.2 được giữ ổn định xuyên suốt Chương 3 và Chương 4 để kiểm chứng tính đúng đắn trên môi trường cục bộ và Docker Compose.

---

### 2.3. Các bảng Chương 3

#### Bảng 3.1: Các thành phần chính trong kiến trúc hệ thống BanquetHub

*Đoạn dẫn trước bảng:*
Kiến trúc BanquetHub chia thành bốn tầng phối hợp theo chiều từ trình duyệt đến dữ liệu và các dịch vụ tích hợp ngoài (Hình 3.1 và Hình 3.2). Bảng 3.1 tóm tắt trách nhiệm và công nghệ đảm nhận của từng tầng.

*Bảng 3.1: Các thành phần chính trong kiến trúc hệ thống BanquetHub*

| Thành phần | Trách nhiệm chính | Công nghệ sử dụng |
| :--- | :--- | :--- |
| Giao diện (Client) | Hiển thị danh mục, công cụ tự phối thực đơn, gợi ý AI, đặt tiệc, khu vực nhân viên và bảng điều khiển quản trị; lưu tạm nháp trong phiên. | React 19, TypeScript, React Router 7, Tailwind CSS 4, Axios, OpenLayers, Recharts. |
| Máy chủ ứng dụng | Tiếp nhận API `/api/v1`, xác thực JWT, kiểm tra quyền theo vai trò và chủ dữ liệu, thực thi quy tắc nghiệp vụ và tác vụ nền định kỳ. | Java 21, Spring Boot 3.5.16, Spring Security, Springdoc OpenAPI, OpenPDF. |
| Lưu trữ dữ liệu | Lưu bền vững 41 bảng nghiệp vụ, thực thi ràng buộc toàn vẹn, khóa dòng chống tranh chấp và truy vấn tổng hợp báo cáo. | PostgreSQL 17.10, Spring Data JPA, JdbcTemplate, Flyway. |
| Dịch vụ ngoài (External) | Sinh gợi ý thực đơn theo lược đồ JSON, xử lý cổng thanh toán thử nghiệm, gửi email bất đồng bộ và cung cấp dữ liệu bản đồ. | Google Gemini API, SePay Sandbox, SMTP, Mapbox, Photon, OpenFreeMap. |

*Nhận xét sau bảng:*
Tầng giao diện chỉ tính dự toán tạm thời để người dùng tham khảo; mọi quyết định chốt đơn, tính tiền, trừ kho và chi trả đều do máy chủ xác thực lại dựa trên dữ liệu trong PostgreSQL.

#### Bảng 3.1B (Bổ sung theo `Bảng 3.1` báo cáo tham khảo): Trách nhiệm các khối xử lý nghiệp vụ

*Đoạn dẫn trước bảng:*
Trong tầng máy chủ ứng dụng, `18` mô-đun nghiệp vụ phối hợp qua các khối xử lý chuyên trách. Bảng 3.1B trình bày đầu vào, trách nhiệm xử lý và kết quả đầu ra của từng khối nghiệp vụ chính.

*Bảng 3.1B: Trách nhiệm các khối xử lý nghiệp vụ chính*

| Khối xử lý nghiệp vụ | Đầu vào và trách nhiệm chính | Kết quả hoặc thành phần phối hợp |
| :--- | :--- | :--- |
| Khối Tiếp nhận và Đặt tiệc | Kiểm tra khóa chống gửi lặp (`idempotencyKey`), mã băm nội dung, giờ phục vụ, giới hạn đơn theo ngày/ca, đơn giá món và tồn khả dụng dưới khóa dòng. | Ghi đơn Chờ thanh toán, chụp đơn giá dòng món, giữ chỗ nguyên liệu tối đa 15 phút và ghi lượt dùng ưu đãi trong cùng giao dịch. |
| Khối Thu hồi giữ chỗ quá hạn | Quét định kỳ mỗi 60 giây hoặc kiểm tra khi có thao tác muộn để khóa đơn quá hạn thanh toán. | Chuyển đơn sang Quá hạn, đóng phiếu giữ kho, đóng phiên thanh toán chờ và hoàn lượt mã ưu đãi. |
| Khối Thanh toán SePay và Đối soát | Tạo biểu mẫu thanh toán ký HMAC-SHA256, xác minh khóa IPN, trừ tồn vật lý kèm chốt giá vốn tiêu hao, truy vấn lại SePay và xử lý ngoại lệ. | Cập nhật đơn Đã thanh toán hoặc Cần đối soát, lưu nhật ký giao dịch và xếp hàng gửi email xác nhận. |
| Khối Hủy đơn và Hoàn tiền | Tiếp nhận yêu cầu hủy đơn chờ hoặc yêu cầu hủy đơn đã thanh toán; kiểm tra phiếu xuất kho và tạm dừng chuyển bước phục vụ khi chờ duyệt. | Hủy đơn, hoàn tồn kho hoặc ghi nhận giữ chi phí hao hụt, cập nhật hoàn tiền và xếp hàng gửi email thông báo. |
| Khối Phục vụ và Hàng đợi thư | Kiểm soát chuyển tiến độ tuần tự từ Đã thanh toán sang Đang chuẩn bị và Hoàn thành; tác vụ nền lấy thư chưa gửi tránh trùng lặp. | Lưu lịch sử trạng thái đơn tiệc và cập nhật trạng thái gửi email (thử lại tối đa 5 lần khi lỗi mạng). |
| Khối Kho vận, Xuất nhiều đợt và Báo hỏng | Xác nhận phiếu nhập tính giá vốn bình quân di động, hủy phiếu nhập có ảnh, xuất kho nhiều đợt, nhân viên gửi phiếu báo hỏng có ảnh và quản trị duyệt. | Cập nhật tồn vật lý, ghi sổ biến động kho bất biến, chốt giá vốn báo hỏng tại lúc duyệt và lịch sử trả nhà cung cấp. |
| Khối Tư vấn AI và Thực đơn cá nhân | Lọc món tránh dị ứng (kể cả không dấu), che thông tin cá nhân, giới hạn đồng thời trước khi gọi Gemini, hậu kiểm giá/tồn và dự phòng theo quy tắc. | Trả tối đa 3 thực đơn đã kiểm chứng giá và tồn hoặc quản lý thực đơn lưu riêng theo tài khoản khách hàng. |
| Khối Nhân sự, Tiền lương và Báo cáo | Chấm công tháng, ghi nhật ký kiểm toán phụ cấp/khấu trừ, đối chiếu mã nhất quán khi chốt kỳ lương; tổng hợp Lợi nhuận, Dòng tiền và xuất CSV. | Lưu cố định phiếu lương tại lúc chốt kỳ, cập nhật báo cáo tài chính đồng bộ giữa các màn hình. |

*Nhận xét sau bảng:*
Việc phân ranh trách nhiệm ở Bảng 3.1B giúp truy vết rõ quy tắc nào nằm ở khâu đặt tiệc, khâu thanh toán hay khâu kho vận khi đối chiếu nhật ký lỗi.

*Bảng 3.1C: Trách nhiệm của các thành phần xử lý chính*

| Thành phần | Mục đích | Tác dụng |
| :--- | :--- | :--- |
| Lớp lọc bảo mật và xác thực | Kiểm tra nguồn gốc truy cập, xác minh mã phiên và trạng thái hoạt động của tài khoản. | Nhận diện đúng vai trò người dùng trước khi vào nghiệp vụ và chặn ngay yêu cầu trái phép. |
| Bộ xử lý tài khoản và xác thực | Tiếp nhận đăng ký, đăng nhập, quên mật khẩu, mã hóa mật khẩu và kiểm tra mã OTP. | Bảo vệ tài khoản người dùng và tách biệt cổng đăng nhập khách hàng với cổng nội bộ. |
| Bộ xử lý đặt tiệc và giữ kho | Kiểm tra lịch phục vụ, sức chứa ca tiệc, mã ưu đãi, chống gửi lặp và khóa tồn kho khả dụng. | Ghi nhận đơn tiệc kèm bản chụp đơn giá và phiếu giữ chỗ nguyên liệu tạm thời trong cùng giao dịch. |
| Bộ xử lý thanh toán trực tuyến | Tạo yêu cầu thanh toán sang cổng SePay, xác minh thông báo kết quả tự động và đối soát giao dịch trễ. | Cập nhật trạng thái đã thanh toán, trừ tồn kho vật lý một lần và đưa thư xác nhận vào hàng đợi. |
| Bộ xử lý hủy đơn và hoàn tiền | Kiểm tra quyền hủy, tạm dừng tiến độ chế biến của bếp và xử lý phương án hoàn kho hoặc giữ chi phí. | Ngăn bếp tiếp tục chế biến đơn đang xin hủy và bảo toàn giá vốn khi nhập trả nguyên liệu về kho. |
| Bộ xử lý kho nguyên liệu | Xác nhận phiếu nhập tính lại giá vốn bình quân, hủy phiếu nhập có ảnh và duyệt phiếu báo hỏng có ảnh. | Giữ số tồn kho nhất quán, lưu vết biến động bất biến và chốt giá vốn hao hụt tại thời điểm duyệt. |
| Bộ xử lý gợi ý thực đơn AI | Lọc món dị ứng, che thông tin cá nhân, gọi dịch vụ AI và kiểm tra lại đơn giá cùng tồn khả dụng. | Trả về thực đơn phù hợp ngân sách thực tế hoặc chuyển bộ phối dự phòng khi dịch vụ ngoài gặp lỗi. |
| Bộ xử lý báo cáo tài chính | Tổng hợp dữ liệu doanh thu, giá vốn, tiền lương và thu chi theo từng kỳ lọc thời gian. | Tách bạch báo cáo Lợi nhuận với báo cáo Dòng tiền và hỗ trợ xuất tệp bảng tính tiếng Việt. |

#### Bảng 3.2: Tổng hợp các quyết định kiến trúc và đánh đổi thiết kế

*Đoạn dẫn trước bảng:*
Mỗi phương án kiến trúc trong BanquetHub đi kèm một đánh đổi kỹ thuật cần kiểm soát khi vận hành. Bảng 3.2 tổng hợp bốn quyết định thiết kế chính và các giới hạn tương ứng.

*Bảng 3.2: Tổng hợp các quyết định kiến trúc và đánh đổi thiết kế*

| Quyết định thiết kế | Lý do lựa chọn | Hạn chế |
| :--- | :--- | :--- |
| Đơn khối mô-đun dùng chung một cơ sở dữ liệu | Hỗ trợ tạo đơn, giữ kho, ghi nhận thanh toán và hoàn tồn trong cùng giao dịch ACID. | Khi tăng số lượng mô-đun cần kiểm soát phụ thuộc chéo và chưa tách mở rộng tải độc lập từng dịch vụ. |
| Giữ nguyên liệu tối đa 15 phút trước khi thanh toán | Bảo vệ lượng tồn khả dụng cho khách đang thanh toán mà không trừ sớm tồn vật lý. | Cần tác vụ thu hồi định kỳ để giải phóng giữ chỗ quá hạn và cần luồng đối soát khi thông báo IPN đến trễ. |
| Hàng đợi email lưu ngay trong PostgreSQL | Gắn yêu cầu gửi email vào cùng giao dịch cập nhật đơn, tránh mất thông báo khi mạng SMTP gián đoạn. | Tác vụ nền gửi ở luồng riêng nên thư đến sau vài giây; khi triển khai nhiều máy chủ cần khóa chọn bản ghi. |
| Kiểm chứng lại đầu ra AI trên dữ liệu danh mục và kho | Ngăn mô hình ngôn ngữ lớn gợi ý món sai giá, món ngừng bán hoặc vượt quá lượng nguyên liệu hiện có. | Phụ thuộc chất lượng kết nối dịch vụ Gemini; khi không có phương án đạt chuẩn phải dùng bộ phối quy tắc dự phòng. |

*Nhận xét sau bảng:*
Các giới hạn trong Bảng 3.2 là cơ sở để xây dựng kịch bản kiểm thử tranh chấp tồn kho, hết hạn giữ chỗ và lỗi dịch vụ AI ở Chương 4.

#### Bảng 3.3: Tổng hợp phạm vi chức năng đã cài đặt theo từng phân hệ

*Đoạn dẫn trước bảng:*
Trên cơ sở kiến trúc ở mục 3.1, phạm vi chức năng thực tế của BanquetHub sau các bản cập nhật đến `V27` được tổng hợp theo năm nhóm phân hệ trong Bảng 3.3.

*Bảng 3.3: Tổng hợp phạm vi chức năng đã cài đặt theo từng phân hệ*

| Phân hệ | Phạm vi đã cài đặt | Tác nhân sử dụng |
| :--- | :--- | :--- |
| Tài khoản và thực đơn | Đăng ký, xác thực OTP, đăng nhập tách cổng khách/nội bộ, khôi phục mật khẩu, hồ sơ, duyệt món, công thức, thực đơn mẫu, lưu thực đơn cá nhân. | Khách truy cập, Khách hàng, Nhân viên, Quản trị viên tùy tuyến công khai hay cần xác thực. |
| Tư vấn AI và đặt tiệc | Gợi ý thực đơn AI có dự phòng, chatbot, dự toán, định vị bản đồ, kiểm tra lịch/sức chứa ngày ca, áp mã ưu đãi, đặt tiệc và giữ kho 15 phút. | Khách hàng; một số thao tác xem danh mục, lịch trống và dự toán mở công khai. |
| Thanh toán, hủy đơn và phục vụ | Tạo phiên SePay Sandbox, xử lý IPN, tra cứu kết quả, đối soát ngoại lệ, hủy đơn chờ, gửi và duyệt yêu cầu hủy đơn đã trả tiền kèm hoàn tiền, cập nhật tiến độ tiệc. | Khách hàng, Nhân viên, Quản trị viên theo quyền vai trò và quyền chủ đơn. |
| Kho vận và nhà cung cấp | Nhà cung cấp, nhập kho tính giá vốn bình quân, hủy phiếu nhập có ảnh, trả 100% nhà cung cấp, xuất kho nhiều đợt, nhân viên báo hỏng có ảnh và quản trị duyệt, kiểm kê, sổ kho. | Quản trị viên và Nhân viên (ở các tuyến yêu cầu xuất kho và báo hỏng). |
| Nhân sự, lương và báo cáo | Hồ sơ nhân sự, chấm công theo tháng, phụ cấp/khấu trừ có nhật ký kiểm toán, chốt và chi trả lương, chi phí vận hành, báo cáo Doanh thu, Kho, Lương, Lợi nhuận, Dòng tiền và xuất CSV. | Quản trị viên và Nhân viên (tự tra cứu lịch sử công và phiếu lương cá nhân). |

*Nhận xét sau bảng:*
So với phạm vi dự kiến ban đầu, hai nghiệp vụ hủy đơn sau thanh toán và báo hỏng nguyên liệu kèm ảnh minh chứng đã được cài đặt hoàn chỉnh ở cả máy chủ và giao diện.

#### Bảng 3.4: Đặc tả các tác nhân tương tác với hệ thống BanquetHub

*Đoạn dẫn trước bảng:*
Sơ đồ ngữ cảnh ở Hình 3.6 xác định bốn nhóm người dùng trực tiếp và các hệ thống tích hợp ngoài. Bảng 3.4 mô tả trách nhiệm tương tác cụ thể của từng tác nhân.

*Bảng 3.4: Đặc tả các tác nhân tương tác với hệ thống BanquetHub*

| Tác nhân | Vai trò và phạm vi tương tác với hệ thống |
| :--- | :--- |
| Khách vãng lai | Xem danh mục món, định mức món, thực đơn mẫu, xem dự toán, kiểm tra lịch trống, dùng hộp thoại tư vấn, tra cứu kết quả thanh toán theo mã tham chiếu và thực hiện đăng ký, đăng nhập, quên mật khẩu. |
| Khách hàng | Dùng toàn bộ chức năng công khai; tự phối và lưu thực đơn cá nhân, gọi gợi ý thực đơn AI, đặt tiệc, thanh toán trực tuyến, theo dõi đơn, hủy đơn chờ và gửi yêu cầu hủy đơn đã thanh toán. |
| Nhân viên | Xem đơn đã thanh toán và định mức bếp, cập nhật tiến độ phục vụ tuần tự, lập yêu cầu xuất kho và xác nhận lượng thực nhận, lập phiếu báo hỏng có ảnh minh chứng, tự xem công và phiếu lương. |
| Quản trị viên | Quản trị tài khoản người dùng, món ăn, công thức, thực đơn mẫu, lịch phục vụ, mã ưu đãi, nhà cung cấp, nhập/hủy nhập, xuất kho nhiều đợt, duyệt báo hỏng, đối soát thanh toán, duyệt hủy hoàn tiền, nhân sự, lương, chi phí và báo cáo. |
| Cổng thanh toán và dịch vụ AI | Dịch vụ AI tiếp nhận yêu cầu gợi ý đã che thông tin cá nhân và trả danh sách món cấu trúc JSON; cổng thanh toán tiếp nhận biểu mẫu thanh toán ký xác thực và gửi thông báo kết quả về máy chủ. |
| Dịch vụ thư điện tử và bản đồ | Máy chủ thư điện tử chuyển email xác thực OTP và thông báo trạng thái đơn từ hàng đợi; dịch vụ bản đồ cung cấp tìm kiếm địa chỉ và định vị nơi tổ chức tiệc. |

*Nhận xét sau bảng:*
Các tác nhân con người đều đi qua lớp kiểm soát truy cập trên bộ định tuyến và tầng dịch vụ máy chủ; các tác nhân ngoài giao tiếp qua giao thức HTTP hoặc SMTP có khóa cấu hình riêng.

#### Bảng 3.5: Danh mục yêu cầu chức năng và nguồn kiểm chứng (theo mẫu `Bảng 2.2` tham khảo)

*Đoạn dẫn trước bảng:*
Để mỗi yêu cầu nghiệp vụ đều gắn liền với một cách kiểm chứng cụ thể như mẫu `Bảng 2.2` của báo cáo tham khảo, Bảng 3.5 chuẩn hóa danh mục `33` yêu cầu chức năng (`FR-01` đến `FR-33`), cập nhật đầy đủ các tính năng mới nhất đến `V27`.

*Bảng 3.5: Yêu cầu chức năng của hệ thống BanquetHub*

| Mã | Yêu cầu | Tác nhân | Xử lý và kết quả chính | Ưu tiên |
| :--- | :--- | :--- | :--- | :--- |
| `FR-01` | Đăng ký và xác thực OTP | Khách vãng lai | Tạo tài khoản khách hàng, mã hóa mật khẩu một chiều, gửi mã OTP 6 chữ số kích hoạt qua email. | Cao |
| `FR-02` | Đăng nhập và hồ sơ | Mọi vai trò | Đăng nhập tách cổng khách và cổng nội bộ, cấp mã phiên; xem/sửa hồ sơ, đổi mật khẩu, quên mật khẩu qua OTP. | Cao |
| `FR-03` | Danh mục món và thực đơn mẫu | Khách vãng lai, Khách hàng | Tìm kiếm, lọc nhóm món đang mở bán, xem định lượng nguyên liệu theo số bàn và duyệt thực đơn mẫu. | Cao |
| `FR-04` | Tự phối thực đơn và dự toán | Khách vãng lai, Khách hàng | Chọn món theo số bàn, xem tổng tạm tính và cảnh báo nguyên liệu vượt tồn khả dụng; lưu thực đơn cá nhân. | Cao |
| `FR-05` | Gợi ý thực đơn AI và chatbot | Khách hàng | Nhận ngân sách, số bàn, từ khóa dị ứng; gọi Gemini ép JSON, hậu kiểm giá và tồn kho, tự dự phòng theo quy tắc. | Trung bình |
| `FR-06` | Đặt tiệc và giữ kho 15 phút | Khách hàng | Kiểm tra lịch, sức chứa ngày/ca, bản đồ, mã ưu đãi, chống gửi lặp `idempotencyKey` và khóa giữ nguyên liệu 15 phút. | Cao |
| `FR-07` | Thanh toán SePay và IPN | Khách hàng, SePay | Tạo biểu mẫu ký HMAC-SHA256; xác minh `X-Secret-Key` trên IPN để trừ tồn vật lý, lưu giá vốn tiêu hao và xếp hàng email. | Cao |
| `FR-08` | Theo dõi đơn và hợp đồng PDF | Khách hàng | Xem lịch sử trạng thái 4 bước, tải hợp đồng PDF và nạp lại món từ đơn cũ sang màn hình tự phối. | Trung bình |
| `FR-09` | Hủy đơn và hoàn tiền | Khách hàng, Quản trị viên | Hủy đơn chờ thanh toán giải phóng giữ chỗ; gửi và duyệt hủy đơn đã trả tiền, chọn hoàn kho hoặc giữ chi phí và ghi hoàn tiền. | Cao |
| `FR-10` | Điều phối chế biến bếp | Nhân viên | Xem danh sách đơn đã thanh toán cùng bảng định lượng nấu; chuyển tiến độ tuần tự, chặn khi có yêu cầu hủy chờ duyệt. | Cao |
| `FR-11` | Xuất kho nhiều đợt | Nhân viên, Quản trị viên | Nhân viên lập phiếu yêu cầu xuất kho; quản trị cấp phát theo nhiều đợt và nhân viên xác nhận lượng thực nhận. | Trung bình |
| `FR-12` | Báo hỏng nguyên liệu | Nhân viên, Quản trị viên | Lập phiếu báo hỏng kèm ảnh minh chứng; quản trị duyệt trừ kho, không phạm phần giữ chỗ và chốt giá vốn hao hụt. | Cao |
| `FR-13` | Quản trị danh mục và lịch nhận tiệc | Quản trị viên | Thêm, sửa, ẩn món ăn, công thức BOM, thực đơn mẫu, mã ưu đãi và cấu hình giới hạn số đơn theo ngày/ca. | Cao |
| `FR-14` | Nhập kho, giá vốn và nhà cung cấp | Quản trị viên | Lập phiếu nhập nháp, xác nhận cộng tồn tính lại giá vốn bình quân, chi trả 100% nhà cung cấp, hủy phiếu nhập có ảnh. | Cao |
| `FR-15` | Đối soát thanh toán và hàng đợi email | Quản trị viên | Tra cứu giao dịch `PAYMENT_REVIEW`, truy vấn lại SePay với giới hạn 30 giây/lượt, kích hoạt đơn hoặc đóng thủ công; quản lý thư lỗi. | Cao |
| `FR-16` | Chấm công và chốt kỳ lương | Quản trị viên, Nhân viên | Chấm công theo tháng, ghi nhật ký kiểm toán phụ cấp/khấu trừ, chốt kỳ lương khớp `previewHash`; nhân viên tự xem công và lương. | Trung bình |
| `FR-17` | Chi phí vận hành và báo cáo tài chính | Quản trị viên | Theo dõi chi phí ngoài nguyên liệu/lương; tổng hợp 5 báo cáo gồm Doanh thu, Tồn kho, Lương, Lợi nhuận và Dòng tiền và xuất CSV. | Cao |
| `FR-18` | Quản trị tài khoản người dùng | Quản trị viên | Tạo, sửa, khóa/mở khóa và đặt lại mật khẩu tài khoản; chặn ngay các phiên JWT của tài khoản vừa bị khóa. | Cao |

*Nhận xét sau bảng:*
Tất cả 18 nhóm yêu cầu chức năng trên đều gắn trực tiếp với các luồng cài đặt trong mã nguồn và được kiểm chứng qua kiểm thử tự động ở Chương 4.

#### Bảng 3.6: Yêu cầu phi chức năng của hệ thống BanquetHub

*Đoạn dẫn trước bảng:*
Các tiêu chí dưới đây là yêu cầu thiết kế và kiểm chứng của hệ thống, không dùng thay cho kết quả đo tải thương mại.

*Bảng 3.6: Yêu cầu phi chức năng của hệ thống BanquetHub*

| Mã | Nhóm | Yêu cầu và tiêu chí kiểm chứng | Ưu tiên |
| :--- | :--- | :--- | :--- |
| `NFR-01` | Xác thực | Mật khẩu băm BCrypt; đăng ký/quên mật khẩu xác thực OTP; JWT hợp lệ và trạng thái hoạt động tài khoản được kiểm tra trên mọi yêu cầu. | Cao |
| `NFR-02` | Phân quyền | Kiểm tra vai trò theo nhánh đường dẫn trên `SecurityConfig` và đối chiếu chủ sở hữu đơn tiệc, thực đơn cá nhân, phiếu lương tại tầng dịch vụ. | Cao |
| `NFR-03` | Bảo mật tích hợp | Khóa JWT, SePay, Gemini, SMTP chỉ lưu ở biến môi trường máy chủ; IPN đối chiếu `X-Secret-Key`; che số điện thoại và email trước khi gọi AI. | Cao |
| `NFR-04` | Toàn vẹn giao dịch | Đặt tiệc, áp ưu đãi, giữ chỗ 15 phút, trừ kho IPN và hoàn kho hủy đơn chạy trong giao dịch ACID; lỗi bất kỳ bước nào đều quay lui toàn bộ. | Cao |
| `NFR-05` | Đồng thời và chống lặp | Khóa dòng `FOR UPDATE` theo thứ tự mã nguyên liệu tăng dần ngăn trừ âm kho; chống gửi lặp `idempotencyKey` kèm `payload_hash` và chống ghi lặp IPN. | Cao |
| `NFR-06` | Bảo toàn lịch sử tài chính | Lưu bản chụp đơn giá món, giá vốn tiêu hao, giá vốn báo hỏng, khóa sửa phiếu nhập đã xác nhận và kỳ lương đã chốt. | Cao |
| `NFR-07` | Độ tin cậy và dự phòng | Hàng đợi `email_outbox` thử lại tối đa 5 lần khi lỗi SMTP; gợi ý AI giới hạn 10 luồng đồng thời, chờ tối đa 15 giây và tự chuyển dự phòng quy tắc. | Trung bình |
| `NFR-08` | Khả năng bảo trì và triển khai | Phân chia 18 mô-đun nghiệp vụ, quản lý lược đồ bằng Flyway, đóng gói sẵn cấu hình Vercel – Railway và kiểm thử tự động JUnit 5, Vitest. | Trung bình |

*Bảng 3.6B: Các quy tắc nghiệp vụ trọng tâm*

| Mã | Quy tắc |
| :--- | :--- |
| `BR-01` | Món ăn mở bán phải có đơn giá từ 1.000 đồng trở lên và có ít nhất một dòng định lượng nguyên liệu dương trong `recipe_items`; khi ẩn món thì tự ẩn thực đơn mẫu chứa món đó. |
| `BR-02` | Đơn đặt tiệc nhận từ 1 đến 500 bàn từ 4–15 khách/bàn, giờ tổ chức phải cách thời điểm đặt tối thiểu theo cấu hình mặc định 24 giờ và không vượt trần số đơn của ngày hoặc ca phục vụ. |
| `BR-03` | Phiếu giữ chỗ nguyên liệu có hạn tối đa 15 phút hoặc rút ngắn sát giờ tiệc; tác vụ nền quét thu hồi mỗi 60 giây để trả tồn khả dụng và lượt mã ưu đãi khi đơn quá hạn chưa trả tiền. |
| `BR-04` | Thao tác tạo đơn khóa đồng bộ theo `idempotencyKey` và khóa dòng `ingredients` theo ID tăng dần; cùng khóa và cùng nội dung trả lại đơn cũ, khác nội dung bị từ chối mã `409`. |
| `BR-05` | Tồn vật lý chỉ trừ theo định mức BOM khi máy chủ xác thực thành công IPN từ SePay; bản tin IPN gửi lặp cùng mã giao dịch cổng không trừ kho lần hai. |
| `BR-06` | Nếu IPN đến trễ sau khi phiếu giữ chỗ hết hạn mà tồn khả dụng không còn đủ, máy chủ chuyển đơn sang `PAYMENT_REVIEW` để quản trị viên đối soát thay vì trừ âm kho. |
| `BR-07` | Tiến độ phục vụ chỉ chuyển tuần tự `PAID -> PREPARING -> COMPLETED`, không nhảy cóc hoặc lùi bước và bị khóa tạm khi đơn đang có yêu cầu hủy chờ xét duyệt. |
| `BR-08` | Mỗi đơn đã thanh toán chỉ có tối đa một yêu cầu hủy đang mở nhờ chỉ mục duy nhất có điều kiện; khi duyệt hoàn kho chỉ cộng trả một lần theo `unit_cost_snapshot`. |
| `BR-09` | Phiếu nhập nháp chưa cộng tồn; chỉ lúc xác nhận mới cộng tồn vật lý, tính lại `avg_unit_cost` làm tròn 4 chữ số thập phân và khóa sửa; hủy phiếu đã xác nhận bắt buộc có ảnh, lý do và đủ tồn. |
| `BR-10` | Mọi thao tác kiểm kê giảm tồn hoặc duyệt phiếu báo hỏng bắt buộc ảnh chụp không được làm tồn vật lý giảm thấp hơn tổng lượng đang giữ chỗ cho các đơn chờ thanh toán. |
| `BR-11` | Chốt kỳ lương bắt buộc khớp mã băm `previewHash`, không có nhân viên thực lĩnh âm, ghi nhật ký kiểm toán mọi khoản cộng/trừ và khóa sửa bảng công tháng đó. |
| `BR-12` | Báo cáo Lợi nhuận tính theo phát sinh còn Báo cáo Dòng tiền tính theo thực thu, thực chi; mọi gợi ý thực đơn AI phải lọc dị ứng không dấu và hậu kiểm lại giá, tồn khả dụng tại máy chủ. |

*Nhận xét sau bảng:*
Bảng 3.6 tách rõ ranh giới giữa các cơ chế đã có bằng chứng kiểm thử tự động (`NFR-01` đến `NFR-04`, `NFR-08`) với các chỉ tiêu cần phép đo bổ sung trên môi trường nhiều người dùng và thiết bị thực (`NFR-05`, `NFR-06`, `NFR-07`).

*Bảng 3.7GF: Danh sách use case và yêu cầu liên quan*

| Mã | Tên use case | Yêu cầu |
| :---: | :--- | :---: |
| `UC-01` | Đăng ký tài khoản và xác thực OTP | `FR-01` |
| `UC-02` | Đăng nhập, đăng xuất và quản lý hồ sơ | `FR-02` |
| `UC-03` | Xem món ăn, thực đơn mẫu và tự phối thực đơn | `FR-03`, `FR-04` |
| `UC-04` | Tư vấn Chatbot và gợi ý thực đơn AI | `FR-05` |
| `UC-05` | Đặt tiệc trực tuyến, áp dụng voucher và giữ kho | `FR-06` |
| `UC-06` | Thanh toán trực tuyến và xác thực thông báo kết quả | `FR-07` |
| `UC-07` | Theo dõi tiến độ đơn tiệc và tải hợp đồng | `FR-08` |
| `UC-08` | Hủy đơn và duyệt hoàn tiền | `FR-09` |
| `UC-09` | Xử lý tiến độ đơn tiệc tại bếp | `FR-10` |
| `UC-10` | Lập và xác nhận phiếu yêu cầu xuất kho | `FR-11` |
| `UC-11` | Lập và duyệt phiếu báo hỏng nguyên liệu | `FR-12` |
| `UC-12` | Quản lý món ăn, định mức, thực đơn và voucher | `FR-13` |
| `UC-13` | Quản lý nhập kho, giá vốn và nhà cung cấp | `FR-14` |
| `UC-14` | Đối soát thanh toán và quản trị thông báo | `FR-15` |
| `UC-15` | Quản lý nhân sự, chấm công và bảng lương | `FR-16` |
| `UC-16` | Quản lý chi phí, báo cáo tài chính và người dùng | `FR-17`, `FR-18` |

#### Bảng 3.7: Ma trận ánh xạ 24 Use Case sang biểu đồ tuần tự và sơ đồ quy trình

Toàn bộ hoạt động nghiệp vụ của BanquetHub gồm 24 use case (`UC-01` đến `UC-24`), đối chiếu trực tiếp sang bộ sơ đồ tuần tự và sơ đồ quy trình phân làn trong thư mục thiết kế.

*Bảng 3.7: Ma trận ánh xạ 24 Use Case sang sơ đồ tuần tự và quy trình*

| Mã và tác nhân chính | Tên use case | Sơ đồ tuần tự liên quan | Sơ đồ quy trình, trạng thái và hình minh họa |
| :--- | :--- | :--- | :--- |
| `UC-01` (Khách truy cập) | Đăng ký tài khoản và xác thực OTP | Luồng xác thực OTP | `Bảng 3.8.1` (`UC-01`) |
| `UC-02` (Mọi vai trò) | Đăng nhập, đăng xuất, hồ sơ cá nhân và đổi mật khẩu | Luồng phiên JWT | `Bảng 3.8.2` (`UC-02`) |
| `UC-03` (Khách truy cập, Khách hàng) | Duyệt danh mục món ăn và thành phần định lượng | Tra cứu danh mục | `Hình 3.11`, `Bảng 3.8.3` |
| `UC-04` (Khách hàng) | Chọn thực đơn mẫu, tự phối Menu Builder và lưu thực đơn | `seq_01_phoi_thuc_don_va_du_toan` | `proc_14_menu_builder_preview` (`Hình 3.17`) |
| `UC-05` (Khách hàng, Khách truy cập) | Tư vấn thực đơn AI Gemini và hộp thoại hỏi đáp | `seq_02_goi_y_thuc_don_ai` | `proc_12_ai_menu_recommendation` (`Hình 3.5`, `Hình 3.18`) |
| `UC-06` (Khách hàng) | Định vị địa điểm tổ chức tiệc trên bản đồ tương tác | Tích hợp trong `seq_03` | Nằm trong bước xác nhận đặt tiệc (`Hình 3.45`) |
| `UC-07` (Khách hàng) | Kiểm tra và áp dụng mã ưu đãi Voucher vào đơn | Tích hợp trong `seq_03` | Nằm trong giao dịch tạo đơn (`Hình 3.19`) |
| `UC-08` (Khách hàng) | Xác nhận đặt tiệc và khóa giữ nguyên liệu tối đa 15 phút | `seq_03_dat_tiec_va_giu_kho` | `proc_01_order_creation` (`Hình 3.13`, `Hình 3.19`) |
| `UC-09` (Khách hàng, SePay) | Thanh toán SePay Sandbox và trừ kho tự động qua IPN | `seq_04_thanh_toan_sepay_va_ipn` | `proc_02_sepay_payment_ipn` (`Hình 3.20`, `Hình 3.21`) |
| `UC-10` (Khách, Quản trị, Hệ thống) | Hủy đơn chờ thanh toán và tự động thu hồi giữ kho quá hạn | `seq_05`, `seq_06` | `proc_04`, `proc_05` (`Hình 3.22`, `Hình 3.23`) |
| `UC-11` (Khách hàng) | Theo dõi tiến độ đơn hàng, đặt lại và xuất hợp đồng PDF | Hồ sơ chi tiết đơn | `Hình 3.21`, `Bảng 3.8.11` |
| `UC-12` (Nhân viên) | Tiếp nhận đơn tiệc đã thanh toán và xem định mức nấu | Tích hợp trong `seq_07` | Cùng quy trình phục vụ (`Hình 3.24`) |
| `UC-13` (Nhân viên, Quản trị viên) | Cập nhật tiến độ phục vụ tiệc tuần tự | `seq_07_tiep_nhan_va_cap_nhat_phuc_vu` | `proc_03_order_fulfillment` (`Hình 3.24`) |
| `UC-14` (Nhân viên) | Tra cứu lịch sử chấm công cá nhân theo tháng | Liên kết hồ sơ nhân sự | `Hình 3.15`, `Bảng 3.8.14` |
| `UC-15` (Nhân viên) | Tra cứu phiếu lương cá nhân hàng tháng | `seq_15_tra_cuu_phieu_luong_ca_nhan` | `Hình 3.34`, `Bảng 3.8.15` |
| `UC-16` (Quản trị viên) | Quản lý món ăn, định mức BOM và thực đơn mẫu | `seq_09_quan_ly_mon_va_dinh_muc` | `proc_13_dish_bom_management` (`Hình 3.27`) |
| `UC-17` (Quản trị viên) | Lập, xác nhận, hủy phiếu nhập kho và trả nhà cung cấp | `seq_10`, `seq_11` | `proc_08`, `proc_09`, `state_02` (`Hình 3.28`–`3.30`) |
| `UC-18` (Quản trị viên, Nhân viên) | Theo dõi tồn khả dụng, kiểm kê và xuất kho nhiều đợt | `seq_08_xuat_kho_theo_dot` | `proc_10`, `proc_11`, `state_03` (`Hình 3.16`, `Hình 3.25`, `Hình 3.35`) |
| `UC-19` (Quản trị viên) | Quản trị chiến dịch mã giảm giá Voucher | Quản trị khuyến mãi | `Hình 3.13`, `Bảng 3.8.19` |
| `UC-20` (Quản trị viên) | Đối soát giao dịch SePay và xử lý hàng đợi email | `seq_12`, `seq_13` | `proc_06`, `proc_07` (`Hình 3.31`, `Hình 3.32`) |
| `UC-21` (Quản trị viên) | Quản lý tài khoản, nhân sự, chấm công, chốt và chi trả lương | `seq_14_ky_luong_va_chi_tra` | `proc_15_payroll_period` (`Hình 3.33`, `Hình 3.35`) |
| `UC-22` (Quản trị viên) | Quản lý chi phí vận hành, cấu hình lịch và báo cáo tài chính | `seq_16_bao_cao_loi_nhuan_dong_tien` | `proc_16_financial_reports` (`Hình 3.36`) |
| `UC-23` (Khách hàng, Quản trị viên) | Gửi yêu cầu hủy, duyệt hủy và hoàn tiền đơn đã thanh toán | `seq_18_huy_don_va_hoan_tien` | `proc_04_order_cancellation_refund` (`Hình 3.21`, `Hình 3.22`) |
| `UC-24` (Nhân viên, Quản trị viên) | Lập và duyệt phiếu báo hỏng nguyên liệu kèm ảnh minh chứng | `seq_19_bao_hong_va_nhap_xuat_kho` | `proc_21_spoilage_evidence` (`Hình 3.12`, `Hình 3.26`) |

#### Bộ bảng 3.8 (3.8.1 đến 3.8.24): Đặc tả chi tiết 24 Use Case (theo mẫu `Bảng 2.4–2.20` tham khảo)

*Đoạn dẫn chung:*
Theo mẫu trình bày của báo cáo tham khảo, mỗi Use Case được tách thành một bảng đặc tả hai cột, năm dòng (`Tác nhân`, `Điều kiện trước`, `Luồng chính`, `Ngoại lệ`, `Kết quả`) để người đọc tra cứu thuận tiện theo khổ giấy A4 đứng. Các bảng từ `Bảng 3.8.1` đến `Bảng 3.8.24` đặc tả đầy đủ 24 Use Case của hệ thống BanquetHub (đã bao gồm hủy đơn hoàn tiền `V26` và báo hỏng nguyên liệu `V27`).

##### UC-01: Đăng ký và xác thực OTP

*Đoạn dẫn trước bảng:* Chức năng UC-01 được thể hiện trong Hình 3.8 và đặc tả chi tiết trong Bảng 3.8.1.

*Bảng 3.8.1: Đặc tả UC-01: Đăng ký và xác thực OTP*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách vãng lai |
| Điều kiện trước | Email đăng ký chưa từng tồn tại trong hệ thống. |
| Luồng chính | Người dùng nhập họ tên, email, số điện thoại và mật khẩu; máy chủ kiểm tra định dạng, băm mật khẩu bằng BCrypt, lưu tài khoản ở trạng thái chưa xác thực và gửi mã OTP 6 chữ số có hạn 15 phút qua email; người dùng nhập lại mã để kích hoạt tài khoản. |
| Ngoại lệ | Email đã tồn tại hoặc mật khẩu không đạt quy tắc bị từ chối; mã OTP sai hoặc hết hạn được báo lỗi và cho phép yêu cầu gửi lại mã mới. |
| Kết quả | Tài khoản khách hàng được kích hoạt và cấp phiên JWT hợp lệ. |

##### UC-02: Đăng nhập, hồ sơ và đổi mật khẩu

*Đoạn dẫn trước bảng:* Chức năng UC-02 được thể hiện trong Hình 3.7, Hình 3.8, Hình 3.9 và Hình 3.10 và đặc tả chi tiết trong Bảng 3.8.2.

*Bảng 3.8.2: Đặc tả UC-02: Đăng nhập, hồ sơ và đổi mật khẩu*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng, Nhân viên, Quản trị viên |
| Điều kiện trước | Tài khoản tồn tại, đang hoạt động và đã xác thực email. |
| Luồng chính | Người dùng đăng nhập qua cổng dành cho vai trò tương ứng; máy chủ kiểm tra thông tin, lưu mốc đăng nhập cuối và cấp JWT; sau khi đăng nhập có thể xem/sửa họ tên, số điện thoại hoặc đổi mật khẩu. |
| Ngoại lệ | Sai mật khẩu, tài khoản bị khóa hoặc đăng nhập sai cổng vai trò bị từ chối truy cập. |
| Kết quả | Phiên làm việc được xác lập và thông tin hồ sơ được cập nhật đúng tài khoản. |

##### UC-03: Duyệt danh mục món ăn và thành phần

*Đoạn dẫn trước bảng:* Chức năng UC-03 được thể hiện trong Hình 3.8 và đặc tả chi tiết trong Bảng 3.8.3.

*Bảng 3.8.3: Đặc tả UC-03: Duyệt danh mục món ăn và thành phần*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách truy cập, Khách hàng |
| Điều kiện trước | Có danh mục món và món ăn đang ở trạng thái mở bán kèm định mức nguyên liệu. |
| Luồng chính | Người dùng lọc theo nhóm món hoặc nhập từ khóa tìm kiếm; mở chi tiết món để xem hình ảnh, đơn giá và bảng định lượng nguyên liệu quy đổi theo số bàn. |
| Ngoại lệ | Từ khóa không khớp trả danh sách rỗng; món bị ẩn không còn hiển thị cho khách hàng. |
| Kết quả | Khách nắm rõ giá bán và thành phần nguyên liệu của từng món trước khi phối thực đơn. |

##### UC-04: Chọn thực đơn mẫu, tự phối và lưu thực đơn

*Đoạn dẫn trước bảng:* Chức năng UC-04 được thể hiện trong Hình 3.8 và Hình 3.11 và đặc tả chi tiết trong Bảng 3.8.4.

*Bảng 3.8.4: Đặc tả UC-04: Chọn thực đơn mẫu, tự phối và lưu thực đơn*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng, Khách truy cập |
| Điều kiện trước | Các món lựa chọn đang mở bán; cần đăng nhập khi lưu thực đơn cá nhân. |
| Luồng chính | Khách chọn thực đơn mẫu hoặc tự thêm bớt món, chỉnh số phần mỗi bàn và số bàn trong giao diện tự phối; nháp lưu tạm trên `sessionStorage` và gọi API xem trước dự toán; khách đã đăng nhập có thể lưu, đổi tên, chỉnh sửa hoặc xóa thực đơn cá nhân. |
| Ngoại lệ | Nguyên liệu vượt lượng khả dụng được cảnh báo rõ trên màn hình; món trong bản nháp vừa bị tạm ẩn được loại bỏ kèm thông báo cho khách hàng. |
| Kết quả | Khách có bộ thực đơn kèm báo giá dự toán chính xác và đánh giá khả năng đáp ứng của kho. |

##### UC-05: Gợi ý thực đơn AI Gemini và Chatbot

*Đoạn dẫn trước bảng:* Chức năng UC-05 được thể hiện trong Hình 3.5 và Hình 3.12 và đặc tả chi tiết trong Bảng 3.8.5.

*Bảng 3.8.5: Đặc tả UC-05: Gợi ý thực đơn AI Gemini và Chatbot*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng, Khách truy cập |
| Điều kiện trước | Có các món đang mở bán đủ công thức nguyên liệu. |
| Luồng chính | Khách nhập số bàn, ngân sách và nguyên liệu dị ứng; máy chủ lọc món phù hợp kể cả tiếng Việt không dấu, che thông tin cá nhân rồi gọi Gemini; kiểm tra lại giá bán, định mức và tồn khả dụng từng phương án trước khi trả tối đa 3 phương án; hoặc khách hỏi trực tiếp trên hộp thoại tư vấn. |
| Ngoại lệ | Vượt hạn mức gọi bị trả mã 429; khi dịch vụ AI lỗi hoặc quá tải đồng thời, hệ thống chuyển sang bộ phối dự phòng theo quy tắc; nếu không có phương án đạt chuẩn trả danh sách rỗng. |
| Kết quả | Khách nhận các phương án thực đơn đã được máy chủ kiểm chứng giá bán và tồn kho. |

##### UC-06: Định vị địa điểm tổ chức tiệc

*Đoạn dẫn trước bảng:* Chức năng UC-06 được thể hiện trong Hình 3.8 và Hình 3.13 và đặc tả chi tiết trong Bảng 3.8.6.

*Bảng 3.8.6: Đặc tả UC-06: Định vị địa điểm tổ chức tiệc*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng |
| Điều kiện trước | Khách đang ở bước xác nhận đặt tiệc. |
| Luồng chính | Khách tìm địa chỉ bằng văn bản (Mapbox hoặc Photon) hoặc chọn trực tiếp điểm trên bản đồ OpenLayers để xác định địa điểm và tọa độ gửi kèm khi tạo đơn. |
| Ngoại lệ | Tọa độ ngoài phạm vi hợp lệ hoặc thiếu một trong hai giá trị vĩ độ, kinh độ sẽ bị từ chối. |
| Kết quả | Địa chỉ và tọa độ tổ chức tiệc được lưu chính xác trên hồ sơ đơn hàng. |

##### UC-07: Kiểm tra và áp dụng mã ưu đãi Voucher

*Đoạn dẫn trước bảng:* Chức năng UC-07 được thể hiện trong Hình 3.8 và Hình 3.13 và đặc tả chi tiết trong Bảng 3.8.7.

*Bảng 3.8.7: Đặc tả UC-07: Kiểm tra và áp dụng mã ưu đãi Voucher*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng |
| Điều kiện trước | Mã ưu đãi đang kích hoạt và nằm trong thời gian áp dụng. |
| Luồng chính | Khách xem danh sách mã công khai hoặc nhập mã tại bước xác nhận đơn để máy chủ kiểm tra giá trị đơn tối thiểu, tổng lượt còn lại và giới hạn lượt mỗi tài khoản. |
| Ngoại lệ | Mã hết hạn, hết lượt hoặc đơn chưa đủ giá trị tối thiểu bị báo lỗi và không trừ tiền. |
| Kết quả | Số tiền giảm giá (tuân thủ mức giảm trần với mã phần trăm) được tính chính xác tại máy chủ. |

##### UC-08: Xác nhận đặt tiệc và giữ nguyên liệu

*Đoạn dẫn trước bảng:* Chức năng UC-08 được thể hiện trong Hình 3.8 và Hình 3.13 và đặc tả chi tiết trong Bảng 3.8.8.

*Bảng 3.8.8: Đặc tả UC-08: Xác nhận đặt tiệc và giữ nguyên liệu*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng |
| Điều kiện trước | Có thực đơn hợp lệ, thời gian đặt cách hiện tại tối thiểu theo cấu hình mặc định 24 giờ và nằm trong khung giờ phục vụ. |
| Luồng chính | Khách gửi yêu cầu đặt tiệc kèm `idempotencyKey`; máy chủ khóa cấu hình sức chứa và các dòng nguyên liệu liên quan để kiểm tra đồng thời giờ phục vụ, giới hạn đơn ngày/ca, giá bán hiện hành, ưu đãi và tồn khả dụng; lưu đơn Chờ thanh toán, chụp đơn giá món và giữ nguyên liệu tối đa 15 phút. |
| Ngoại lệ | Trùng khóa cùng nội dung trả lại đơn cũ; trùng khóa khác nội dung bị từ chối mã 409; hết suất ngày/ca hoặc thiếu nguyên liệu sẽ hoàn tác toàn bộ giao dịch. |
| Kết quả | Đơn tiệc và phiếu giữ chỗ nguyên liệu được lưu đồng bộ, trừ ngay phần giữ chỗ khỏi tồn khả dụng. |

##### UC-09: Thanh toán SePay và trừ kho tự động

*Đoạn dẫn trước bảng:* Chức năng UC-09 được thể hiện trong Hình 3.8 và Hình 3.14 và đặc tả chi tiết trong Bảng 3.8.9.

*Bảng 3.8.9: Đặc tả UC-09: Thanh toán SePay và trừ kho tự động*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng, Cổng SePay |
| Điều kiện trước | Đơn đang chờ thanh toán, chưa thu tiền và chưa quá hạn giữ chỗ. |
| Luồng chính | Khách mở phiên thanh toán SePay có chữ ký HMAC-SHA256; khi nhận thông báo IPN hợp lệ kèm `X-Secret-Key`, máy chủ khóa đơn kiểm tra thời hạn và tồn kho một lần nữa rồi trừ tồn vật lý, chốt giá vốn tiêu hao, chuyển đơn sang Đã thanh toán và xếp hàng gửi email. |
| Ngoại lệ | Sai khóa IPN bị từ chối mã 401; thông báo lặp lại được bỏ qua không trừ kho hai lần; thông báo đến lúc thiếu tồn hoặc bị đảo hủy chuyển sang Cần đối soát. |
| Kết quả | Đơn hoàn tất thu tiền, giữ kho chuyển thành tiêu hao và giá vốn đơn hàng được chốt cố định. |

##### UC-10: Hủy đơn chờ thanh toán và thu hồi giữ kho

*Đoạn dẫn trước bảng:* Chức năng UC-10 được thể hiện trong Hình 3.8, Hình 3.15 và Hình 3.16 và đặc tả chi tiết trong Bảng 3.8.10.

*Bảng 3.8.10: Đặc tả UC-10: Hủy đơn chờ thanh toán và thu hồi giữ kho*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng, Quản trị viên, Hệ thống tự động |
| Điều kiện trước | Đơn đang ở trạng thái Chờ thanh toán; thao tác thủ công phải đúng chủ đơn hoặc quản trị viên. |
| Luồng chính | Khách hoặc quản trị viên gửi lệnh hủy; hoặc tác vụ nền quét mỗi 60 giây phát hiện đơn quá hạn 15 phút; máy chủ khóa đơn kiểm tra (kể cả hỏi lại trạng thái SePay nếu cần), đổi sang Đã hủy hoặc Quá hạn, đóng giữ chỗ kho và hoàn lượt ưu đãi. |
| Ngoại lệ | Đơn đã hoàn thành, đã hủy hoặc đã thanh toán bị từ chối hủy theo luồng trực tiếp; nếu truy vấn SePay thấy đã thu tiền thì quyết toán sang Đã thanh toán thay vì hủy. |
| Kết quả | Nguyên liệu đang giữ và lượt ưu đãi được giải phóng cho các đơn khác. |

##### UC-11: Theo dõi tiến độ đơn hàng và xuất PDF

*Đoạn dẫn trước bảng:* Chức năng UC-11 được thể hiện trong Hình 3.8 và đặc tả chi tiết trong Bảng 3.8.11.

*Bảng 3.8.11: Đặc tả UC-11: Theo dõi tiến độ đơn hàng và xuất PDF*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng |
| Điều kiện trước | Khách hàng là chủ sở hữu đơn hàng cần tra cứu. |
| Luồng chính | Khách mở danh sách hoặc chi tiết đơn để xem thanh tiến độ phục vụ, lịch sử thay đổi trạng thái, tải hợp đồng PDF hoặc bấm đặt lại để nạp món và quy mô bàn sang màn hình tự phối. |
| Ngoại lệ | Khách xem đơn của tài khoản khác bị từ chối mã 403. |
| Kết quả | Khách theo dõi minh bạch tiến độ xử lý và lưu chứng từ hợp đồng PDF. |

##### UC-12: Tiếp nhận đơn tiệc và định mức chế biến

*Đoạn dẫn trước bảng:* Chức năng UC-12 được thể hiện trong Hình 3.9 và Hình 3.17 và đặc tả chi tiết trong Bảng 3.8.12.

*Bảng 3.8.12: Đặc tả UC-12: Tiếp nhận đơn tiệc và định mức chế biến*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Nhân viên |
| Điều kiện trước | Nhân viên đăng nhập hợp lệ; đơn tiệc đã đạt trạng thái Đã thanh toán trở lên. |
| Luồng chính | Nhân viên mở lịch phục vụ theo ngày, xem danh sách món ăn, số phần và bảng định lượng nguyên liệu cần chuẩn bị cho buổi tiệc. |
| Ngoại lệ | Đơn chưa thanh toán không xuất hiện trong hàng chờ chế biến; khách hàng không truy cập được màn hình này. |
| Kết quả | Bộ phận bếp nắm chính xác khối lượng món và thời gian giao tiệc. |

##### UC-13: Cập nhật tiến độ phục vụ tiệc

*Đoạn dẫn trước bảng:* Chức năng UC-13 được thể hiện trong Hình 3.9 và Hình 3.17 và đặc tả chi tiết trong Bảng 3.8.13.

*Bảng 3.8.13: Đặc tả UC-13: Cập nhật tiến độ phục vụ tiệc*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Nhân viên, Quản trị viên |
| Điều kiện trước | Đơn đã thanh toán và đang ở trạng thái Đã thanh toán hoặc Đang chuẩn bị. |
| Luồng chính | Nhân viên hoặc quản trị viên chuyển tiến độ tuần tự từ Đã thanh toán sang Đang chuẩn bị rồi Hoàn thành; máy chủ lưu lịch sử người thao tác và xếp hàng gửi email thông báo tiến độ. |
| Ngoại lệ | Nhảy cóc bước, đi lùi trạng thái hoặc đơn đang có yêu cầu hủy chờ duyệt bị máy chủ từ chối. |
| Kết quả | Tiến độ phục vụ được cập nhật đồng bộ tới khách hàng qua trang theo dõi và email. |

##### UC-14: Tra cứu lịch sử chấm công cá nhân

*Đoạn dẫn trước bảng:* Chức năng UC-14 được thể hiện trong Hình 3.9 và đặc tả chi tiết trong Bảng 3.8.14.

*Bảng 3.8.14: Đặc tả UC-14: Tra cứu lịch sử chấm công cá nhân*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Nhân viên |
| Điều kiện trước | Tài khoản đăng nhập đã liên kết với hồ sơ nhân viên trong danh mục nhân sự. |
| Luồng chính | Nhân viên mở mục chấm công cá nhân và chọn tháng để xem trạng thái từng ngày (đủ công, nửa công hoặc nghỉ). |
| Ngoại lệ | Tài khoản chưa liên kết hồ sơ nhận thông báo hướng dẫn; không sửa được công và không xem được dữ liệu của người khác. |
| Kết quả | Nhân viên tự đối chiếu số ngày công thực tế trong tháng. |

##### UC-15: Tra cứu phiếu lương cá nhân

*Đoạn dẫn trước bảng:* Chức năng UC-15 được thể hiện trong Hình 3.9 và Hình 3.25 và đặc tả chi tiết trong Bảng 3.8.15.

*Bảng 3.8.15: Đặc tả UC-15: Tra cứu phiếu lương cá nhân*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Nhân viên |
| Điều kiện trước | Kỳ tính lương đã được quản trị chốt và tài khoản đã liên kết hồ sơ nhân viên. |
| Luồng chính | Nhân viên mở mục tra cứu phiếu lương cá nhân để xem danh sách kỳ lương đã chốt kèm công quy đổi, phụ cấp, khấu trừ, tiền thực lĩnh và trạng thái chi trả. |
| Ngoại lệ | Kỳ lương ở trạng thái nháp chưa công bố cho nhân viên; xem phiếu của người khác bị từ chối. |
| Kết quả | Nhân viên nắm rõ thu nhập theo bản chụp cố định lúc chốt kỳ lương. |

##### UC-16: Quản lý món ăn, định mức và thực đơn mẫu

*Đoạn dẫn trước bảng:* Chức năng UC-16 được thể hiện trong Hình 3.10 và Hình 3.19 và đặc tả chi tiết trong Bảng 3.8.16.

*Bảng 3.8.16: Đặc tả UC-16: Quản lý món ăn, định mức và thực đơn mẫu*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Có danh mục món và nguyên liệu trong kho. |
| Luồng chính | Quản trị viên tạo/sửa nhóm món, món ăn (tối thiểu 1.000đ), gán định lượng từng nguyên liệu cho một phần ăn, ẩn/hiện món (tự ẩn thực đơn mẫu chứa món bị ẩn) và biên tập bộ thực đơn mẫu. |
| Ngoại lệ | Món chưa có công thức hoặc định lượng không dương bị từ chối lưu; món bị ẩn không hiển thị trên trang đặt tiệc. |
| Kết quả | Giá bán và định mức nguyên liệu đồng bộ giữa đặt món, dự toán và tính giá vốn. |

##### UC-17: Lập, xác nhận, hủy phiếu nhập và trả nhà cung cấp

*Đoạn dẫn trước bảng:* Chức năng UC-17 được thể hiện trong Hình 3.10, Hình 3.20 và Hình 3.21 và đặc tả chi tiết trong Bảng 3.8.17.

*Bảng 3.8.17: Đặc tả UC-17: Lập, xác nhận, hủy phiếu nhập và trả nhà cung cấp*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Có nhà cung cấp và danh mục nguyên liệu đang hoạt động. |
| Luồng chính | Quản trị viên lập phiếu nháp, sửa hoặc xác nhận nhập để cộng tồn và tính lại giá vốn bình quân gia quyền di động, tải PDF, thanh toán đủ 100% cho nhà cung cấp, hoặc hủy phiếu đã xác nhận kèm ảnh minh chứng và lý do. |
| Ngoại lệ | Phiếu đã xác nhận không sửa theo kiểu nháp; thanh toán khác 100% giá trị phiếu bị từ chối; hủy phiếu khi không đủ tồn hoàn trả hoặc thiếu ảnh bị chặn. |
| Kết quả | Tồn kho, giá vốn bình quân và công nợ nhà cung cấp cân đối có chứng từ. |

##### UC-18: Giám sát tồn kho, kiểm kê và xuất kho nhiều đợt

*Đoạn dẫn trước bảng:* Chức năng UC-18 được thể hiện trong Hình 3.9, Hình 3.10 và Hình 3.18 và đặc tả chi tiết trong Bảng 3.8.18.

*Bảng 3.8.18: Đặc tả UC-18: Giám sát tồn kho, kiểm kê và xuất kho nhiều đợt*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Quản trị viên, Nhân viên |
| Điều kiện trước | Kho có danh mục nguyên liệu; nhân viên có nhu cầu xin xuất nguyên liệu. |
| Luồng chính | Nhân viên tạo yêu cầu xuất kho (có thể gắn mã đơn tiệc); quản trị viên cấp phát theo nhiều đợt, chốt đủ/thiếu hoặc từ chối khi chưa xuất đợt nào; nhân viên xác nhận thực nhận; quản trị viên điều chỉnh kiểm kê và theo dõi giữ chỗ. |
| Ngoại lệ | Lượng xuất vượt tồn vật lý hoặc kiểm kê giảm thấp hơn phần đang giữ chỗ bị từ chối; đã chốt xuất đủ không xuất thêm đợt mới. |
| Kết quả | Kiểm soát chặt lượng nguyên liệu giao nhận từng đợt và đối chiếu hai chiều giữa thủ kho với bếp. |

##### UC-19: Quản trị chiến dịch mã giảm giá Voucher

*Đoạn dẫn trước bảng:* Chức năng UC-19 được thể hiện trong Hình 3.10 và đặc tả chi tiết trong Bảng 3.8.19.

*Bảng 3.8.19: Đặc tả UC-19: Quản trị chiến dịch mã giảm giá Voucher*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Quản trị viên đăng nhập hợp lệ. |
| Luồng chính | Quản trị viên tạo, sửa, bật/tắt trạng thái hoặc xóa mã ưu đãi chưa phát sinh sử dụng; theo dõi số lượt đã dùng trên mỗi chiến dịch. |
| Ngoại lệ | Mã đã có đơn hàng sử dụng bị chặn xóa cứng để bảo toàn lịch sử tài chính; mức giảm phần trăm vượt 100 hoặc giá trị âm bị từ chối. |
| Kết quả | Chương trình khuyến mãi tuân thủ đúng ngân sách và điều kiện áp dụng. |

##### UC-20: Đối soát giao dịch SePay và hàng đợi email

*Đoạn dẫn trước bảng:* Chức năng UC-20 được thể hiện trong Hình 3.10, Hình 3.22 và Hình 3.23 và đặc tả chi tiết trong Bảng 3.8.20.

*Bảng 3.8.20: Đặc tả UC-20: Đối soát giao dịch SePay và hàng đợi email*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Có giao dịch ở trạng thái Cần đối soát hoặc thư gửi lỗi. |
| Luồng chính | Quản trị viên truy vấn lại trạng thái từ SePay (tối thiểu cách 30 giây mỗi lần), rồi chọn kích hoạt lại đơn (nếu đã thu tiền và đủ kho) hoặc đóng đối soát thủ công kèm lý do và mã chứng từ; đồng thời có thể gửi lại thư lỗi SMTP. |
| Ngoại lệ | Kích hoạt lại đơn khi kho thiếu hoặc đóng đối soát thiếu chứng từ giải trình bị từ chối. |
| Kết quả | Xử lý dứt điểm ngoại lệ thanh toán và khôi phục các thông báo bị gián đoạn. |

##### UC-21: Quản lý tài khoản, nhân sự, chấm công và lương

*Đoạn dẫn trước bảng:* Chức năng UC-21 được thể hiện trong Hình 3.10 và Hình 3.24 và đặc tả chi tiết trong Bảng 3.8.21.

*Bảng 3.8.21: Đặc tả UC-21: Quản lý tài khoản, nhân sự, chấm công và lương*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Có danh sách tài khoản hệ thống và hồ sơ nhân viên. |
| Luồng chính | Quản trị viên quản lý tài khoản, hồ sơ nhân sự, chấm công theo tháng, tạo kỳ lương nháp, chỉnh phụ cấp/khấu trừ (lưu nhật ký kiểm toán thay đổi), đối chiếu bản xem trước (`previewHash`) để chốt cố định phiếu lương và ghi chi trả 100%. |
| Ngoại lệ | Dữ liệu thay đổi sau lúc xem trước hoặc có nhân viên thực lĩnh âm bị chặn chốt; kỳ đã chốt khóa sửa công và phụ cấp; cấm tự khóa tài khoản quản trị đang đăng nhập hoặc tài khoản quản trị cuối cùng. |
| Kết quả | Bảng lương bảo toàn lịch sử tính toán và an toàn quyền quản trị. |

##### UC-22: Quản lý chi phí vận hành, cấu hình lịch và báo cáo

*Đoạn dẫn trước bảng:* Chức năng UC-22 được thể hiện trong Hình 3.10 và Hình 3.26 và đặc tả chi tiết trong Bảng 3.8.22.

*Bảng 3.8.22: Đặc tả UC-22: Quản lý chi phí vận hành, cấu hình lịch và báo cáo*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Quản trị viên |
| Điều kiện trước | Có dữ liệu đơn hàng, nhập xuất, công lương hoặc chi phí trong kỳ lọc. |
| Luồng chính | Quản trị viên ghi nhận chi phí vận hành, cấu hình khung giờ phục vụ và hạn mức đơn ngày/ca, xem báo cáo Doanh thu, Kho, Lương, Lợi nhuận, Dòng tiền và xuất CSV tiếng Việt. |
| Ngoại lệ | Khoảng thời gian lọc không hợp lệ (ngày bắt đầu lớn hơn ngày kết thúc) hoặc tham số xuất báo cáo sai định dạng bị từ chối. |
| Kết quả | Số liệu tài chính tổng hợp chính xác theo kỳ và xuất được tệp CSV đối chiếu. |

##### UC-23: Yêu cầu hủy và hoàn tiền đơn đã thanh toán

*Đoạn dẫn trước bảng:* Chức năng UC-23 được thể hiện trong Hình 3.8, Hình 3.10 và Hình 3.15 và đặc tả chi tiết trong Bảng 3.8.23.

*Bảng 3.8.23: Đặc tả UC-23: Yêu cầu hủy và hoàn tiền đơn đã thanh toán*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Khách hàng, Quản trị viên |
| Điều kiện trước | Đơn đã thu tiền, đang ở trạng thái Đã thanh toán hoặc Đang chuẩn bị khi chưa Hoàn thành và chưa có yêu cầu hủy khác đang mở. |
| Luồng chính | Khách gửi yêu cầu hủy kèm lý do (`5`–`500` ký tự) hoặc quản trị viên chủ động hủy hoàn tiền; hệ thống tạm dừng chuyển bước phục vụ; quản trị viên kiểm tra phiếu xuất kho để từ chối hoặc duyệt hủy để hoàn tồn kho hoặc giữ chi phí hao hụt, nhập số tiền hoàn, hình thức và mã tham chiếu hoàn rồi xác nhận Đã hoàn tiền. |
| Ngoại lệ | Đơn Đang hoàn thành/Đã hủy trước đó bị từ chối; mỗi đơn chỉ mở tối đa một yêu cầu hủy cùng lúc; tiền hoàn vượt tổng đã thu hoặc hoàn chuyển khoản thiếu mã chứng từ bị chặn. |
| Kết quả | Quy trình hủy sau thanh toán kiểm soát đồng thời tiến độ bếp, hoàn tồn kho, hạch toán doanh thu và dòng tiền thực chi hoàn trả. |

##### UC-24: Lập và duyệt phiếu báo hỏng nguyên liệu có ảnh

*Đoạn dẫn trước bảng:* Chức năng UC-24 được thể hiện trong Hình 3.9 và Hình 3.10 và đặc tả chi tiết trong Bảng 3.8.24.

*Bảng 3.8.24: Đặc tả UC-24: Lập và duyệt phiếu báo hỏng nguyên liệu có ảnh*

| Nội dung | Đặc tả |
| :--- | :--- |
| Tác nhân | Nhân viên, Quản trị viên |
| Điều kiện trước | Nguyên liệu đang hoạt động trong kho; phiếu báo hỏng bắt buộc có lý do và ảnh minh chứng. |
| Luồng chính | Nhân viên hoặc quản trị viên tải ảnh minh chứng lên và lập phiếu báo hỏng nguyên liệu; phiếu nhân viên gửi ở trạng thái Chờ duyệt; quản trị viên xem xét duyệt: khóa dòng nguyên liệu, trừ tồn vật lý bảo vệ lượng giữ chỗ, chốt `unit_cost_snapshot` và ghi sổ kho hoặc từ chối kèm lý do bắt buộc. |
| Ngoại lệ | Thiếu ảnh minh chứng, số lượng hỏng không hợp lệ, tồn khả dụng không đủ trừ hoặc từ chối thiếu ghi chú lý do bị hệ thống chặn lại. |
| Kết quả | Chi phí tổn thất hư hỏng được neo theo đúng giá vốn tại thời điểm duyệt và có chứng từ ảnh kiểm toán. |


#### Bảng 3.8B (Bổ sung theo `Bảng 2.24` báo cáo tham khảo): Ma trận truy vết yêu cầu (`RTM`)

*Đoạn dẫn trước bảng:*
Để bảo đảm mọi yêu cầu chức năng (`FR-01` đến `FR-33`) và phi chức năng (`NFR-01` đến `NFR-08`) đều có thiết kế tương ứng và nguồn kiểm chứng cụ thể, Bảng 3.8B thiết lập ma trận truy vết khép kín theo mẫu `Bảng 2.24` của báo cáo tham khảo.

*Bảng 3.8B: Ma trận truy vết yêu cầu đến thiết kế và kiểm chứng*

| Yêu cầu | Use Case và sơ đồ thiết kế tương ứng | Nguồn kiểm chứng |
| :--- | :--- | :--- |
| `FR-01`–`FR-04`, `NFR-01` | `UC-01`, `UC-02`, `UC-21` (xác thực OTP, phân quyền tuyến và quản lý tài khoản) | `Phase1IntegrationTest` (`8`), `Phase1R2Compliance` (`4`), `UserManagement` (`12`), `BugFixesUnitTest` (`4`), `SEC-01`, `SEC-02`. |
| `FR-05`, `FR-06`, `FR-18`, `FR-19`, `FR-29` | `UC-03`, `UC-04`, `UC-16` (`class_01_catalog`, `proc_13`, `proc_14`) | `Phase2IntegrationTest` (`23`), `Phase3IntegrationTest` (`34`), `Phase8Extension` (`4`), `authAndPublicPages.test.tsx`, `TC-F01`. |
| `FR-07`, `FR-08`, `NFR-03`, `NFR-05` | `UC-05` (`proc_12_ai_menu_recommendation`, `seq_02`) | `Phase5AiRecommendationTest` (`19`), `TC-F07`. |
| `FR-09`–`FR-11`, `FR-24`, `FR-30`, `NFR-02` | `UC-06`, `UC-07`, `UC-08` (`class_03_orders`, `proc_01`, `seq_03`) | `Phase3IntegrationTest` (`34`), `Phase8Extension` (`4`), `orderAndCheckoutPages.test.tsx`, `TC-F03`, `TC-F04`, `SEC-05`. |
| `FR-12`, `FR-13`, `FR-23`, `NFR-03` | `UC-09`, `UC-10`, `UC-20` (`class_04_payments`, `proc_02`, `proc_05`, `proc_06`, `state_01`, `state_02`) | `Phase4IntegrationTest` (`16`), `SePaySignerTest` (`1`), `TC-F05`, `TC-F06`, `SEC-04`. |
| `FR-14`–`FR-16`, `FR-32`, `NFR-05` | `UC-11`, `UC-12`, `UC-13`, `UC-23` (`proc_03`, `proc_04`, `proc_07`, `proc_18`, `state_01`) | `Phase2CancellationRefundIntegrationTest` (`3`), `Phase3IntegrationTest`, `SEC-03`, `TC-F10`. |
| `FR-20`–`FR-22`, `FR-31`, `FR-33`, `NFR-04` | `UC-17`, `UC-18`, `UC-24` (`class_02_inventory`, `class_06_stock_exports`, `proc_08`–`proc_11`, `proc_19`, `state_02`, `state_03`) | `Phase2IntegrationTest` (`23`), `Phase2StrictValidation` (`4`), `Phase3SpoilageEvidence` (`9`), `Phase9AuditFixes` (`5`), `inventoryAndSpoilage.test.tsx`, `TC-F02`, `TC-F11`. |
| `FR-17`, `FR-25`–`FR-28`, `NFR-04`, `NFR-06` | `UC-14`, `UC-15`, `UC-21`, `UC-22` (`class_05_payroll`, `proc_15`, `proc_16`, `state_03`) | `Phase6HrPayrollIntegrationTest` (`46`), `Phase7BusinessReportingIntegrationTest` (`10`), `adminAndEmployeePortals.test.tsx`, `TC-F08`, `TC-F09`, `Bảng 4.7`. |
| `NFR-07`, `NFR-08` | Giao diện đáp ứng (`AppRouter`), 18 mô-đun và lược đồ `V1`–`V27` | `ProjectWideInvalidDataValidationTest` (`5`), `projectWideValidationAndPortals.test.tsx` (`5`), `npm run build`; kiểm tra 6 độ rộng thủ công `TC-UI01`–`06` (`CHƯA KIỂM CHỨNG`). |

*Nhận xét sau bảng:*
Bảng 3.8B liên kết trực tiếp từng yêu cầu tới mô hình thiết kế và mã kiểm chứng, từ đó xác định các hạng mục còn cần bổ sung biên bản nghiệm thu thủ công (`TC-F01`–`TC-F11`, `TC-UI01`–`TC-UI06`).

#### Bộ bảng 3.8C (3.8C.1 đến 3.8C.6): Mô tả chi tiết sáu biểu đồ lớp (`Hình 3.11` đến `Hình 3.16`)

Mỗi biểu đồ lớp trong thư mục `04_bieu_do_lop` (`Hình 3.11` đến `Hình 3.16`) đi kèm một bảng mô tả bốn cột theo mẫu `Bảng 2.21` và `Bảng 2.22` của báo cáo tham khảo, đối chiếu trực tiếp với các lớp thực thể JPA trong mã nguồn `V1`–`V27`.

##### Bảng 3.8C.1: Mô tả biểu đồ lớp quản lý danh mục, món ăn, định mức và thực đơn (`Hình 3.11`)

*Bảng 3.8C.1: Mô tả biểu đồ lớp quản lý danh mục, món ăn, định mức và thực đơn*

| Nhóm chức năng | Mô tả | Các lớp liên quan | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| Phân loại danh mục món | Tổ chức món ăn theo nhóm khai vị, món chính, tráng miệng, đồ uống và thứ tự hiển thị. | `DishCategory`, `Dish` | Sắp xếp thực đơn theo nhóm và hỗ trợ khách lọc tìm món. |
| Quản lý thông tin món ăn | Lưu mã món, tên, mô tả, ảnh đại diện, đơn giá niêm yết (`>= 1.000` đồng) và trạng thái (`ACTIVE`/`HIDDEN`). | `Dish` | Cung cấp đơn giá chuẩn khi tự phối thực đơn, gợi ý AI và tính tiền đặt tiệc. |
| Định mức nguyên liệu (BOM) | Liên kết từng món ăn với các nguyên liệu cấu thành kèm lượng định mức chuẩn cho một phần ăn. | `Dish`, `RecipeItem`, `Ingredient` | Làm căn cứ nhân quy đổi tổng nhu cầu nguyên liệu theo số bàn khi xem trước và đặt đơn. |
| Thực đơn mẫu và thực đơn cá nhân | Lưu các gói thực đơn định sẵn theo bàn và các thực đơn tự phối lưu riêng của từng tài khoản khách hàng. | `Menu`, `MenuItem`, `CustomerSavedMenu`, `CustomerSavedMenuItem` | Khách chọn nhanh gói mẫu hoặc lưu lại cấu hình món để đặt cho các lần tiếp theo; tự ẩn gói mẫu khi ẩn món thành phần. |

##### Bảng 3.8C.2: Mô tả biểu đồ lớp quản lý kho, phiếu nhập, báo hỏng và sổ biến động (`Hình 3.12`)

*Bảng 3.8C.2: Mô tả biểu đồ lớp quản lý kho, phiếu nhập, báo hỏng và sổ biến động*

| Nhóm chức năng | Mô tả | Các lớp liên quan | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| Nhà cung cấp và nguyên liệu | Lưu hồ sơ nhà cung cấp, đơn vị tính, tồn vật lý hiện tại, ngưỡng cảnh báo tối thiểu và giá vốn bình quân. | `Supplier`, `Ingredient` | Quản lý số tồn vật lý và phát hiện các mặt hàng xuống dưới ngưỡng an toàn. |
| Phiếu nhập kho và thanh toán | Quản lý phiếu nhập nháp, xác nhận cộng tồn, hủy phiếu nhập có ảnh và chứng từ trả đủ 100% nhà cung cấp. | `StockReceipt`, `StockReceiptItem`, `SupplierPayment` | Tính lại giá vốn bình quân di động khi xác nhận nhập và theo dõi thực chi nhà cung cấp trên báo cáo Dòng tiền. |
| Kiểm kê và báo hỏng có ảnh | Lưu phiếu điều chỉnh kiểm kê, phiếu báo hỏng kèm ảnh minh chứng, trạng thái xét duyệt và `unitCostSnapshot`. | `StockAdjustment` | Giữ phiếu nhân viên gửi ở trạng thái chờ duyệt và neo giá vốn hao hụt tại thời điểm quản trị viên phê duyệt. |
| Sổ biến động kho bất biến | Ghi lại từng lần nhập, xuất, điều chỉnh, tiêu hao đơn và hoàn kho kèm tồn trước/sau và giá vốn. | `StockMovement` | Giữ lịch sử kiểm toán kho chỉ ghi thêm không sửa xóa để đối chiếu nguồn gốc số tồn. |

##### Bảng 3.8C.3: Mô tả biểu đồ lớp đơn đặt tiệc, giữ chỗ nguyên liệu 15 phút và yêu cầu hủy (`Hình 3.13`)

*Bảng 3.8C.3: Mô tả biểu đồ lớp đơn đặt tiệc, giữ chỗ nguyên liệu 15 phút và yêu cầu hủy*

| Nhóm chức năng | Mô tả | Các lớp liên quan | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| Tài khoản và cấu hình lịch phục vụ | Lưu thông tin định danh, vai trò người dùng và cấu hình giờ phục vụ, thời gian báo trước tối thiểu, trần đơn ngày/ca. | `User`, `CateringBookingSettings` | Giới hạn quyền thao tác theo vai trò và chặn nhận đơn vượt năng lực phục vụ theo ca. |
| Ghi nhận đơn tiệc và dòng món | Lưu đơn tiệc trung tâm, `idempotencyKey`, `payloadHash`, tọa độ bản đồ, mã ưu đãi và thông tin món chụp lúc đặt. | `Order`, `OrderItem`, `OrderStatusHistory`, `Voucher`, `VoucherUsage` | Giữ nguyên tên món và đơn giá tại thời điểm đặt mua, chống tạo trùng đơn và lưu lịch sử đổi trạng thái. |
| Giữ chỗ nguyên liệu tạm thời | Gắn tối đa một phiếu giữ chỗ (`UNIQUE order_id`) khóa lượng nguyên liệu cần dùng trong tối đa 15 phút. | `StockReservation`, `StockReservationItem` | Tách lượng hàng đang chờ khách thanh toán khỏi lượng tồn khả dụng dành cho đơn mới. |
| Yêu cầu hủy sau thanh toán | Lưu yêu cầu hủy của khách hoặc quản trị viên, phương án hoàn kho hoặc chịu chi phí và trạng thái duyệt hoàn tiền. | `OrderCancellationRequest` | Giới hạn mỗi đơn tối đa một yêu cầu hủy đang mở và tạm dừng chuyển bước chế biến trong lúc chờ duyệt. |

##### Bảng 3.8C.4: Mô tả biểu đồ lớp giao dịch thanh toán SePay, hoàn tiền và hàng đợi email (`Hình 3.14`)

*Bảng 3.8C.4: Mô tả biểu đồ lớp giao dịch thanh toán SePay, hoàn tiền và hàng đợi email*

| Nhóm chức năng | Mô tả | Các lớp liên quan | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| Phiên thanh toán SePay | Lưu mã tham chiếu duy nhất, mã giao dịch cổng xác nhận, số tiền, thời hạn phiên và trạng thái đối soát. | `Order`, `PaymentTransaction` | Ký biểu mẫu thanh toán HMAC-SHA256, ngăn xử lý lặp thông báo IPN và tách riêng các giao dịch Cần đối soát. |
| Nhật ký đối soát giao dịch | Ghi vết các bản tin IPN nhận từ cổng, lượt truy vấn lại SePay và thao tác đóng đối soát thủ công. | `PaymentNotificationLog` | Làm căn cứ kiểm tra khi thông báo thanh toán đến sau thời điểm hết hạn giữ chỗ kho. |
| Hoàn tiền khi hủy đơn | Lưu số tiền hoàn, phương thức hoàn (`BANK_TRANSFER`, `CASH`, `SEPAY_MANUAL`) và mã chứng từ giao dịch hoàn. | `OrderCancellationRequest`, `Order` | Cập nhật trạng thái `REFUNDED` trên đơn và đưa khoản chi hoàn tiền vào báo cáo Dòng tiền. |
| Hàng đợi gửi email bất đồng bộ | Lưu nội dung thư theo sự kiện đơn hàng hoặc yêu cầu hủy cùng số lần thử gửi lại khi lỗi mạng. | `EmailOutbox` | Tách việc gửi thư SMTP khỏi giao dịch chính và hỗ trợ gửi thông báo riêng cho từng lượt xét duyệt hủy. |

##### Bảng 3.8C.5: Mô tả biểu đồ lớp quản lý nhân sự, chấm công, kỳ lương và chi trả (`Hình 3.15`)

*Bảng 3.8C.5: Mô tả biểu đồ lớp quản lý nhân sự, chấm công, kỳ lương và chi trả*

| Nhóm chức năng | Mô tả | Các lớp liên quan | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| Hồ sơ nhân sự | Lưu mã nhân viên, vị trí công việc, mức lương cơ bản tháng và liên kết `1–1` tùy chọn với tài khoản đăng nhập. | `Employee`, `User` | Nhân viên tự xem ngày công và phiếu lương thuộc hồ sơ của mình trên cổng nhân viên. |
| Chấm công theo ngày | Lưu trạng thái làm việc (`PRESENT`, `HALF_DAY`, `ABSENT`) và hệ số ngày công tương ứng. | `Attendance` | Ràng buộc mỗi nhân viên có tối đa một bản ghi công mỗi ngày để tổng hợp khi tính lương. |
| Kỳ lương và kiểm toán điều chỉnh | Quản lý trạng thái kỳ lương (`DRAFT`, `FINALIZED`, `CLOSED`), khoản cộng/trừ và lịch sử sửa đổi. | `PayrollPeriod`, `PayrollAdjustment`, `PayrollAdjustmentAudit` | Khóa chỉnh sửa sau khi chốt kỳ theo `previewHash` và lưu lại giá trị trước/sau của mọi lần điều chỉnh. |
| Phiếu lương chốt và giải ngân | Lưu thông số lương cơ bản, ngày công, thực lĩnh tại thời điểm chốt kỳ và chứng từ chi trả lương. | `Payroll`, `SalaryPayment` | Giữ cố định phiếu lương kỳ cũ khi đổi mức lương tháng sau; tách lương đã chốt Lợi nhuận với lương đã chi Dòng tiền. |

##### Bảng 3.8C.6: Mô tả biểu đồ lớp tiêu hao định mức đơn tiệc và xuất kho theo nhiều đợt (`Hình 3.16`)

*Bảng 3.8C.6: Mô tả biểu đồ lớp tiêu hao định mức đơn tiệc và xuất kho theo nhiều đợt*

| Nhóm chức năng | Mô tả | Các lớp liên quan | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| Phiếu yêu cầu xuất kho | Lưu đề nghị xin cấp vật tư/nguyên liệu vận hành (có thể gắn mã đơn tiệc), lượng yêu cầu và kết quả xác nhận. | `Order`, `StockExportRequest`, `StockExportRequestItem` | Theo dõi nhu cầu xin cấp nguyên liệu phát sinh từ bếp và tổng lượng lũy kế thủ kho đã giao. |
| Đợt xuất kho thực tế | Tách mỗi lần thủ kho bàn giao thành một đợt riêng kèm tên người nhận và đơn giá vốn lúc xuất. | `StockExportBatch`, `StockExportBatchItem` | Hỗ trợ cấp phát nhiều đợt cho một phiếu yêu cầu và để nhân viên đối chiếu xác nhận thực nhận. |
| Tiêu hao định mức đơn tiệc | Lưu lượng nguyên liệu trừ tự động theo công thức BOM khi thanh toán IPN, giá vốn lúc trừ và cờ `restocked`. | `OrderIngredientConsumption`, `Ingredient`, `StockMovement` | Hạch toán giá vốn tiêu hao đơn tiệc vào báo cáo Lợi nhuận và hoàn tồn một lần kèm tính lại giá vốn bình quân khi duyệt hủy đơn. |

#### Bảng 3.9: Sáu miền dữ liệu và 41 bảng ứng dụng

*Đoạn dẫn trước bảng:*
Sau 27 bản cập nhật lược đồ Flyway, cơ sở dữ liệu PostgreSQL gồm `41` bảng ứng dụng (và bảng `flyway_schema_history` quản lý phiên bản). Bảng 3.9 phân nhóm toàn bộ 41 bảng vào sáu miền dữ liệu tương ứng với cấu trúc sơ đồ ERD ở mục 3.5.2.

*Bảng 3.9: Sáu miền dữ liệu và số lượng bảng ứng dụng*

| Miền dữ liệu | Số bảng | Danh sách bảng ứng dụng trong miền |
| :--- | :---: | :--- |
| Tài khoản, danh mục và lịch phục vụ | 6 | `users`, `dish_categories`, `dishes`, `ingredients`, `recipe_items`, `catering_booking_settings` |
| Kho và nhà cung cấp | 6 | `suppliers`, `stock_receipts`, `stock_receipt_items`, `stock_adjustments`, `stock_movements`, `supplier_payments` |
| Thực đơn, đặt tiệc, giữ kho và ưu đãi | 11 | `menus`, `menu_items`, `orders`, `order_items`, `stock_reservations`, `stock_reservation_items`, `order_status_histories`, `vouchers`, `voucher_usages`, `customer_saved_menus`, `customer_saved_menu_items` |
| Thanh toán, hủy đơn, tiêu hao, email và AI | 6 | `payment_transactions`, `payment_notification_logs`, `order_ingredient_consumptions`, `email_outbox`, `ai_recommendation_usage`, `order_cancellation_requests` |
| Nhân sự, lương và chi phí vận hành | 8 | `employees`, `attendances`, `payroll_periods`, `payroll_adjustments`, `payroll_adjustment_audits`, `payrolls`, `salary_payments`, `operating_expenses` |
| Xuất kho theo đợt | 4 | `stock_export_requests`, `stock_export_request_items`, `stock_export_batches`, `stock_export_batch_items` |
| Tổng cộng | 41 | Toàn bộ bảng ứng dụng khởi tạo và nâng cấp qua `V1`–`V27` |

*Nhận xét sau bảng:*
So với phiên bản `V25` (`40` bảng) trong bản thảo cũ, bảng `order_cancellation_requests` bổ sung vào miền Thanh toán, hủy đơn, tiêu hao, email và AI, nâng tổng số lên `41` bảng ứng dụng.

#### Bảng 3.10: Các trường dữ liệu cốt lõi và bảng mới cập nhật

*Đoạn dẫn trước bảng:*
Thay vì liệt kê rời rạc vài bảng, Bảng 3.10 chọn các trường và ràng buộc cốt lõi giữ tính nhất quán trong toàn bộ chu trình đặt tiệc, thanh toán, hủy đơn và báo hỏng theo mẫu `Bảng 3.2` của báo cáo tham khảo; ngay sau đó, Bảng 3.10B đặc tả chi tiết cấu trúc bảng `order_cancellation_requests` và các cột mới trên `stock_adjustments`.

*Bảng 3.10: Các trường dữ liệu cốt lõi trong quy trình đặt tiệc, thanh toán, hủy đơn và kho*

| Bảng và trường | Kiểu dữ liệu và ràng buộc PostgreSQL | Ý nghĩa thiết kế |
| :--- | :--- | :--- |
| `orders.order_code` | `VARCHAR(50); NOT NULL; UNIQUE` | Mã đơn hiển thị cho khách và gửi đối chiếu SePay, tách biệt khóa chính kỹ thuật `id`. |
| `orders.idempotency_key`, `payload_hash` | `VARCHAR(100) UNIQUE`, `VARCHAR(64)` | Phát hiện yêu cầu đặt trùng khóa gửi lặp và chặn tái sử dụng khóa cho nội dung đơn khác. |
| `orders.order_status`, `payment_status` | `VARCHAR(30)` có ràng buộc `CHECK` tập giá trị | Tách tiến độ phục vụ khỏi trạng thái tiền. |
| `orders.payment_expires_at` | `TIMESTAMPTZ NOT NULL` | Mốc hết hạn giữ chỗ nguyên liệu tối đa 15 phút hoặc rút ngắn tương ứng nếu sát giờ tổ chức. |
| `order_items.unit_price_snapshot`, `line_total` | `NUMERIC(15,2) CHECK (>= 0)` | Chụp nguyên đơn giá lúc tạo đơn, giúp đơn cũ không biến động khi đổi giá bán món. |
| `stock_reservations.order_id`, `status` | `BIGINT UNIQUE REFERENCES orders(id)` | Bảo đảm mỗi đơn có tối đa một phiếu giữ chỗ tổng để cộng gộp phần đang giữ khi tính tồn khả dụng. |
| `payment_transactions.transaction_reference` | `VARCHAR(64) NOT NULL UNIQUE` | Mã tham chiếu cấp cho phiên SePay, phục vụ trang kết quả thanh toán và chống ghi lặp IPN. |
| `order_ingredient_consumptions.unit_cost_snapshot`, `restocked` | `NUMERIC(18,4)`, `BOOLEAN DEFAULT FALSE` | Chốt giá vốn bình quân tại thời điểm thanh toán và đánh dấu hoàn kho khi duyệt hủy đơn. |
| `stock_adjustments.adjustment_category`, `unit_cost_snapshot`, `approval_status` | `VARCHAR(30)`, `NUMERIC(18,4)`, `VARCHAR(20)` | Phân loại kiểm kê, báo hỏng, hao hụt hủy nhập; neo giá vốn tại lúc duyệt để báo cáo Lợi nhuận ổn định. |
| `payrolls` và `payroll_adjustment_audits` | `UNIQUE (employee_id, payroll_period_id)` | Bảo toàn số liệu phiếu lương đã chốt kỳ và lưu chi tiết giá trị cũ, giá trị mới của từng lần sửa điều chỉnh. |

*Nhận xét sau bảng:*
Các ràng buộc duy nhất và trường bản chụp (`snapshot`) trong Bảng 3.10 bảo đảm dữ liệu lịch sử của đơn hàng, giá vốn tiêu hao, giá vốn hao hụt và phiếu lương không bị sai lệch khi danh mục hoặc đơn giá nhập thay đổi về sau.

#### Bảng 3.10B (Bổ sung theo `Bảng E.1` báo cáo tham khảo): Cấu trúc bảng `order_cancellation_requests` và cột mở rộng `stock_adjustments`

*Đoạn dẫn trước bảng:*
Để tài liệu hóa đầy đủ hai bản cập nhật mới nhất sau `V25`, Bảng 3.10B đặc tả chi tiết toàn bộ cột của bảng `order_cancellation_requests` và các cột bổ sung cho quy trình báo hỏng trên bảng `stock_adjustments`.

*Bảng 3.10B: Cấu trúc bảng `order_cancellation_requests` và cột mở rộng `stock_adjustments`*

| Bảng và trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `order_cancellation_requests.id` | `BIGSERIAL` | `PRIMARY KEY` | Khóa chính tự tăng của yêu cầu hủy đơn. |
| `order_cancellation_requests.order_id` | `BIGINT` | `NOT NULL REFERENCES orders(id) ON DELETE CASCADE`; `UNIQUE INDEX` khi `status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING')` | Đơn đặt tiệc phát sinh yêu cầu hủy; mỗi đơn chỉ có tối đa một yêu cầu hủy đang mở tại cùng thời điểm. |
| `order_cancellation_requests.requested_by`, `handled_by` | `BIGINT` | `requested_by NOT NULL REFERENCES users(id)`; `handled_by NULL REFERENCES users(id)` | Tài khoản gửi yêu cầu (khách hoặc quản trị tạo hộ) và quản trị viên duyệt/từ chối/hoàn tiền. |
| `order_cancellation_requests.source` | `VARCHAR(20)` | `NOT NULL DEFAULT 'CUSTOMER' CHECK (source IN ('CUSTOMER', 'ADMIN'))` | Phân biệt yêu cầu do khách tự gửi hay quản trị viên chủ động lập. |
| `order_cancellation_requests.status` | `VARCHAR(30)` | `NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING', 'REFUNDED', 'REJECTED'))` | Trạng thái xét duyệt yêu cầu hủy và tiến độ hoàn tiền. |
| `order_cancellation_requests.reason`, `decision_note` | `VARCHAR(500)` | `reason NOT NULL CHECK (LENGTH(TRIM) > 0)`; `decision_note NULL` | Lý do hủy đơn bắt buộc và ghi chú phản hồi của quản trị viên khi duyệt hoặc từ chối. |
| `order_cancellation_requests.stock_resolution` | `VARCHAR(30)` | `NOT NULL DEFAULT 'NONE' CHECK (stock_resolution IN ('NONE', 'RESTOCK_INGREDIENTS', 'ABSORB_COST'))` | Phương án xử lý kho: chưa xử lý, hoàn nguyên liệu về kho hoặc giữ làm chi phí tiêu hao. |
| `order_cancellation_requests.refund_amount`, `refund_method` | `NUMERIC(15,2)`, `VARCHAR(30)` | `refund_amount >= 0`; `refund_method IN ('BANK_TRANSFER', 'CASH', 'SEPAY_MANUAL')` hoặc `NULL` | Số tiền hoàn và hình thức hoàn tiền thực tế. |
| `order_cancellation_requests.refund_request_id`, `refund_reference` | `VARCHAR(64)`, `VARCHAR(100)` | `refund_request_id UNIQUE NULL`; `refund_reference NULL` | Mã yêu cầu chống trùng hoàn tiền và mã chứng từ giao dịch hoàn tiền. |
| `order_cancellation_requests.refund_requested_at`, `refunded_at` | `TIMESTAMPTZ` | `NULL` | Thời điểm tạo yêu cầu hoàn và thời điểm hoàn tất chi hoàn tiền (dùng cho báo cáo Dòng tiền). |
| `stock_adjustments.adjustment_category` | `VARCHAR(30)` | `NOT NULL DEFAULT 'MANUAL_CORRECTION' CHECK (IN ('MANUAL_CORRECTION', 'SPOILAGE', 'RECEIPT_CANCEL_LOSS'))` | Phân loại kiểm kê thủ công, báo hỏng nguyên liệu hoặc hao hụt do hủy phiếu nhập đã thanh toán. |
| `stock_adjustments.evidence_image_url` | `VARCHAR(500)` | Bắt buộc không rỗng và `quantity_change < 0` khi là `'SPOILAGE'` | Đường dẫn ảnh minh chứng tình trạng nguyên liệu hư hỏng. |
| `stock_adjustments.unit_cost_snapshot` | `NUMERIC(18,4)` | `NULL` (được gán tự động khi duyệt) | Giá vốn bình quân của nguyên liệu được chốt tại thời điểm duyệt phiếu báo hỏng. |
| `stock_adjustments.approval_status`, `reviewed_by`, `reviewed_at`, `review_note` | `VARCHAR(20)`, `BIGINT`, `TIMESTAMPTZ`, `VARCHAR(500)` | `approval_status IN ('PENDING', 'APPROVED', 'REJECTED')`; `review_note` bắt buộc khi `'REJECTED'` | Trạng thái phê duyệt phiếu báo hỏng của nhân viên, thông tin người duyệt, thời điểm duyệt và lý do từ chối. |

*Nhận xét sau bảng:*
Chỉ mục duy nhất có điều kiện trên `order_cancellation_requests` và ràng buộc kiểm tra ảnh minh chứng trên `stock_adjustments` chuyển các quy tắc chống trùng yêu cầu và bắt buộc chứng từ xuống trực tiếp tầng cơ sở dữ liệu.

#### Bộ bảng 3.10.1 đến 3.10.41: Từ điển dữ liệu đầy đủ 41 bảng ứng dụng (`V1`–`V27`, theo mẫu `Bảng 3.3–3.26` và `Bảng E.1` tham khảo)

*Đoạn dẫn chung:*
Để thay thế phần tóm tắt 9 dòng ở bản thảo cũ, các bảng từ `Bảng 3.10.1` đến `Bảng 3.10.41` đặc tả đầy đủ cấu trúc cột, kiểu dữ liệu PostgreSQL, ràng buộc và ý nghĩa nghiệp vụ của toàn bộ `41` bảng ứng dụng đã cài đặt qua `27` bản cập nhật Flyway.

### Nhóm 1. Tài khoản, danh mục nền và cấu hình lịch đặt tiệc

#### Bảng 3.10.1: Cấu trúc bảng `users`

Lưu tài khoản đăng nhập, vai trò hệ thống và thông tin xác thực OTP.

*Bảng 3.10.1: Cấu trúc bảng `users`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `full_name` | `VARCHAR(120)` | NOT NULL | Họ và tên đầy đủ. |
| `email` | `VARCHAR(150)` | NOT NULL UNIQUE | Địa chỉ thư điện tử. |
| `password_hash` | `VARCHAR(255)` | NOT NULL | Chuỗi mật khẩu đã băm bằng thuật toán BCrypt. |
| `phone` | `VARCHAR(25)` | NULL hợp lệ | Số điện thoại liên hệ. |
| `role` | `VARCHAR(30)` | NOT NULL CHECK (role IN ('ROLE_USER', 'ROLE_EMPLOYEE', 'ROLE_ADMIN')) | Vai trò phân quyền (ROLE_USER, ROLE_EMPLOYEE, ROLE_ADMIN). |
| `active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ cho biết bản ghi còn đang hoạt động hay đã khóa/ẩn. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V21__user_management_enhancements.sql] ALTER: ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ; [V22__order_event_contact_and_email_verification.sql] ALTER: ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE, ADD COLUMN IF NOT EXISTS verification_code VARCHAR(20), ADD COLUMN IF NOT EXISTS verification_expires_at TIMESTAMP WITH TIME ZONE.

#### Bảng 3.10.2: Cấu trúc bảng `dish_categories`

Lưu nhóm phân loại món ăn phục vụ duyệt thực đơn.

*Bảng 3.10.2: Cấu trúc bảng `dish_categories`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(120)` | NOT NULL | Tên hiển thị của đối tượng. |
| `description` | `VARCHAR(500)` | NULL hợp lệ | Mô tả chi tiết thông tin đối tượng. |
| `display_order` | `INTEGER` | NOT NULL DEFAULT 0 | Thứ tự sắp xếp hiển thị trên giao diện. |
| `active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ cho biết bản ghi còn đang hoạt động hay đã khóa/ẩn. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.3: Cấu trúc bảng `catering_booking_settings`

Lưu cấu hình đơn bản ghi duy nhất cho giờ phục vụ và sức chứa đặt tiệc.

*Bảng 3.10.3: Cấu trúc bảng `catering_booking_settings`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGINT` | PRIMARY KEY DEFAULT 1 CHECK (id = 1) | Khóa chính định danh tự tăng của bản ghi. |
| `daily_limit_enabled` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ bật/tắt giới hạn số đơn trong ngày. |
| `max_orders_per_day` | `INT` | NOT NULL DEFAULT 15 CHECK (max_orders_per_day BETWEEN 1 AND 500) | Số lượng đơn tiệc tối đa mỗi ngày. |
| `slot_limit_enabled` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ bật/tắt giới hạn số đơn theo ca phục vụ. |
| `max_orders_per_slot` | `INT` | NOT NULL DEFAULT 6 CHECK (max_orders_per_slot BETWEEN 1 AND 500) | Số lượng đơn tối đa trong một ca phục vụ. |
| `counted_statuses` | `VARCHAR(200)` | NOT NULL DEFAULT 'PENDING_PAYMENT, PAID, PREPARING' | Danh sách trạng thái đơn tính vào hạn mức sức chứa. |
| `service_hours_enabled` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ bật/tắt kiểm tra khung giờ phục vụ. |
| `service_start_time` | `TIME` | NOT NULL DEFAULT '07:30:00' | Giờ mở cửa tiếp nhận phục vụ tiệc. |
| `service_end_time` | `TIME` | NOT NULL DEFAULT '21:30:00' | Giờ kết thúc tiếp nhận phục vụ tiệc. |
| `service_slots_json` | `TEXT` | NOT NULL | Chuỗi JSON định nghĩa danh sách ca phục vụ trong ngày. |
| `min_lead_time_hours` | `INT` | NOT NULL DEFAULT 24 CHECK (min_lead_time_hours BETWEEN 1 AND 720) | Thời gian báo trước tối thiểu tính theo giờ (mặc định 24h). |
| `updated_by` | `VARCHAR(120)` | NULL hợp lệ | Tên tài khoản thực hiện chỉnh sửa gần nhất. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

### Nhóm 2. Kho nguyên liệu, nhà cung cấp, phiếu nhập và xuất kho nhiều đợt

#### Bảng 3.10.4: Cấu trúc bảng `ingredients`

Lưu danh mục nguyên liệu, tồn kho vật lý và giá vốn bình quân MWAC.

*Bảng 3.10.4: Cấu trúc bảng `ingredients`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(150)` | NOT NULL | Tên hiển thị của đối tượng. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu. |
| `min_stock_threshold` | `NUMERIC(12, 3)` | NOT NULL DEFAULT 0 CHECK (min_stock_threshold >= 0) | Ngưỡng tồn tối thiểu để cảnh báo nhập bổ sung. |
| `current_stock` | `NUMERIC(12, 3)` | NOT NULL DEFAULT 0 CHECK (current_stock >= 0) | Số lượng tồn kho vật lý hiện tại. |
| `avg_unit_cost` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (avg_unit_cost >= 0) | Đơn giá vốn bình quân gia quyền di động hiện hành. |
| `active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ cho biết bản ghi còn đang hoạt động hay đã khóa/ẩn. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V3__phase2_inventory_suppliers.sql] ALTER: ADD COLUMN version BIGINT NOT NULL DEFAULT 0; [V3__phase2_inventory_suppliers.sql] ALTER: ALTER COLUMN avg_unit_cost TYPE NUMERIC(18, 4).

#### Bảng 3.10.5: Cấu trúc bảng `suppliers`

Lưu thông tin liên hệ và trạng thái hợp tác của nhà cung cấp nguyên liệu.

*Bảng 3.10.5: Cấu trúc bảng `suppliers`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(180)` | NOT NULL | Tên hiển thị của đối tượng. |
| `phone` | `VARCHAR(25)` | NOT NULL | Số điện thoại liên hệ. |
| `email` | `VARCHAR(150)` | NULL hợp lệ | Địa chỉ thư điện tử. |
| `address` | `VARCHAR(300)` | NULL hợp lệ | Địa chỉ liên hệ hoặc trụ sở. |
| `note` | `VARCHAR(1000)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ cho biết bản ghi còn đang hoạt động hay đã khóa/ẩn. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.6: Cấu trúc bảng `stock_receipts`

Lưu phiếu nhập kho từ nhà cung cấp kèm trạng thái thanh toán và hủy V25.

*Bảng 3.10.6: Cấu trúc bảng `stock_receipts`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `supplier_id` | `BIGINT` | NOT NULL REFERENCES suppliers(id) | Khóa ngoại liên kết tới nhà cung cấp trong bảng suppliers. |
| `receipt_date` | `DATE` | NOT NULL | Ngày chứng từ nhập hàng. |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'CONFIRMED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `total_amount` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (total_amount >= 0) | Tổng giá trị tiền hàng của phiếu nhập. |
| `amount_paid` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (amount_paid >= 0) | Tổng số tiền đã chi trả nhà cung cấp. |
| `payment_status` | `VARCHAR(20)` | NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID')) | Trạng thái thanh toán của chứng từ. |
| `last_paid_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm ghi nhận thanh toán gần nhất. |
| `payment_note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú chứng từ chi trả nhà cung cấp. |
| `note` | `VARCHAR(1000)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_by_name` | `VARCHAR(120)` | NULL hợp lệ | Ảnh chụp họ tên người tạo tại thời điểm ghi nhận. |
| `confirmed_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm xác nhận nhập kho cộng tồn. |
| `confirmed_by` | `BIGINT` | REFERENCES users(id) | Tài khoản quản trị viên xác nhận phiếu. |
| `confirmed_by_name` | `VARCHAR(120)` | NULL hợp lệ | Tên người xác nhận phiếu tại lúc chốt. |
| `version` | `BIGINT` | NOT NULL DEFAULT 0 | Số phiên bản phục vụ kiểm soát cập nhật đồng thời (Optimistic Lock). |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT chk_receipt_paid_not_exceed_total CHECK (amount_paid <= total_amount); CONSTRAINT chk_receipt_confirmed_fields CHECK ( (status = 'DRAFT' AND confirmed_at IS NULL) OR (status = 'CONFIRMED' AND confirmed_at IS NOT NULL) ); [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: DROP CONSTRAINT IF EXISTS stock_receipts_status_check; [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: ADD CONSTRAINT stock_receipts_status_check CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')); [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: DROP CONSTRAINT IF EXISTS chk_receipt_confirmed_fields; [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: ADD CONSTRAINT chk_receipt_confirmed_fields CHECK ( (status = 'DRAFT' AND confirmed_at IS NULL) OR (status IN ('CONFIRMED', 'CANCELLED') AND confirmed_at IS NOT NULL) ); [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: ADD COLUMN IF NOT EXISTS cancel_reason_category VARCHAR(40), ADD COLUMN IF NOT EXISTS cancel_reason_detail VARCHAR(1000), ADD COLUMN IF NOT EXISTS cancel_evidence_image_url VARCHAR(500), ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS cancelled_by BIGINT REFERENCES users(id), ADD COLUMN IF NOT EXISTS cancelled_by_name VARCHAR(120).

#### Bảng 3.10.7: Cấu trúc bảng `stock_receipt_items`

Lưu từng dòng nguyên liệu, số lượng và đơn giá nhập trên phiếu nhập kho.

*Bảng 3.10.7: Cấu trúc bảng `stock_receipt_items`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `receipt_id` | `BIGINT` | NOT NULL REFERENCES stock_receipts(id) ON DELETE CASCADE | Khóa ngoại liên kết tới phiếu nhập kho trong bảng stock_receipts. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `line_no` | `INTEGER` | NOT NULL CHECK (line_no > 0) | Số thứ tự dòng hàng trong phiếu nhập. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu. |
| `quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity > 0) | Số lượng theo đơn vị tính. |
| `unit_price` | `NUMERIC(15, 2)` | NOT NULL CHECK (unit_price >= 0) | Đơn giá tại thời điểm lập chứng từ. |
| `line_total` | `NUMERIC(15, 2)` | NOT NULL CHECK (line_total >= 0) | Thành tiền của dòng chi tiết. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_receipt_item_ingredient UNIQUE (receipt_id, ingredient_id).

#### Bảng 3.10.8: Cấu trúc bảng `stock_adjustments`

Lưu phiếu điều chỉnh kiểm kê tăng hoặc giảm tồn kho kèm lý do.

*Bảng 3.10.8: Cấu trúc bảng `stock_adjustments`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `quantity_change` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity_change <> 0) | Lượng tăng hoặc giảm kiểm kê (khác 0). |
| `reason` | `VARCHAR(500)` | NOT NULL CHECK (LENGTH(TRIM) > 0) | Lý do thực hiện thao tác nghiệp vụ. |
| `created_by` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_by_name` | `VARCHAR(120)` | NULL hợp lệ | Ảnh chụp họ tên người tạo tại thời điểm ghi nhận. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
*Ràng buộc cấp bảng và bổ sung qua migration:* [V27__inventory_spoilage_evidence.sql] ALTER: ADD COLUMN adjustment_category VARCHAR(30) NOT NULL DEFAULT 'MANUAL_CORRECTION' CHECK (IN ('MANUAL_CORRECTION', 'SPOILAGE', 'RECEIPT_CANCEL_LOSS')), ADD COLUMN evidence_image_url VARCHAR(500), ADD COLUMN unit_cost_snapshot NUMERIC(18, 4), ADD COLUMN approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED' CHECK (IN ('PENDING', 'APPROVED', 'REJECTED')), ADD COLUMN reviewed_by BIGINT REFERENCES users(id), ADD COLUMN reviewed_by_name VARCHAR(120), ADD COLUMN reviewed_at TIMESTAMPTZ, ADD COLUMN review_note VARCHAR(500); CONSTRAINT chk_sa_spoilage_evidence (bắt buộc ảnh minh chứng và quantity_change < 0 khi category = SPOILAGE); CONSTRAINT chk_sa_rejected_review_note (bắt buộc review_note khi status = REJECTED).

#### Bảng 3.10.9: Cấu trúc bảng `stock_movements`

Lưu sổ cái bất biến ghi nhận mọi biến động nhập, xuất và điều chỉnh kho.

*Bảng 3.10.9: Cấu trúc bảng `stock_movements`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `movement_type` | `VARCHAR(20)` | NOT NULL CHECK (movement_type IN ('IMPORT', 'EXPORT', 'ADJUSTMENT')) | Loại biến động kho (IMPORT, EXPORT, ADJUSTMENT). |
| `quantity_change` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity_change <> 0) | Lượng thay đổi tồn kho có dấu âm hoặc dương. |
| `stock_before` | `NUMERIC(12, 3)` | NOT NULL CHECK (stock_before >= 0) | Lượng tồn vật lý ngay trước khi biến động. |
| `stock_after` | `NUMERIC(12, 3)` | NOT NULL CHECK (stock_after >= 0) | Lượng tồn vật lý ngay sau khi biến động. |
| `unit_cost` | `NUMERIC(18, 4)` | NOT NULL DEFAULT 0 CHECK (unit_cost >= 0) | Đơn giá áp dụng cho lần biến động. |
| `avg_cost_before` | `NUMERIC(18, 4)` | NOT NULL DEFAULT 0 CHECK (avg_cost_before >= 0) | Đơn giá bình quân trước biến động. |
| `avg_cost_after` | `NUMERIC(18, 4)` | NOT NULL DEFAULT 0 CHECK (avg_cost_after >= 0) | Đơn giá bình quân sau biến động. |
| `reference_type` | `VARCHAR(30)` | NOT NULL CHECK (reference_type IN ('OPENING_BALANCE', 'STOCK_RECEIPT', 'STOCK_ADJUSTMENT', 'ORDER')) | Loại chứng từ nguồn phát sinh biến động kho. |
| `reference_id` | `BIGINT` | NULL hợp lệ | Mã định danh bản ghi chứng từ nguồn. |
| `reference_code` | `VARCHAR(50)` | NULL hợp lệ | Mã hiển thị chứng từ nguồn. |
| `note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `performed_by` | `BIGINT` | REFERENCES users(id) | Tài khoản thực hiện thao tác. |
| `performed_by_name` | `VARCHAR(120)` | NOT NULL DEFAULT 'SYSTEM' | Tên người thực hiện hoặc SYSTEM. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT chk_movement_balance CHECK (stock_after = stock_before + quantity_change); CONSTRAINT chk_movement_direction CHECK ( (movement_type = 'IMPORT' AND quantity_change > 0) OR (movement_type = 'EXPORT' AND quantity_change < 0) OR (movement_type = 'ADJUSTMENT') ); [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: DROP CONSTRAINT IF EXISTS stock_movements_reference_type_check; [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: ADD CONSTRAINT stock_movements_reference_type_check CHECK ( reference_type IN ( 'OPENING_BALANCE', 'STOCK_RECEIPT', 'STOCK_RECEIPT_CANCEL', 'STOCK_ADJUSTMENT', 'STOCK_EXPORT_REQUEST', 'ORDER', 'ORDER_CANCELLATION' ) ).

#### Bảng 3.10.10: Cấu trúc bảng `stock_export_requests`

Lưu yêu cầu xuất kho nguyên liệu nhiều đợt phục vụ chế biến hoặc vận hành.

*Bảng 3.10.10: Cấu trúc bảng `stock_export_requests`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `order_id` | `BIGINT` | REFERENCES orders(id) | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `order_code_snapshot` | `VARCHAR(40)` | NULL hợp lệ | Ảnh chụp mã đơn hàng của yêu cầu xuất kho (nếu có). |
| `recipient_user_id` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người nhận nguyên liệu. |
| `recipient_name` | `VARCHAR(150)` | NOT NULL | Tên người nhận hàng tại bếp hoặc vận chuyển. |
| `recipient_role` | `VARCHAR(100)` | NULL hợp lệ | Vai trò hoặc bộ phận của người nhận. |
| `purpose` | `VARCHAR(500)` | NOT NULL | Mục đích yêu cầu xuất nguyên liệu. |
| `needed_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm cần bàn giao nguyên liệu. |
| `status` | `VARCHAR(30)` | NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'ISSUED_FULL', 'ISSUED_SHORT', 'CONFIRMED_FULL', 'CONFIRMED_SHORT', 'REJECTED', 'CANCELLED')) (bổ sung 'CANCELLED' ở V26) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `export_batch_count` | `INTEGER` | NOT NULL DEFAULT 0 CHECK (export_batch_count >= 0) | Tổng số đợt đã xuất kho cho phiếu. |
| `admin_fulfillment_note` | `VARCHAR(1000)` | NULL hợp lệ | Ghi chú xử lý xuất kho của thủ kho/Admin. |
| `shortage_reason` | `VARCHAR(1000)` | NULL hợp lệ | Lý do giải trình khi chốt xuất thiếu (ISSUED_SHORT). |
| `requested_by` | `BIGINT` | REFERENCES users(id) | Tài khoản nhân viên gửi yêu cầu. |
| `requested_by_name` | `VARCHAR(150)` | NOT NULL | Tên người tạo yêu cầu. |
| `completed_by` | `BIGINT` | REFERENCES users(id) | Tài khoản thủ kho hoàn tất chốt phiếu xuất. |
| `completed_by_name` | `VARCHAR(150)` | NULL hợp lệ | Tên thủ kho hoàn tất chốt phiếu xuất. |
| `completed_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm chốt hoàn tất cấp phát. |
| `employee_confirmed_status` | `VARCHAR(30)` | CHECK (employee_confirmed_status IS NULL OR employee_confirmed_status IN ('CONFIRMED_FULL', 'CONFIRMED_SHORT')) | Kết quả xác nhận nhận hàng của nhân viên (CONFIRMED_FULL/CONFIRMED_SHORT). |
| `employee_confirm_note` | `VARCHAR(1000)` | NULL hợp lệ | Ghi chú đối chiếu thực nhận của nhân viên. |
| `employee_confirmed_by` | `BIGINT` | REFERENCES users(id) | Tài khoản nhân viên xác nhận nhận hàng. |
| `employee_confirmed_by_name` | `VARCHAR(150)` | NULL hợp lệ | Tên nhân viên xác nhận nhận hàng. |
| `employee_confirmed_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm xác nhận nhận hàng. |
| `rejected_reason` | `VARCHAR(500)` | NULL hợp lệ | Lý do từ chối phiếu yêu cầu xuất kho. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.11: Cấu trúc bảng `stock_export_request_items`

Lưu tổng lượng yêu cầu và tổng lượng đã xuất theo từng nguyên liệu.

*Bảng 3.10.11: Cấu trúc bảng `stock_export_request_items`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `request_id` | `BIGINT` | NOT NULL REFERENCES stock_export_requests(id) ON DELETE CASCADE | Khóa ngoại liên kết tới phiếu yêu cầu xuất kho. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu. |
| `requested_quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (requested_quantity > 0) | Tổng lượng nguyên liệu đề nghị xuất. |
| `issued_quantity` | `NUMERIC(12, 3)` | NOT NULL DEFAULT 0 CHECK (issued_quantity >= 0) | Lượng nguyên liệu đã xuất lũy kế qua các đợt. |
| `note` | `VARCHAR(300)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_export_req_ingredient UNIQUE (request_id, ingredient_id).

#### Bảng 3.10.12: Cấu trúc bảng `stock_export_batches`

Lưu từng đợt bàn giao thực tế thuộc một phiếu yêu cầu xuất kho.

*Bảng 3.10.12: Cấu trúc bảng `stock_export_batches`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `request_id` | `BIGINT` | NOT NULL REFERENCES stock_export_requests(id) ON DELETE CASCADE | Khóa ngoại liên kết tới phiếu yêu cầu xuất kho. |
| `batch_no` | `INTEGER` | NOT NULL CHECK (batch_no > 0) | Số thứ tự đợt xuất trong cùng phiếu (1, 2,...). |
| `handed_over_to` | `VARCHAR(150)` | NOT NULL | Tên người trực tiếp nhận bàn giao trong đợt. |
| `note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `issued_by` | `BIGINT` | REFERENCES users(id) | Tài khoản thủ kho thực hiện xuất đợt. |
| `issued_by_name` | `VARCHAR(150)` | NOT NULL | Tên thủ kho thực hiện xuất đợt. |
| `issued_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm ghi nhận đợt xuất kho. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_export_batch_no UNIQUE (request_id, batch_no).

#### Bảng 3.10.13: Cấu trúc bảng `stock_export_batch_items`

Lưu lượng nguyên liệu và đơn giá vốn snapshot của từng đợt xuất kho.

*Bảng 3.10.13: Cấu trúc bảng `stock_export_batch_items`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `batch_id` | `BIGINT` | NOT NULL REFERENCES stock_export_batches(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đợt xuất kho. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu. |
| `quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity > 0) | Số lượng theo đơn vị tính. |
| `unit_cost_snapshot` | `NUMERIC(18, 4)` | NOT NULL DEFAULT 0 | Đơn giá vốn MWAC tại thời điểm xuất đợt. |

### Nhóm 3. Món ăn, công thức BOM, thực đơn mẫu và thực đơn cá nhân

#### Bảng 3.10.14: Cấu trúc bảng `dishes`

Lưu món ăn đơn lẻ, giá bán niêm yết và trạng thái phục vụ.

*Bảng 3.10.14: Cấu trúc bảng `dishes`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(180)` | NOT NULL | Tên hiển thị của đối tượng. |
| `description` | `TEXT` | NULL hợp lệ | Mô tả chi tiết thông tin đối tượng. |
| `image_url` | `VARCHAR(500)` | NULL hợp lệ | Đường dẫn ảnh minh họa lưu trữ. |
| `price` | `NUMERIC(15, 2)` | NOT NULL CHECK (price > 0) | Đơn giá bán niêm yết cho một khẩu phần món. |
| `status` | `VARCHAR(30)` | NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'HIDDEN')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `category_id` | `BIGINT` | NOT NULL REFERENCES dish_categories(id) | Khóa ngoại trỏ tới danh mục món ăn. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.15: Cấu trúc bảng `recipe_items`

Lưu định mức nguyên liệu tiêu hao cho một khẩu phần món ăn (BOM).

*Bảng 3.10.15: Cấu trúc bảng `recipe_items`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `dish_id` | `BIGINT` | NOT NULL REFERENCES dishes(id) ON DELETE CASCADE | Khóa ngoại liên kết tới món ăn trong bảng dishes. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity > 0) | Số lượng theo đơn vị tính. |
| `note` | `VARCHAR(255)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_recipe_dish_ingredient UNIQUE (dish_id, ingredient_id).

#### Bảng 3.10.16: Cấu trúc bảng `menus`

Lưu danh mục các bộ thực đơn mẫu định sẵn theo bàn.

*Bảng 3.10.16: Cấu trúc bảng `menus`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(200)` | NOT NULL | Tên hiển thị của đối tượng. |
| `description` | `TEXT` | NULL hợp lệ | Mô tả chi tiết thông tin đối tượng. |
| `image_url` | `VARCHAR(500)` | NULL hợp lệ | Đường dẫn ảnh minh họa lưu trữ. |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'HIDDEN', 'ARCHIVED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.17: Cấu trúc bảng `menu_items`

Lưu danh sách món ăn và số phần mặc định trên mỗi bàn của thực đơn mẫu.

*Bảng 3.10.17: Cấu trúc bảng `menu_items`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `menu_id` | `BIGINT` | NOT NULL REFERENCES menus(id) ON DELETE CASCADE | Khóa ngoại liên kết tới thực đơn mẫu trong bảng menus. |
| `dish_id` | `BIGINT` | NOT NULL REFERENCES dishes(id) | Khóa ngoại liên kết tới món ăn trong bảng dishes. |
| `quantity_per_table` | `INTEGER` | NOT NULL DEFAULT 1 CHECK (quantity_per_table > 0) | Số lượng phần ăn quy định cho mỗi bàn tiệc. |
| `display_order` | `INTEGER` | NOT NULL DEFAULT 0 | Thứ tự sắp xếp hiển thị trên giao diện. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_menu_dish UNIQUE (menu_id, dish_id).

#### Bảng 3.10.18: Cấu trúc bảng `customer_saved_menus`

Lưu thực đơn tự phối cá nhân của từng tài khoản khách hàng.

*Bảng 3.10.18: Cấu trúc bảng `customer_saved_menus`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `user_id` | `BIGINT` | NOT NULL REFERENCES users(id) ON DELETE CASCADE | Khóa ngoại liên kết tới tài khoản trong bảng users. |
| `name` | `VARCHAR(150)` | NOT NULL | Tên hiển thị của đối tượng. |
| `note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `default_table_count` | `INT` | NOT NULL DEFAULT 5 CHECK (default_table_count BETWEEN 1 AND 500) | Số bàn mặc định lưu kèm thực đơn cá nhân. |
| `default_guest_count` | `INT` | NOT NULL DEFAULT 50 CHECK (default_guest_count BETWEEN 1 AND 7500) | Số khách mặc định lưu kèm thực đơn cá nhân. |
| `source` | `VARCHAR(30)` | NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'AI_RECOMMENDATION')) | Nguồn tạo thực đơn (MANUAL hoặc AI_RECOMMENDATION). |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.19: Cấu trúc bảng `customer_saved_menu_items`

Lưu danh sách món ăn và số phần/bàn trong thực đơn cá nhân của khách.

*Bảng 3.10.19: Cấu trúc bảng `customer_saved_menu_items`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `saved_menu_id` | `BIGINT` | NOT NULL REFERENCES customer_saved_menus(id) ON DELETE CASCADE | Khóa ngoại liên kết tới thực đơn cá nhân của khách hàng. |
| `dish_id` | `BIGINT` | NOT NULL REFERENCES dishes(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới món ăn trong bảng dishes. |
| `quantity_per_table` | `INT` | NOT NULL DEFAULT 1 CHECK (quantity_per_table BETWEEN 1 AND 100) | Số lượng phần ăn quy định cho mỗi bàn tiệc. |
| `display_order` | `INT` | NOT NULL DEFAULT 0 | Thứ tự sắp xếp hiển thị trên giao diện. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_saved_menu_dish UNIQUE (saved_menu_id, dish_id).

### Nhóm 4. Đơn đặt tiệc, giữ chỗ kho và chiến dịch khuyến mãi

#### Bảng 3.10.20: Cấu trúc bảng `orders`

Lưu đơn đặt tiệc, ảnh chụp tổng tiền, lịch phục vụ, vị trí bản đồ và trạng thái.

*Bảng 3.10.20: Cấu trúc bảng `orders`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã đơn tiệc hiển thị công khai và gửi SePay. |
| `user_id` | `BIGINT` | REFERENCES users(id) | Khóa ngoại liên kết tới tài khoản trong bảng users. |
| `customer_name` | `VARCHAR(120)` | NOT NULL | Họ tên người đặt tiệc. |
| `customer_phone` | `VARCHAR(25)` | NOT NULL | Số điện thoại người đặt tiệc. |
| `customer_email` | `VARCHAR(150)` | NOT NULL | Email nhận thông báo đơn hàng và hóa đơn. |
| `event_date_time` | `TIMESTAMPTZ` | NOT NULL | Ngày và giờ tổ chức tiệc theo yêu cầu khách. |
| `table_count` | `INTEGER` | NOT NULL CHECK (table_count > 0) | Tổng số bàn tiệc đặt phục vụ. |
| `note` | `VARCHAR(1000)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `menu_id` | `BIGINT` | REFERENCES menus(id) | Khóa ngoại liên kết tới thực đơn mẫu trong bảng menus. |
| `menu_name_snapshot` | `VARCHAR(200)` | NULL hợp lệ | Ảnh chụp tên thực đơn mẫu. |
| `total_amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (total_amount >= 0) | Tổng thanh toán cuối cùng sau giảm giá. |
| `order_status` | `VARCHAR(30)` | NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (order_status IN ('PENDING_PAYMENT', 'PAID', 'PREPARING', 'COMPLETED', 'CANCELLED', 'EXPIRED')) | Tiến độ xử lý đơn. |
| `payment_status` | `VARCHAR(30)` | NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'REFUNDED')) | Trạng thái thanh toán của chứng từ. |
| `payment_expires_at` | `TIMESTAMPTZ` | NOT NULL | Mốc hết hạn giữ chỗ nguyên liệu tối đa 15 phút. |
| `idempotency_key` | `VARCHAR(100)` | UNIQUE | Khóa chống gửi trùng lặp từ phía client. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V7__order_location_guest_count.sql] ALTER: ADD COLUMN IF NOT EXISTS event_location VARCHAR(255); [V7__order_location_guest_count.sql] ALTER: ADD COLUMN IF NOT EXISTS guest_count INTEGER; [V8__order_payload_hash.sql] ALTER: ADD COLUMN IF NOT EXISTS payload_hash VARCHAR(64); [V8__order_payload_hash.sql] ALTER: ADD COLUMN IF NOT EXISTS is_custom_items BOOLEAN NOT NULL DEFAULT FALSE; [V9__payment_settlement.sql] ALTER: DROP CONSTRAINT IF EXISTS orders_payment_status_check; [V9__payment_settlement.sql] ALTER: ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('UNPAID','PARTIALLY_PAID','PAID','REFUNDED','PAYMENT_REVIEW')); [V13__order_map_coordinates.sql] ALTER: ADD COLUMN event_latitude NUMERIC(9,6), ADD COLUMN event_longitude NUMERIC(9,6), ADD CONSTRAINT orders_event_coordinates_check CHECK ( (event_latitude IS NULL AND event_longitude IS NULL) OR (event_latitude IS NOT NULL AND event_longitude IS NOT NULL AND event_latitude BETWEEN -90 AND 90 AND event_longitude BETWEEN -180 AND 180) ); [V20__phase7_reporting_and_expenses.sql] ALTER: ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ; [V22__order_event_contact_and_email_verification.sql] ALTER: ADD COLUMN IF NOT EXISTS contact_name VARCHAR(120), ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(25); [V23__create_vouchers_table.sql] ALTER: ADD COLUMN IF NOT EXISTS voucher_code VARCHAR(50) NULL; [V23__create_vouchers_table.sql] ALTER: ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0); [V23__create_vouchers_table.sql] ALTER: ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(15, 2) NULL; [V26__order_cancellation_requests.sql] ALTER: ADD COLUMN IF NOT EXISTS cancellation_reason VARCHAR(500), ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS cancelled_by BIGINT REFERENCES users(id).

#### Bảng 3.10.21: Cấu trúc bảng `order_items`

Lưu ảnh chụp tên món, đơn giá và số lượng của từng món tại thời điểm đặt đơn.

*Bảng 3.10.21: Cấu trúc bảng `order_items`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `dish_id` | `BIGINT` | NOT NULL REFERENCES dishes(id) | Khóa ngoại liên kết tới món ăn trong bảng dishes. |
| `dish_name_snapshot` | `VARCHAR(180)` | NOT NULL | Ảnh chụp tên món ăn tại lúc tạo đơn. |
| `unit_price_snapshot` | `NUMERIC(15, 2)` | NOT NULL CHECK (unit_price_snapshot >= 0) | Ảnh chụp đơn giá món tại lúc tạo đơn. |
| `quantity_per_table` | `INTEGER` | NOT NULL CHECK (quantity_per_table > 0) | Số lượng phần ăn quy định cho mỗi bàn tiệc. |
| `total_quantity` | `INTEGER` | NOT NULL CHECK (total_quantity > 0) | Tổng số phần món (= số bàn * phần/bàn). |
| `line_total` | `NUMERIC(15, 2)` | NOT NULL CHECK (line_total >= 0) | Thành tiền của dòng chi tiết. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_order_dish UNIQUE (order_id, dish_id).

#### Bảng 3.10.22: Cấu trúc bảng `stock_reservations`

Lưu phiếu giữ nguyên liệu tạm thời gắn 1-1 với mỗi đơn đặt tiệc.

*Bảng 3.10.22: Cấu trúc bảng `stock_reservations`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RELEASED', 'FULFILLED', 'EXPIRED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm tự động hết hiệu lực giữ kho. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `released_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm giải phóng hoặc tiêu hao giữ kho. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V9__payment_settlement.sql] ALTER: DROP CONSTRAINT IF EXISTS stock_reservations_status_check; [V9__payment_settlement.sql] ALTER: ADD CONSTRAINT stock_reservations_status_check CHECK (status IN ('ACTIVE','RELEASED','FULFILLED','EXPIRED','CONSUMED')).

#### Bảng 3.10.23: Cấu trúc bảng `stock_reservation_items`

Lưu lượng nguyên liệu bị giữ chi tiết theo từng mặt hàng trong thời hạn chờ.

*Bảng 3.10.23: Cấu trúc bảng `stock_reservation_items`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `reservation_id` | `BIGINT` | NOT NULL REFERENCES stock_reservations(id) ON DELETE CASCADE | Khóa ngoại liên kết tới phiếu giữ kho trong bảng stock_reservations. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `reserved_quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (reserved_quantity > 0) | Lượng nguyên liệu bị khóa giữ cho đơn. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_reservation_ingredient UNIQUE (reservation_id, ingredient_id).

#### Bảng 3.10.24: Cấu trúc bảng `order_status_histories`

Lưu vết lịch sử chuyển đổi trạng thái đơn tiệc và người thực hiện.

*Bảng 3.10.24: Cấu trúc bảng `order_status_histories`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `from_status` | `VARCHAR(30)` | NULL hợp lệ | Trạng thái trước khi chuyển. |
| `to_status` | `VARCHAR(30)` | NOT NULL | Trạng thái mới sau khi chuyển. |
| `changed_by` | `BIGINT` | REFERENCES users(id) | Tài khoản thực hiện chuyển trạng thái. |
| `changed_by_name` | `VARCHAR(120)` | NOT NULL DEFAULT 'SYSTEM' | Tên người thực hiện hoặc SYSTEM. |
| `reason` | `VARCHAR(500)` | NULL hợp lệ | Lý do thực hiện thao tác nghiệp vụ. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

#### Bảng 3.10.25: Cấu trúc bảng `vouchers`

Lưu cấu hình chiến dịch mã giảm giá theo tỷ lệ phần trăm hoặc số tiền cố định.

*Bảng 3.10.25: Cấu trúc bảng `vouchers`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(255)` | NOT NULL | Tên hiển thị của đối tượng. |
| `description` | `TEXT` | NULL hợp lệ | Mô tả chi tiết thông tin đối tượng. |
| `discount_type` | `VARCHAR(20)` | NOT NULL CHECK (discount_type IN ('FIXED', 'PERCENTAGE')) | Kiểu giảm giá (FIXED hoặc PERCENTAGE). |
| `discount_value` | `NUMERIC(15, 2)` | NOT NULL CHECK (discount_value > 0) | Giá trị giảm theo VNĐ hoặc phần trăm. |
| `max_discount_amount` | `NUMERIC(15, 2)` | NULL CHECK (max_discount_amount IS NULL OR max_discount_amount > 0) | Mức giảm tối đa áp dụng cho kiểu phần trăm. |
| `min_order_amount` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (min_order_amount >= 0) | Giá trị đơn hàng tối thiểu để áp dụng mã. |
| `start_date` | `TIMESTAMPTZ` | NULL | Thời điểm bắt đầu hiệu lực khuyến mãi. |
| `end_date` | `TIMESTAMPTZ` | NULL | Thời điểm hết hạn khuyến mãi. |
| `usage_limit` | `INT` | NULL CHECK (usage_limit IS NULL OR usage_limit > 0) | Giới hạn tổng lượt dùng toàn hệ thống. |
| `used_count` | `INT` | NOT NULL DEFAULT 0 CHECK (used_count >= 0) | Số lượt mã đã được sử dụng hiện tại. |
| `limit_per_user` | `INT` | NOT NULL DEFAULT 1 CHECK (limit_per_user > 0) | Giới hạn số lần sử dụng tối đa trên một tài khoản. |
| `is_active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ bật hoặc tắt hiệu lực áp dụng. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.26: Cấu trúc bảng `voucher_usages`

Lưu lịch sử sử dụng mã giảm giá theo từng đơn hàng và khách hàng.

*Bảng 3.10.26: Cấu trúc bảng `voucher_usages`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `voucher_id` | `BIGINT` | NOT NULL REFERENCES vouchers(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới mã giảm giá đã áp dụng. |
| `user_id` | `BIGINT` | NULL REFERENCES users(id) ON DELETE SET NULL | Khóa ngoại liên kết tới tài khoản trong bảng users. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `discount_amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (discount_amount >= 0) | Số tiền giảm thực tế ghi nhận trên đơn hàng. |
| `used_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm ghi nhận lượt sử dụng. |

### Nhóm 5. Thanh toán SePay, tiêu hao nguyên liệu, hàng đợi email và AI

#### Bảng 3.10.27: Cấu trúc bảng `payment_transactions`

Lưu các phiên giao dịch thanh toán SePay và kết quả đối soát ngoại lệ.

*Bảng 3.10.27: Cấu trúc bảng `payment_transactions`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `provider` | `VARCHAR(20)` | NOT NULL DEFAULT 'VNPAY' | Cổng thanh toán tích hợp. |
| `transaction_reference` | `VARCHAR(64)` | NOT NULL UNIQUE | Mã tham chiếu giao dịch nội bộ duy nhất. |
| `provider_transaction_no` | `VARCHAR(30)` | NULL hợp lệ | Mã giao dịch trả về từ cổng thanh toán. |
| `amount` | `NUMERIC(15,2)` | NOT NULL CHECK(amount>0) | Giá trị tiền tệ của giao dịch hoặc khoản mục. |
| `currency` | `VARCHAR(3)` | NOT NULL DEFAULT 'VND' | Đơn vị tiền tệ. |
| `status` | `VARCHAR(30)` | NOT NULL CHECK(status IN ('PENDING','SUCCESS','FAILED','CANCELLED','EXPIRED','REVIEW_REQUIRED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `response_code` | `VARCHAR(2)` | NULL hợp lệ | Mã phản hồi cổng thanh toán. |
| `transaction_status` | `VARCHAR(2)` | NULL hợp lệ | Mã trạng thái giao dịch tại cổng. |
| `bank_code` | `VARCHAR(20)` | NULL hợp lệ | Mã ngân hàng hoặc phương thức thanh toán. |
| `pay_date` | `VARCHAR(14)` | NULL hợp lệ | Chuỗi thời gian thanh toán do cổng trả về. |
| `payment_url` | `TEXT` | NOT NULL | Đường dẫn hoặc biểu mẫu checkout gửi tới cổng. |
| `failure_reason` | `VARCHAR(500)` | NULL hợp lệ | Lý do thất bại hoặc ghi chú đối soát ngoại lệ. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm cập nhật bản ghi gần nhất. |
| `paid_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm xác nhận hoàn tất thanh toán. |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm hết hiệu lực phiên thanh toán. |
| `last_queried_at` | `TIMESTAMPTZ` | NULL hợp lệ | Lần gần nhất Admin truy vấn trạng thái từ cổng SePay. |
| `query_count` | `INTEGER` | NOT NULL DEFAULT 0 | Tổng số lượt truy vấn lại cổng thanh toán. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V11__payment_review_resolution.sql] ALTER: DROP CONSTRAINT payment_transactions_status_check; [V11__payment_review_resolution.sql] ALTER: ADD CONSTRAINT payment_transactions_status_check CHECK (status IN ('PENDING','SUCCESS','FAILED','CANCELLED','EXPIRED','REVIEW_REQUIRED','REVIEW_CLOSED')); [V14__sepay_checkout.sql] ALTER: ALTER COLUMN provider SET DEFAULT 'SEPAY'; [V14__sepay_checkout.sql] ALTER: ALTER COLUMN provider_transaction_no TYPE VARCHAR(100).

#### Bảng 3.10.28: Cấu trúc bảng `order_ingredient_consumptions`

Lưu lượng nguyên liệu thực tế trừ kho và đơn giá vốn tại lúc đơn PAID.

*Bảng 3.10.28: Cấu trúc bảng `order_ingredient_consumptions`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `quantity_used` | `NUMERIC(12,3)` | NOT NULL CHECK(quantity_used>0) | Tổng lượng nguyên liệu đã tiêu hao cho đơn. |
| `unit_cost_snapshot` | `NUMERIC(18,4)` | NOT NULL CHECK(unit_cost_snapshot>=0) | Đơn giá vốn MWAC chụp lại tại lúc quyết toán. |
| `total_cost` | `NUMERIC(24,4)` | NOT NULL CHECK(total_cost>=0) | Thành tiền giá vốn tiêu hao của nguyên liệu trong đơn. |
| `recorded_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm chốt bản ghi tiêu hao. |

*Ràng buộc cấp bảng và bổ sung qua migration:* UNIQUE(order_id,ingredient_id); [V26__order_cancellation_requests.sql] ALTER: ADD COLUMN IF NOT EXISTS restocked BOOLEAN NOT NULL DEFAULT FALSE.

#### Bảng 3.10.29: Cấu trúc bảng `payment_notification_logs`

Lưu nhật ký tiếp nhận IPN, truy vấn SePay và thao tác đối soát thủ công.

*Bảng 3.10.29: Cấu trúc bảng `payment_notification_logs`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `transaction_reference` | `VARCHAR(64)` | NULL hợp lệ | Mã tham chiếu giao dịch liên quan. |
| `source` | `VARCHAR(20)` | NOT NULL | Nguồn ghi nhận log (IPN, QUERY, ADMIN_RESOLVE). |
| `result_code` | `VARCHAR(20)` | NOT NULL | Mã kết quả xử lý đối soát. |
| `detail` | `VARCHAR(500)` | NULL hợp lệ | Thông điệp mô tả kết quả xử lý. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

#### Bảng 3.10.30: Cấu trúc bảng `email_outbox`

Lưu hàng đợi gửi email bất đồng bộ theo cơ chế Outbox.

*Bảng 3.10.30: Cấu trúc bảng `email_outbox`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `event_type` | `VARCHAR(40)` | NOT NULL CHECK (event_type IN ('PAYMENT_CONFIRMED','ORDER_PREPARING','ORDER_COMPLETED')) | Loại sự kiện email (PAYMENT_CONFIRMED, ORDER_PREPARING, ORDER_COMPLETED). |
| `recipient` | `VARCHAR(254)` | NOT NULL | Địa chỉ email người nhận. |
| `subject` | `VARCHAR(255)` | NOT NULL | Tiêu đề thư điện tử. |
| `html_body` | `TEXT` | NOT NULL | Nội dung HTML đã kết xuất sẵn cho bức thư. |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PROCESSING','SENT','FAILED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `attempts` | `INTEGER` | NOT NULL DEFAULT 0 | Số lần đã thử gửi SMTP. |
| `last_error` | `VARCHAR(500)` | NULL hợp lệ | Thông báo lỗi SMTP gần nhất nếu gửi thất bại. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `sent_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm gửi email thành công. |
| `next_attempt_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Mốc thời gian được phép thử gửi lại kế tiếp. |
| `lease_until` | `TIMESTAMPTZ` | NULL hợp lệ | Thời hạn khóa xử lý (5 phút) tránh hai worker gửi trùng. |
| `claim_token` | `VARCHAR(36)` | NULL hợp lệ | Mã nhận diện phiên xử lý giữ khóa bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V26__order_cancellation_requests.sql] ALTER: ADD COLUMN IF NOT EXISTS cancellation_request_id BIGINT REFERENCES order_cancellation_requests(id) ON DELETE SET NULL; mở rộng event_type gồm thêm 'ORDER_CANCELLED', 'CANCELLATION_REJECTED', 'REFUND_CONFIRMED'; tách chỉ mục duy nhất có điều kiện uq_email_outbox_order_event và uq_email_outbox_cancel_req_event.

#### Bảng 3.10.31: Cấu trúc bảng `ai_recommendation_usage`

Lưu nhật ký gọi mô hình Gemini AI, số token và thời gian phản hồi.

*Bảng 3.10.31: Cấu trúc bảng `ai_recommendation_usage`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `user_id` | `BIGINT` | NOT NULL REFERENCES users(id) ON DELETE CASCADE | Khóa ngoại liên kết tới tài khoản trong bảng users. |
| `model` | `VARCHAR(100)` | NOT NULL | Tên mô hình AI đã gọi hoặc RULE_BASED. |
| `source` | `VARCHAR(50)` | NOT NULL | Nguồn phương án trả về (GEMINI hoặc RULE_BASED). |
| `status` | `VARCHAR(50)` | NOT NULL | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `prompt_tokens` | `INTEGER` | NULL hợp lệ | Số token đầu vào gửi tới mô hình AI. |
| `output_tokens` | `INTEGER` | NULL hợp lệ | Số token đầu ra mô hình phản hồi. |
| `response_time_ms` | `BIGINT` | NOT NULL | Thời gian xử lý yêu cầu gợi ý tính bằng mili-giây. |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

### Nhóm 6. Nhân sự, chấm công, kỳ lương và chi phí vận hành

#### Bảng 3.10.32: Cấu trúc bảng `employees`

Lưu hồ sơ nhân sự vận hành và liên kết tùy chọn tới tài khoản đăng nhập.

*Bảng 3.10.32: Cấu trúc bảng `employees`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `employee_code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nhân viên duy nhất nội bộ. |
| `user_id` | `BIGINT` | UNIQUE REFERENCES users(id) ON DELETE SET NULL | Khóa ngoại liên kết tới tài khoản trong bảng users. |
| `full_name` | `VARCHAR(120)` | NOT NULL | Họ và tên đầy đủ. |
| `phone` | `VARCHAR(25)` | NULL hợp lệ | Số điện thoại liên hệ. |
| `email` | `VARCHAR(150)` | NULL hợp lệ | Địa chỉ thư điện tử. |
| `position` | `VARCHAR(80)` | NOT NULL | Chức danh hoặc vị trí công việc. |
| `hire_date` | `DATE` | NOT NULL | Ngày bắt đầu vào làm việc. |
| `base_salary` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (base_salary >= 0) | Mức lương cơ bản tháng theo 26 công chuẩn. |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'INACTIVE')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `note` | `TEXT` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.33: Cấu trúc bảng `attendances`

Lưu bảng chấm công hằng ngày theo từng nhân viên.

*Bảng 3.10.33: Cấu trúc bảng `attendances`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `employee_id` | `BIGINT` | NOT NULL REFERENCES employees(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới hồ sơ nhân viên trong bảng employees. |
| `work_date` | `DATE` | NOT NULL | Ngày chấm công. |
| `attendance_status` | `VARCHAR(20)` | NOT NULL CHECK (attendance_status IN ('PRESENT', 'HALF_DAY', 'ABSENT')) | Trạng thái công nhật (PRESENT, HALF_DAY, ABSENT). |
| `work_units` | `NUMERIC(3, 1)` | NOT NULL CHECK (work_units IN (0.0, 0.5, 1.0)) | Hệ số ngày công quy đổi (1.0, 0.5 hoặc 0.0). |
| `note` | `TEXT` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `VARCHAR(120)` | NULL hợp lệ | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_attendance_employee_date UNIQUE (employee_id, work_date).

#### Bảng 3.10.34: Cấu trúc bảng `payroll_periods`

Lưu kỳ tính lương hằng tháng và số công chuẩn.

*Bảng 3.10.34: Cấu trúc bảng `payroll_periods`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `year` | `INT` | NOT NULL CHECK (year >= 2000 AND year <= 2100) | Năm tài chính của kỳ lương. |
| `month` | `INT` | NOT NULL CHECK (month >= 1 AND month <= 12) | Tháng của kỳ lương (1–12). |
| `standard_workdays` | `NUMERIC(5, 2)` | NOT NULL DEFAULT 26.0 CHECK (standard_workdays > 0) | Số ngày công chuẩn trong tháng (mặc định 26.0). |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'FINALIZED', 'CLOSED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `note` | `TEXT` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `VARCHAR(120)` | NULL hợp lệ | Khóa ngoại trỏ tới tài khoản người tạo. |
| `finalized_by` | `VARCHAR(120)` | NULL hợp lệ | Người thực hiện chốt kỳ lương. |
| `finalized_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm chốt kỳ lương sang FINALIZED. |
| `closed_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm tất toán 100% sang CLOSED. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_payroll_period_year_month UNIQUE (year, month).

#### Bảng 3.10.35: Cấu trúc bảng `payroll_adjustments`

Lưu các khoản phụ cấp hoặc khấu trừ phát sinh trong kỳ lương.

*Bảng 3.10.35: Cấu trúc bảng `payroll_adjustments`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `employee_id` | `BIGINT` | NOT NULL REFERENCES employees(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới hồ sơ nhân viên trong bảng employees. |
| `payroll_period_id` | `BIGINT` | NOT NULL REFERENCES payroll_periods(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới kỳ tính lương. |
| `adjustment_type` | `VARCHAR(20)` | NOT NULL CHECK (adjustment_type IN ('ALLOWANCE', 'DEDUCTION')) | Loại điều chỉnh (ALLOWANCE cộng, DEDUCTION trừ). |
| `name` | `VARCHAR(150)` | NOT NULL | Tên hiển thị của đối tượng. |
| `amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (amount > 0) | Giá trị tiền tệ của giao dịch hoặc khoản mục. |
| `note` | `TEXT` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `VARCHAR(120)` | NULL hợp lệ | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V17__add_updated_by_to_payroll_adjustments.sql] ALTER: ADD COLUMN IF NOT EXISTS updated_by VARCHAR(120).

#### Bảng 3.10.36: Cấu trúc bảng `payrolls`

Lưu phiếu lương đã chốt snapshot cho từng nhân viên trong kỳ lương.

*Bảng 3.10.36: Cấu trúc bảng `payrolls`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `employee_id` | `BIGINT` | NOT NULL REFERENCES employees(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới hồ sơ nhân viên trong bảng employees. |
| `payroll_period_id` | `BIGINT` | NOT NULL REFERENCES payroll_periods(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới kỳ tính lương. |
| `employee_code_snapshot` | `VARCHAR(30)` | NOT NULL | Ảnh chụp mã nhân viên tại lúc chốt lương. |
| `employee_name_snapshot` | `VARCHAR(120)` | NOT NULL | Ảnh chụp họ tên nhân viên tại lúc chốt lương. |
| `base_salary_snapshot` | `NUMERIC(15, 2)` | NOT NULL CHECK (base_salary_snapshot >= 0) | Ảnh chụp lương cơ bản tại lúc chốt. |
| `standard_workdays_snapshot` | `NUMERIC(5, 2)` | NOT NULL CHECK (standard_workdays_snapshot > 0) | Ảnh chụp công chuẩn tại lúc chốt. |
| `actual_workdays_snapshot` | `NUMERIC(5, 2)` | NOT NULL CHECK (actual_workdays_snapshot >= 0) | Tổng công thực tế quy đổi trong kỳ. |
| `calculated_salary` | `NUMERIC(15, 2)` | NOT NULL CHECK (calculated_salary >= 0) | Tiền lương tính theo tỷ lệ công thực tế/công chuẩn. |
| `total_allowances` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (total_allowances >= 0) | Tổng phụ cấp được cộng. |
| `total_deductions` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (total_deductions >= 0) | Tổng khoản khấu trừ. |
| `net_salary` | `NUMERIC(15, 2)` | NOT NULL CHECK (net_salary >= 0) | Tiền thực lĩnh sau cộng phụ cấp và trừ khấu trừ. |
| `payment_status` | `VARCHAR(20)` | NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PAID')) | Trạng thái thanh toán của chứng từ. |
| `finalized_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm tạo snapshot phiếu lương. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_payroll_employee_period UNIQUE (employee_id, payroll_period_id).

#### Bảng 3.10.37: Cấu trúc bảng `salary_payments`

Lưu chứng từ ghi nhận giải ngân thanh toán phiếu lương.

*Bảng 3.10.37: Cấu trúc bảng `salary_payments`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `payroll_id` | `BIGINT` | NOT NULL UNIQUE REFERENCES payrolls(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới phiếu lương được chi trả. |
| `amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (amount >= 0) | Giá trị tiền tệ của giao dịch hoặc khoản mục. |
| `payment_date` | `DATE` | NOT NULL | Ngày thực hiện thanh toán. |
| `payment_method` | `VARCHAR(30)` | NOT NULL CHECK (payment_method IN ('CASH', 'BANK_TRANSFER')) | Hình thức thanh toán (CASH hoặc BANK_TRANSFER). |
| `note` | `TEXT` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `recorded_by` | `VARCHAR(120)` | NULL hợp lệ | Tài khoản ghi nhận giao dịch chi trả lương. |
| `recorded_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm ghi nhận thanh toán lương. |

#### Bảng 3.10.38: Cấu trúc bảng `payroll_adjustment_audits`

Lưu vết kiểm toán mọi thao tác thêm, sửa, xóa điều chỉnh lương.

*Bảng 3.10.38: Cấu trúc bảng `payroll_adjustment_audits`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `adjustment_id` | `BIGINT` | NOT NULL | Mã bản ghi điều chỉnh phát sinh sự kiện. |
| `employee_id` | `BIGINT` | NOT NULL | Khóa ngoại liên kết tới hồ sơ nhân viên trong bảng employees. |
| `payroll_period_id` | `BIGINT` | NOT NULL | Khóa ngoại liên kết tới kỳ tính lương. |
| `action` | `VARCHAR(30)` | NOT NULL | Hành động đã thực hiện (CREATE, UPDATE, DELETE). |
| `adjustment_type` | `VARCHAR(30)` | NOT NULL | Loại điều chỉnh liên quan. |
| `old_amount` | `NUMERIC(15, 2)` | NULL hợp lệ | Số tiền trước khi thay đổi. |
| `new_amount` | `NUMERIC(15, 2)` | NULL hợp lệ | Số tiền sau khi thay đổi. |
| `old_name` | `VARCHAR(150)` | NULL hợp lệ | Tên khoản mục trước khi thay đổi. |
| `new_name` | `VARCHAR(150)` | NULL hợp lệ | Tên khoản mục sau khi thay đổi. |
| `note` | `VARCHAR(255)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `actor_name` | `VARCHAR(150)` | NULL hợp lệ | Tên quản trị viên thao tác. |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | DEFAULT NOW() | Thời điểm khởi tạo bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V19__widen_adjustment_audit_note.sql] ALTER: ALTER COLUMN note TYPE TEXT; [V19__widen_adjustment_audit_note.sql] ALTER: ADD COLUMN IF NOT EXISTS audit_detail TEXT.

#### Bảng 3.10.39: Cấu trúc bảng `operating_expenses`

Lưu các khoản chi phí vận hành ngoài nguyên liệu và tiền lương.

*Bảng 3.10.39: Cấu trúc bảng `operating_expenses`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `expense_code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã chứng từ chi phí vận hành. |
| `name` | `VARCHAR(200)` | NOT NULL | Tên hiển thị của đối tượng. |
| `category` | `VARCHAR(50)` | NOT NULL CHECK (category IN ('RENT', 'UTILITIES', 'MARKETING', 'CLEANING', 'OTHER')) | Nhóm chi phí (RENT, UTILITIES, MARKETING, CLEANING, OTHER). |
| `amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (amount > 0) | Giá trị tiền tệ của giao dịch hoặc khoản mục. |
| `incurred_date` | `DATE` | NOT NULL | Ngày phát sinh khoản chi phí. |
| `payment_status` | `VARCHAR(20)` | NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PAID')) | Trạng thái thanh toán của chứng từ. |
| `paid_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm thanh toán chi phí vận hành. |
| `note` | `VARCHAR(1000)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.40: Cấu trúc bảng `supplier_payments`

Lưu chứng từ thanh toán công nợ cho phiếu nhập hàng của nhà cung cấp.

*Bảng 3.10.40: Cấu trúc bảng `supplier_payments`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `stock_receipt_id` | `BIGINT` | NOT NULL REFERENCES stock_receipts(id) | Khóa ngoại liên kết tới phiếu nhập kho được chi trả. |
| `supplier_id` | `BIGINT` | NOT NULL REFERENCES suppliers(id) | Khóa ngoại liên kết tới nhà cung cấp trong bảng suppliers. |
| `amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (amount > 0) | Giá trị tiền tệ của giao dịch hoặc khoản mục. |
| `payment_date` | `DATE` | NOT NULL | Ngày thực hiện thanh toán. |
| `payment_method` | `VARCHAR(30)` | NOT NULL DEFAULT 'BANK_TRANSFER' CHECK (payment_method IN ('CASH', 'BANK_TRANSFER')) | Hình thức thanh toán (CASH hoặc BANK_TRANSFER). |
| `note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |

#### Bảng 3.10.41: Cấu trúc bảng `order_cancellation_requests`

Lưu yêu cầu hủy đơn và tiến trình hoàn tiền đối với đơn hàng đã thanh toán.

*Bảng 3.10.41: Cấu trúc bảng `order_cancellation_requests`*

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính tự tăng của yêu cầu hủy đơn. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) ON DELETE CASCADE | Đơn đặt tiệc phát sinh yêu cầu hủy hoặc hoàn tiền. |
| `requested_by` | `BIGINT` | NOT NULL REFERENCES users(id) | Tài khoản gửi yêu cầu. |
| `handled_by` | `BIGINT` | NULL REFERENCES users(id) | Tài khoản quản trị viên duyệt, từ chối hoặc xác nhận hoàn tiền. |
| `source` | `VARCHAR(20)` | NOT NULL DEFAULT 'CUSTOMER' CHECK (source IN ('CUSTOMER', 'ADMIN')) | Nguồn khởi tạo yêu cầu. |
| `status` | `VARCHAR(30)` | NOT NULL DEFAULT 'PENDING_REVIEW' CHECK (status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING', 'REFUNDED', 'REJECTED')) | Trạng thái xét duyệt yêu cầu hủy và tiến độ hoàn tiền. |
| `reason` | `VARCHAR(500)` | NOT NULL CHECK (LENGTH(TRIM) > 0) | Lý do hủy đơn do khách hàng hoặc quản trị viên nhập. |
| `decision_note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú phản hồi khi quản trị viên duyệt hoặc từ chối. |
| `stock_resolution` | `VARCHAR(30)` | NOT NULL DEFAULT 'NONE' CHECK (stock_resolution IN ('NONE', 'RESTOCK_INGREDIENTS', 'ABSORB_COST')) | Phương án xử lý kho: chưa xử lý, hoàn nguyên liệu hoặc giữ chi phí tiêu hao. |
| `refund_amount` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (refund_amount >= 0) | Số tiền hoàn lại cho khách hàng, không vượt tổng tiền đã thu. |
| `refund_method` | `VARCHAR(30)` | NULL CHECK (refund_method IS NULL OR refund_method IN ('BANK_TRANSFER', 'CASH', 'SEPAY_MANUAL')) | Hình thức hoàn tiền thực tế. |
| `refund_request_id` | `VARCHAR(64)` | UNIQUE NULL | Mã định danh yêu cầu hoàn tiền chống gửi trùng. |
| `refund_reference` | `VARCHAR(100)` | NULL hợp lệ | Mã chứng từ hoặc giao dịch ngân hàng xác nhận hoàn tiền. |
| `refund_requested_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm tạo hoặc gửi yêu cầu hoàn tiền. |
| `refunded_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm xác nhận hoàn tất chi hoàn tiền. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi. |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và chỉ mục:* `CREATE UNIQUE INDEX uq_open_cancellation_request_per_order ON order_cancellation_requests (order_id) WHERE status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING')`; `idx_ocr_status_created`; `idx_ocr_refunded_at`.


#### Bảng 3.11: Quy chuẩn mã phản hồi HTTP thống nhất (theo mẫu `Bảng 3.30` tham khảo)

*Đoạn dẫn trước bảng:*
Bộ xử lý ngoại lệ tập trung của máy chủ ánh xạ các lỗi đầu vào, phân quyền và xung đột trạng thái thành mã HTTP thống nhất để giao diện xử lý nhất quán. Bảng 3.11 trình bày các mã phản hồi được sử dụng trong toàn bộ hệ thống API.

*Bảng 3.11: Hệ thống mã phản hồi HTTP trong BanquetHub*

| Mã HTTP | Ý nghĩa | Mô tả |
| :--- | :--- | :--- |
| `200 OK` | Truy vấn, cập nhật hoặc xử lý nghiệp vụ thành công | Lấy danh mục, tính dự toán, hủy đơn hợp lệ, duyệt báo hỏng, đối soát SePay, xuất tệp CSV. |
| `201 Created` | Tạo mới tài nguyên thành công | Đăng ký tài khoản, tạo đơn đặt tiệc mới, gửi yêu cầu hủy đơn, lập phiếu báo hỏng, tạo phiếu nhập kho. |
| `400 Bad Request` | Dữ liệu đầu vào không hợp lệ hoặc vi phạm quy tắc nghiệp vụ | Thiếu tồn khả dụng, đặt dưới 24 giờ, ngoài ca phục vụ, chuyển sai thứ tự trạng thái đơn, sửa kỳ lương đã chốt, báo hỏng thiếu ảnh. |
| `401 Unauthorized` | Thiếu hoặc sai thông tin xác thực | Gọi tuyến yêu cầu đăng nhập khi chưa có JWT, JWT hết hạn hoặc thông báo IPN SePay sai `X-Secret-Key`. |
| `403 Forbidden` | Đã đăng nhập nhưng thiếu vai trò hoặc không phải chủ tài nguyên | Khách hàng gọi tuyến quản trị, nhân viên gọi mục thanh toán, khách xem hoặc gửi hủy cho đơn của người khác. |
| `404 Not Found` | Không tìm thấy bản ghi theo mã định danh | Truy vấn đơn hàng, món ăn, phiếu nhập, yêu cầu hủy hoặc thực đơn cá nhân không tồn tại. |
| `409 Conflict` | Xung đột trạng thái hoặc trùng khóa duy nhất | Gửi trùng `idempotencyKey` nhưng khác nội dung đơn, sai lệch `previewHash` khi chốt lương, hết suất đơn theo ca/ngày hoặc trùng yêu cầu hủy đang mở. |
| `429 Too Many Requests` | Vượt giới hạn tần suất gọi dịch vụ | Gọi gợi ý thực đơn AI vượt hạn mức theo giờ hoặc truy vấn lại cổng SePay chưa đủ khoảng cách 30 giây. |
| `500 Internal Server Error` | Lỗi máy chủ ngoài dự kiến | Lỗi kết nối hạ tầng bất thường; giao diện hiển thị thông báo chung, chi tiết ghi nhận trong nhật ký máy chủ. |

*Nhận xét sau bảng:*
Việc phân tách `400`, `401`, `403`, `409` và `429` giúp giao diện quyết định chính xác hành động tiếp theo: yêu cầu sửa biểu mẫu (`400`), chuyển về trang đăng nhập (`401`), thông báo từ chối quyền (`403`), tải lại dữ liệu mới (`409`) hoặc hẹn thử lại (`429`).

#### Bảng 3.12: Nhóm API và ví dụ đường dẫn theo nghiệp vụ

*Đoạn dẫn trước bảng:*
Quét toàn bộ `40` bộ điều phối (Controller) trong mã nguồn máy chủ xác nhận hệ thống cung cấp `176` đường dẫn riêng biệt với tổng cộng `214` ánh xạ phương thức và đường dẫn dưới tiền tố `/api/v1`. Bảng 3.12 phân nhóm toàn bộ các tuyến API này theo phân hệ nghiệp vụ.

*Bảng 3.12: Nhóm API và ví dụ đường dẫn theo nghiệp vụ (`40` Controller, `214` ánh xạ)*

| Nhóm API nghiệp vụ | Ví dụ đường dẫn dưới `/api/v1` | Phạm vi kiểm soát truy cập |
| :--- | :--- | :--- |
| Xác thực, hồ sơ và người dùng | `/auth/*`, `/users/profile`, `/admin/users/*` | Các tuyến đăng ký, xác thực OTP, đăng nhập, quên mật khẩu mở công khai; quản lý hồ sơ cần JWT; quản trị tài khoản dành cho `ROLE_ADMIN`. |
| Danh mục, thực đơn và thực đơn cá nhân | `/catalog/*`, `/menus/*`, `/admin/catalog/*`, `/admin/menus/*`, `/customer/saved-menus/*` | Khách xem công khai danh mục món và thực đơn mẫu; `ROLE_USER` quản lý thực đơn lưu của riêng mình; `ROLE_ADMIN` biên tập danh mục và công thức. |
| Đặt tiệc, lịch phục vụ và hủy đơn | `/orders/*`, `/orders/preview`, `/orders/booking-settings`, `/orders/{id}/cancellation-requests`, `/admin/orders/*`, `/admin/cancellation-requests/*`, `/admin/booking-settings/*` | Xem trước và kiểm tra lịch trống mở công khai; tạo đơn, hủy và gửi yêu cầu hủy dành cho chủ đơn (`ROLE_USER`); duyệt hủy, hoàn tiền và cấu hình lịch dành cho `ROLE_ADMIN`. |
| Thanh toán, đối soát và thông báo | `/payments/sepay/*`, `/payments/reference/*`, `/admin/payments/*`, `/admin/notifications/*` | IPN xác thực `X-Secret-Key`; tra cứu mã tham chiếu mở cho trang kết quả (kiểm tra chủ đơn nếu đã đăng nhập); đối soát và gửi lại email dành cho `ROLE_ADMIN`. |
| Kho vận, xuất nhiều đợt và báo hỏng | `/admin/inventory/*`, `/admin/stock-receipts/*`, `/admin/suppliers/*`, `/inventory/export-requests/*`, `/employee/inventory/*`, `/uploads/images` | Nhập kho, hủy nhập, kiểm kê và duyệt báo hỏng dành cho `ROLE_ADMIN`; yêu cầu xuất kho, xác nhận nhận hàng và gửi phiếu báo hỏng mở cho `ROLE_EMPLOYEE` và `ROLE_ADMIN`. |
| Nhân sự, tiền lương và chi phí | `/admin/employees/*`, `/admin/attendance/*`, `/admin/payroll-periods/*`, `/admin/payrolls/*`, `/admin/salary-payments`, `/admin/expenses/*`, `/employee/me/*` | Quản trị toàn bộ công lương và chi phí dành cho `ROLE_ADMIN`; nhân viên tự tra cứu hồ sơ, chấm công và phiếu lương gắn tài khoản mình. |
| Báo cáo và Trợ lý AI | `/admin/dashboard/*`, `/admin/reports/*`, `/ai/chat`, `/ai/menu/recommendations` | Bảng điều khiển và 5 nhóm báo cáo kèm xuất CSV dành cho `ROLE_ADMIN`; chatbot mở công khai; gợi ý thực đơn AI có cấu trúc yêu cầu đăng nhập và giới hạn lượt gọi. |

*Nhận xét sau bảng:*
Trong `214` ánh xạ API, có `162` ánh xạ phục vụ khu vực quản trị, nhân viên và xuất kho nội bộ, và `52` ánh xạ phục vụ công khai, xác thực và khách hàng (bao gồm một số đường dẫn tương thích song song như `/orders/my` và `/orders/my-orders`).

#### Bảng 3.13: Đặc tả các điểm cuối giao dịch, hủy đơn, báo hỏng và AI cốt lõi

*Đoạn dẫn trước bảng:*
Để làm rõ điều kiện khóa dữ liệu và quy tắc kiểm tra tại máy chủ đối với các thao tác thay đổi tiền, tồn kho và bảng lương, Bảng 3.13 đặc tả chín điểm cuối giao dịch trọng tâm (bổ sung tuyến hủy đơn hoàn tiền `V26` và duyệt báo hỏng `V27`).

*Bảng 3.13: Đặc tả các điểm cuối giao dịch, hủy đơn, báo hỏng và AI trọng tâm*

| Phương thức | Đường dẫn | Điều kiện truy cập và đầu vào | Xử lý chính tại máy chủ |
| :---: | :--- | :--- | :--- |
| `POST` | `/orders/preview` | Truy cập công khai. Số bàn và mã thực đơn hoặc danh sách món. | Tính dự toán giá bán và tổng nhu cầu nguyên liệu đối chiếu tồn khả dụng; không ghi đơn và không khóa giữ kho. |
| `POST` | `/orders` | Quyền khách hàng. Thông tin tiệc, địa điểm, mã ưu đãi và khóa chống gửi lặp. | Khóa lịch phục vụ và dòng nguyên liệu, kiểm tra chống gửi lặp, sức chứa ngày/ca, giá bán, ưu đãi và tồn khả dụng; ghi đơn kèm phiếu giữ chỗ tạm. |
| `POST` | `/payments/sepay/create` | Chủ đơn hoặc quyền quản trị viên. Mã đơn hàng và địa chỉ quay về. | Tạo mới hoặc dùng lại phiên thanh toán chờ còn hạn và trả biểu mẫu đã ký gửi sang cổng thanh toán. |
| `POST` | `/payments/sepay/ipn` | Khóa xác thực hợp lệ từ cổng thanh toán. Thông tin giao dịch trả về. | Khóa đơn kiểm tra điều kiện và tồn vật lý; trừ tồn, lưu giá vốn tiêu hao, đổi đơn sang Đã thanh toán và xếp hàng email; bỏ qua thông báo lặp. |
| `POST` | `/admin/cancellation-requests/{reqId}/approve` | Quyền quản trị viên. Ghi chú duyệt, phương án xử lý kho, số tiền và thông tin hoàn tiền. | Khóa đồng thời yêu cầu hủy và đơn hàng; hoàn tồn kho nếu chọn nhập trả hoặc giữ nguyên tiêu hao, đổi đơn sang Đã hủy và chuyển trạng thái hoàn tiền. |
| `POST` | `/ai/menu/recommendations` | Quyền khách hàng. Số bàn, ngân sách, khẩu vị và từ khóa dị ứng. | Che thông tin cá nhân, gọi dịch vụ AI trả danh sách món hoặc chuyển bộ phối dự phòng; kiểm tra lại giá bán và tồn khả dụng trước khi trả kết quả. |
| `POST` | `/admin/stock-receipts/{id}/confirm` | Quyền quản trị viên. Phiếu nhập đang ở trạng thái nháp. | Cộng tồn vật lý từng nguyên liệu, tính lại đơn giá bình quân gia quyền di động và ghi sổ biến động kho. |
| `POST` | `/admin/inventory/adjustments/{id}/approve` | Quyền quản trị viên. Phiếu báo hỏng đang ở trạng thái chờ duyệt. | Khóa dòng nguyên liệu kiểm tra không âm tồn khả dụng, trừ tồn vật lý, chốt giá vốn tại thời điểm duyệt và ghi sổ biến động kho. |
| `POST` | `/admin/payroll-periods/{id}/finalize` | Quyền quản trị viên. Mã xác nhận khớp bản xem trước kỳ lương. | Kiểm tra số công và điều chỉnh chưa bị sửa kể từ lúc xem trước, kiểm tra không có thực lĩnh âm rồi chụp cố định từng phiếu lương. |

*Nhận xét sau bảng:*
Tất cả các điểm cuối ghi thay đổi kho hoặc tài chính trong Bảng 3.13 đều thực hiện kiểm tra lại dữ liệu hiện hành dưới giao dịch cơ sở dữ liệu thay vì tin vào giá trị tạm tính do trình duyệt gửi lên.

#### Bảng 3.13B (Bổ sung theo `Bảng 3.28` báo cáo tham khảo): Các bước xử lý yêu cầu đặt tiệc (`POST /api/v1/orders`)

*Đoạn dẫn trước bảng:*
Vì quy trình tiếp nhận đơn tiệc phải kiểm tra đồng thời nhiều ràng buộc từ chống gửi trùng đến khóa giữ nguyên liệu, Bảng 3.13B phân tách chi tiết sáu bước xử lý tuần tự trên máy chủ đối với yêu cầu `POST /api/v1/orders`.

*Bảng 3.13B: Các bước xử lý yêu cầu đặt tiệc trên máy chủ*

| Bước | Nội dung xử lý trên máy chủ |
| :--- | :--- |
| 1. Kiểm tra định danh và chống gửi trùng | Xác định tài khoản khách hàng đang đăng nhập; đối chiếu `idempotencyKey` và mã băm `payloadHash`. Nếu trùng khóa cùng chủ và cùng nội dung thì trả lại đơn đã tạo; nếu khác nội dung hoặc khác tài khoản thì từ chối với mã `409`. |
| 2. Kiểm tra quy mô, lịch và sức chứa | Kiểm tra số bàn (`1` đến `500`), số khách mỗi bàn (`4` đến `15`), thời gian tổ chức cách hiện tại tối thiểu theo cấu hình (mặc định `24` giờ), nằm trong khung giờ phục vụ và khóa kiểm tra giới hạn số đơn nhận theo ngày và theo ca. |
| 3. Xác thực thực đơn và tính tổng tiền | Tải thông tin món đang mở bán kèm công thức nguyên liệu; tính lại đơn giá từng món từ bảng giá hiện hành, đối chiếu với giá dự toán nếu có và kiểm tra điều kiện áp mã ưu đãi (đơn tối thiểu, tổng lượt và lượt mỗi tài khoản). |
| 4. Khóa giữ nguyên liệu đồng thời | Cộng gộp tổng nhu cầu từng nguyên liệu từ định mức khẩu phần; khóa xử lý các dòng nguyên liệu theo thứ tự mã định danh tăng dần để tránh khóa chéo, bảo đảm tồn vật lý trừ phần đang giữ chỗ còn hiệu lực đủ đáp ứng đơn mới. |
| 5. Lưu đơn và giữ chỗ nguyên tử | Lưu đơn ở trạng thái Chờ thanh toán (giữ chỗ tối đa 15 phút), chụp đơn giá từng món, tạo phiếu giữ nguyên liệu, ghi lượt dùng ưu đãi và dòng đầu tiên trong lịch sử trạng thái đơn trong cùng một giao dịch. |
| 6. Phản hồi kết quả | Trả mã `201 Created` kèm mã đơn hàng, tổng thanh toán, chi tiết món ăn, danh sách giữ nguyên liệu và mốc hết hạn thanh toán. |

*Nhận xét sau bảng:*
Thứ tự khóa nhất quán ở Bước 4 và ranh giới giao dịch ở Bước 5 bảo đảm nếu bước kiểm tra nguyên liệu cuối cùng thiếu tồn, toàn bộ đơn hàng và lượt dùng mã ưu đãi đều được hoàn tác sạch sẽ.

#### Bảng 3.13C (Bổ sung theo `Bảng 3.29` báo cáo tham khảo): Dữ liệu vào và kết quả các nhóm API nghiệp vụ

*Đoạn dẫn trước bảng:*
Đối với các nghiệp vụ phụ trợ xoay quanh đơn tiệc, Bảng 3.13C tổng hợp dữ liệu đầu vào chính và kết quả phản hồi của bảy nhóm API nghiệp vụ cốt lõi.

*Bảng 3.13C: Dữ liệu đầu vào và kết quả của các nhóm API nghiệp vụ*

| Nhóm API nghiệp vụ | Dữ liệu đầu vào chính | Xử lý và kết quả trả về |
| :--- | :--- | :--- |
| Gợi ý thực đơn AI (`POST /ai/menu/recommendations`) | Số bàn, số khách, ngân sách tối đa, khẩu vị và danh sách nguyên liệu kiêng/dị ứng. | Lọc món tránh dị ứng (kể cả không dấu), che thông tin cá nhân, gọi Gemini hoặc chuyển bộ phối dự phòng; trả tối đa 3 thực đơn đã kiểm chứng giá và tồn khả dụng. |
| Thanh toán và IPN SePay (`POST /payments/sepay/create`, `/sepay/ipn`) | Mã đơn hàng (khi mở cổng) hoặc thông báo giao dịch kèm `X-Secret-Key` từ SePay. | Trả biểu mẫu ký HMAC-SHA256 sang SePay Sandbox; khi nhận IPN hợp lệ sẽ khóa đơn, trừ tồn vật lý, lưu giá vốn tiêu hao, chuyển Đã thanh toán và hẹn gửi email. |
| Hủy đơn chờ (`POST /orders/{id}/cancel`) | Mã đơn hàng và lý do hủy (tùy chọn). | Kiểm tra quyền chủ đơn hoặc quản trị, truy vấn lại cổng nếu có phiên thanh toán chờ chưa hết hạn; hủy đơn hợp lệ, hoàn giữ kho và lượt ưu đãi. |
| Hủy đơn đã thanh toán và hoàn tiền (`POST /orders/{id}/cancellation-requests`, `/admin/cancellation-requests/{reqId}/approve`) | Lý do hủy (`5`–`500` ký tự), ghi chú duyệt, phương án xử lý kho, số tiền và mã tham chiếu hoàn. | Tạm dừng tiến độ phục vụ khi chờ duyệt; duyệt hủy hoàn tồn hoặc giữ tiêu hao, đổi đơn sang Đã hủy và cập nhật trạng thái hoàn tiền kèm xếp hàng gửi email. |
| Báo hỏng nguyên liệu có ảnh (`POST /employee/inventory/spoilage-reports`, `/admin/inventory/adjustments/{id}/approve`) | Mã nguyên liệu, số lượng hỏng âm, lý do, đường dẫn ảnh minh chứng và ghi chú duyệt/từ chối. | Lưu phiếu chờ duyệt; khi quản trị duyệt sẽ trừ tồn vật lý bảo vệ lượng giữ chỗ, chốt `unit_cost_snapshot` và ghi sổ biến động kho. |
| Xuất kho nhiều đợt (`POST /admin/inventory/export-requests/{id}/batches`) | Mã phiếu xuất, danh sách nguyên liệu theo đợt và người nhận bàn giao. | Kiểm tra tồn vật lý đủ lượng xuất dưới khóa xử lý, trừ tồn kho, ghi sổ xuất kho và cập nhật lũy kế qua từng đợt. |
| Chốt kỳ lương (`POST /admin/payroll-periods/{id}/finalize`) | Mã kỳ lương và mã `previewHash` lấy từ bản xem trước bảng lương. | Đối chiếu số công và điều chỉnh chưa thay đổi từ lúc xem trước, kiểm tra không có thực lĩnh âm, sau đó lưu cố định bản chụp từng phiếu lương. |

*Nhận xét sau bảng:*
Cấu trúc đầu vào và đầu ra trong Bảng 3.13C là căn cứ trực tiếp để xây dựng các ca kiểm thử tích hợp API và kiểm tra dữ liệu không hợp lệ trên từng biểu mẫu.

#### Bảng 3.14: Ma trận phân quyền truy cập theo tác nhân (viết lại thành 6 cột theo mẫu `Bảng 2.3` tham khảo)

*Đoạn dẫn trước bảng:*
Để thể hiện tường minh quyền đọc, ghi hoặc bị chặn của từng vai trò trên mỗi phân hệ thay cho bảng hai cột văn xuôi ở bản thảo cũ, Bảng 3.14 trình bày ma trận phân quyền đầy đủ 6 cột đối chiếu trực tiếp với cấu hình bảo mật hiện hành.

*Bảng 3.14: Ma trận phân quyền theo tác nhân trong BanquetHub*

| Nhóm nghiệp vụ | Khách vãng lai | Khách hàng | Nhân viên | Quản trị viên | Hệ thống ngoài |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Xác thực, OTP và hồ sơ cá nhân | Đăng ký, xác thực OTP, đăng nhập cổng khách, quên và đặt lại mật khẩu. | Xem/sửa họ tên, số điện thoại và đổi mật khẩu tài khoản mình. | Xem/sửa hồ sơ và đổi mật khẩu tài khoản mình. | Quản trị tạo, sửa, khóa/mở khóa và đặt lại mật khẩu tài khoản người dùng. | Gmail/SMTP tiếp nhận và chuyển thư mã OTP. |
| Danh mục món, thực đơn mẫu và dự toán | Xem món đang bán, định mức, thực đơn mẫu, dự toán và tra ưu đãi công khai. | Xem công khai; áp dụng thử mã ưu đãi hợp lệ vào đơn. | Xem công khai; bị chặn chỉnh sửa món, giá bán hoặc thực đơn mẫu. | Tạo, sửa, ẩn/hiện món ăn, định mức nguyên liệu, thực đơn mẫu và mã ưu đãi. | Không truy cập. |
| Gợi ý AI, Chatbot và thực đơn cá nhân | Nhắn tin hỏi tư vấn tại hộp thoại trực tuyến công khai. | Gọi gợi ý thực đơn AI và tạo, sửa, xóa thực đơn lưu riêng của mình. | Có thể gọi gợi ý AI khi đã đăng nhập; không truy cập thực đơn lưu của khách. | Quản trị danh mục món gốc dùng cho AI; không sửa thực đơn cá nhân của khách. | Gemini nhận yêu cầu đã che thông tin cá nhân và trả danh sách gợi ý JSON. |
| Đặt tiệc, lịch phục vụ và theo dõi đơn | Xem khung giờ phục vụ và số suất trống theo ngày/ca. | Đặt đơn, xem đơn của mình, tải PDF và hủy đơn chờ thanh toán đủ điều kiện. | Xem danh sách/chi tiết đơn đã thanh toán để phục vụ; bị chặn tạo hoặc hủy đơn. | Xem mọi đơn, hủy đơn chờ đủ điều kiện và cấu hình giới hạn đặt tiệc ngày/ca. | Không truy cập. |
| Thanh toán trực tuyến và đối soát | Tra cứu kết quả theo mã tham chiếu; bị chặn tạo phiên. | Tạo phiên SePay và xem trạng thái giao dịch thuộc đơn của mình. | Bị chặn toàn bộ nghiệp vụ thanh toán, đối soát và báo cáo tiền. | Xem mọi giao dịch, truy vấn SePay, kích hoạt lại đơn hoặc đóng đối soát thủ công. | SePay gửi thông báo IPN về máy chủ kèm khóa xác thực `X-Secret-Key`. |
| Hủy đơn đã thanh toán và hoàn tiền | Không truy cập. | Gửi yêu cầu hủy cho đơn Đã thanh toán/Đang chuẩn bị của mình và xem tiến độ duyệt. | Không duyệt hủy/hoàn tiền; chỉ nhận thông báo đơn tạm dừng chuyển bước chế biến. | Tạo hủy hộ, duyệt/từ chối yêu cầu hủy, chọn hoàn tồn hay giữ chi phí và xác nhận hoàn tiền. | Không tích hợp API hoàn tự động; đối chiếu qua mã chứng từ hoàn ghi nhận trên hệ thống. |
| Chế biến tiệc, xuất kho và báo hỏng | Không truy cập. | Không truy cập. | Chuyển tiến độ phục vụ tuần tự; lập phiếu yêu cầu xuất kho, xác nhận nhận hàng và gửi phiếu báo hỏng có ảnh. | Cấp phát nhiều đợt xuất kho, chốt đủ/thiếu, từ chối phiếu; duyệt/từ chối phiếu báo hỏng của nhân viên. | Không truy cập. |
| Nhập kho, kiểm kê và nhà cung cấp | Không truy cập. | Không truy cập. | Không truy cập khu vực nhập kho và nhà cung cấp. | Quản lý nhà cung cấp, lập/xác nhận/hủy phiếu nhập có ảnh, trả 100% nhà cung cấp và kiểm kê tồn. | Không truy cập. |
| Nhân sự, chấm công, lương, chi phí và báo cáo | Không truy cập. | Không truy cập. | Chỉ xem hồ sơ, lịch chấm công và phiếu lương đã chốt của tài khoản mình. | Quản trị toàn bộ hồ sơ nhân sự, chấm công, chốt/chi trả lương, chi phí vận hành, báo cáo và xuất CSV. | Không truy cập. |

*Nhận xét sau bảng:*
Phân quyền trong Bảng 3.14 kết hợp hai lớp kiểm soát: lớp vai trò theo đường dẫn/phương thức và lớp kiểm tra quyền sở hữu bản ghi (đơn hàng, thực đơn cá nhân, phiếu lương) tại tầng dịch vụ máy chủ.

#### Bảng 3.15: Tuyến giao diện tiêu biểu theo nhóm người dùng

*Đoạn dẫn trước bảng:*
Cấu trúc định tuyến giao diện trong `AppRouter.tsx` (Hình 3.44) chia ứng dụng thành bốn khu vực sử dụng thành phần bảo vệ tuyến `ProtectedRoute`. Bảng 3.15 liệt kê các tuyến tiêu biểu và cơ chế kiểm soát tương ứng.

*Bảng 3.15: Tuyến giao diện tiêu biểu theo nhóm người dùng*

| Vùng truy cập | Tuyến đường dẫn tiêu biểu trên giao diện | Cách thức kiểm soát truy cập |
| :--- | :--- | :--- |
| Công khai | `/`, `/dishes`, `/dishes/:id`, `/menus`, `/menus/:id`, `/login`, `/register`, `/internal/login`, `/payment/result` | Mở tự do không yêu cầu đăng nhập; một số thao tác chuyển tiếp sang đăng nhập khi cần phiên khách hàng. |
| Khách hàng (`ROLE_USER`) | `/menu-builder`, `/ai-menu`, `/checkout`, `/orders/confirmation/:id`, `/my-orders`, `/my-orders/:id`, `/my-menus`, `/my-vouchers`, `/profile` | Khách truy cập phối thử được trên `/menu-builder` và xem `/ai-menu`, nhưng `/checkout`, `/my-menus`, `/my-vouchers` và `/my-orders` yêu cầu đăng nhập đúng vai trò và kiểm tra chủ đơn ở máy chủ. |
| Nhân viên (`ROLE_EMPLOYEE`, `ROLE_ADMIN`) | `/employee/orders`, `/employee/orders/:id`, `/employee/stock-exports`, `/employee/spoilage-reports`, `/employee/attendance`, `/employee/payrolls` | `ProtectedRoute` chặn khách truy cập và `ROLE_USER`; tra cứu công và phiếu lương cá nhân kiểm tra liên kết hồ sơ nhân viên tại máy chủ. |
| Quản trị (`ROLE_ADMIN`) | `/admin`, `/admin/catalog`, `/admin/menus`, `/admin/orders`, `/admin/booking-settings`, `/admin/payments`, `/admin/inventory/*`, `/admin/employees`, `/admin/attendance`, `/admin/payroll-periods`, `/admin/expenses`, `/admin/dashboard`, `/admin/reports/*`, `/admin/users` | Chặn hoàn toàn ngoài `ROLE_ADMIN` ở cả lớp `AdminLayout` lẫn các API `/api/v1/admin/*`. |

*Nhận xét sau bảng:*
Việc tách cổng đăng nhập nội bộ (`/internal/login`) và danh sách tuyến riêng cho từng vai trò giúp ngăn khách hàng điều hướng vào màn hình vận hành, đồng thời tạo ranh giới kiểm tra cho các ca bảo mật `SEC-01` và `SEC-02`.

#### Bảng 3.16: Thiết kế tương tác và xử lý trạng thái tại các màn hình cốt lõi

*Đoạn dẫn trước bảng:*
Để đồng bộ hành vi giao diện với mã nguồn hiện hành (đã khắc phục cảnh báo món ẩn ở trang tự phối, lỗi chú giải biểu đồ chi phí và khóa xuất CSV dòng tiền), Bảng 3.16 cập nhật quy tắc tương tác tại chín màn hình cốt lõi.

*Bảng 3.16: Thiết kế tương tác và xử lý trạng thái tại chín màn hình cốt lõi*

| Màn hình nghiệp vụ | Tương tác người dùng và phản hồi từ máy chủ |
| :--- | :--- |
| Tự phối thực đơn (`/menu-builder`) | Tự động cập nhật dự toán khi đổi món hoặc số bàn qua API xem trước; lưu nháp vào `sessionStorage` (hiển thị cảnh báo khi món trong nháp vừa bị tạm ẩn và tự khôi phục an toàn nếu dữ liệu nháp lỗi JSON); lưu thực đơn cá nhân riêng theo tài khoản. |
| Gợi ý thực đơn AI (`/ai-menu`) | Nhập số bàn, ngân sách và nguyên liệu dị ứng, hiển thị tối đa 3 phương án kèm trạng thái đáp ứng kho và giá bán để nạp trực tiếp vào bộ phối thực đơn. |
| Xác nhận đặt tiệc (`/checkout`) | Chọn ngày/ca phục vụ theo cấu hình sức chứa, tìm địa chỉ hoặc chọn điểm trên bản đồ, áp mã ưu đãi và gửi đơn kèm `idempotencyKey` để chống tạo trùng khi bấm lặp. |
| Chờ thanh toán, kết quả và hủy đơn (`/my-orders/:id`, `/payment/result`) | Đếm ngược thời hạn giữ kho 15 phút; đọc kết quả thanh toán theo mã tham chiếu; hỗ trợ hủy đơn chờ đủ điều kiện hoặc gửi yêu cầu hủy đơn đã thanh toán kèm lý do và theo dõi trạng thái duyệt hoàn tiền. |
| Báo hỏng nguyên liệu phía nhân viên (`/employee/spoilage-reports`) | Chọn nguyên liệu đang hoạt động, nhập số lượng hỏng, lý do, tải ảnh minh chứng bắt buộc và theo dõi trạng thái Chờ duyệt, Đã duyệt hoặc Bị từ chối. |
| Phiếu nhập và duyệt báo hỏng phía quản trị (`/admin/inventory/receipts`, `/admin/inventory/ingredients`) | Lưu nháp hoặc xác nhận nhập cộng tồn bình quân, hủy phiếu nhập có ảnh minh chứng, xuất PDF phiếu nhập; xem và duyệt hoặc từ chối phiếu báo hỏng kèm lý do. |
| Duyệt yêu cầu hủy và hoàn tiền (`/admin/orders`) | Lọc danh sách yêu cầu hủy, xem cảnh báo phiếu xuất kho liên quan, chọn hoàn tồn hay giữ tiêu hao khi duyệt và xác nhận hoàn tiền kèm mã chứng từ. |
| Chấm công và kỳ lương (`/admin/attendance`, `/admin/payroll-periods`) | Chấm công theo ma trận ngày trong tháng; khóa sửa công và phụ cấp sau khi kỳ lương đã chuyển trạng thái chốt. |
| Bảng điều khiển, Lợi nhuận và Dòng tiền (`/admin/dashboard`, `/admin/reports/profit`, `/admin/reports/cashflow`) | Lọc theo khoảng ngày, hiển thị thẻ tổng hợp và biểu đồ doanh thu, cơ cấu chi phí (hiển thị đúng nhãn từng nhóm chi phí); xuất tệp CSV lợi nhuận và dòng tiền qua tham số `'cash-flow'` thống nhất. |

*Nhận xét sau bảng:*
So với bản thảo cũ, Bảng 3.16 đã cập nhật đúng trạng thái khắc phục của màn hình tự phối thực đơn, trang tổng quan quản trị và nút xuất CSV dòng tiền, đồng thời bổ sung tương tác cho hai luồng mới ở `V26` và `V27`.

---

### 2.4. Các bảng Chương 4

#### Bảng 4.1: Cấu hình môi trường phát triển cục bộ và triển khai Vercel – Railway

Các ca kiểm thử tự động và ảnh đối chiếu số liệu ở Chương 4 được ghi nhận trên môi trường cục bộ, đồng thời mã nguồn được cấu hình sẵn để triển khai tách giao diện trên **Vercel** và máy chủ ứng dụng cùng cơ sở dữ liệu trên **Railway**.

*Bảng 4.1: Cấu hình môi trường triển khai*

| Thành phần | Cấu hình | Triển khai thực tế |
| :--- | :--- | :--- |
| Giao diện | React 19.1.0, TypeScript 5.8.3, Vite 6.3.5, React Router 7.6.0, Axios 1.8.4, Tailwind CSS 4.1.7. | Cục bộ chạy Vite cổng 5173 chuyển tiếp `/api` và `/uploads`; khi triển khai trên Vercel, đóng gói tĩnh thư mục `dist`, cấu hình rewrite SPA về `index.html` và trỏ `VITE_API_BASE_URL` sang tên miền HTTPS của Railway. |
| Máy chủ ứng dụng | Java 21, Spring Boot 3.5.16, Spring Security, REST `/api/v1`, `backend/Dockerfile` đa giai đoạn. | Cục bộ chạy cổng `8080`; trên Railway, dựng container từ `backend/Dockerfile`, nhận cổng động `$PORT`, kiểm tra sức khỏe qua `/actuator/health`, mở CORS cho miền Vercel qua `APP_CORS_ALLOWED_ORIGINS` và gắn Volume cho `/uploads`. |
| Cơ sở dữ liệu | PostgreSQL 17.10, Spring Data JPA, `JdbcTemplate`, Flyway, 41 bảng ứng dụng. | Cục bộ chạy qua Docker cổng 5433; trên Railway PostgreSQL, kết nối qua biến `SPRING_DATASOURCE_URL` nội bộ và tự động chạy Flyway `V1`–`V27` kèm `ddl-auto: validate` khi khởi động. |
| Dịch vụ tích hợp ngoài | Google Gemini API, SePay Sandbox, SMTP, OpenLayers, Mapbox, Photon, OpenFreeMap. | Tên miền HTTPS công khai của Railway tiếp nhận trực tiếp webhook IPN từ SePay Sandbox [5] kèm khóa `X-Secret-Key`; Gemini, SMTP và Mapbox cấu hình qua biến môi trường trên Railway/Vercel. |

#### Bảng 4.2: Môi trường và công cụ kiểm thử

*Đoạn dẫn trước bảng:*
Để phân tách phần kiểm thử tự động phía máy chủ, phía giao diện và phần kiểm tra đóng gói bản dựng, Bảng 4.2 liệt kê công cụ và dữ liệu nền sử dụng cho từng nhóm kiểm thử.

*Bảng 4.2: Môi trường và công cụ kiểm thử*

| Hạng mục | Công cụ và cấu hình kiểm thử | Phạm vi áp dụng |
| :--- | :--- | :--- |
| Kiểm thử Backend | Java 21, Maven `3.9.16`, JUnit 5, Spring Boot Test, MockMvc. | `17` tệp kiểm thử, 207 ca chạy trên PostgreSQL cục bộ dựng mới qua `V1`–`V27`; các phản hồi Gemini và IPN SePay dùng dữ liệu giả lập có kiểm soát. |
| Kiểm thử Frontend | Node.js, Vitest `5.1.2`, React Testing Library `16.3.3`, jsdom `29.1.1`. | `6` tệp kiểm thử, 36 ca kiểm tra định tuyến phân quyền, xử lý lỗi dữ liệu đầu vào, giỏ tự phối, đặt tiệc, hủy đơn và báo hỏng. |
| Kiểm tra biên dịch và đóng gói | `tsc -b` và `vite build`. | Kiểm tra tĩnh kiểu TypeScript toàn dự án và đóng gói tài nguyên giao diện, 2.960 mô-đun. |
| Đối chiếu API cục bộ | Yêu cầu HTTP trực tiếp tới cổng `8080` trên dữ liệu mẫu kỳ `01/01–03/12/2026`. | Đối chiếu phản hồi JSON từ máy chủ với số liệu hiển thị trên màn hình báo cáo Lợi nhuận (`Hình 4.27`) và Dòng tiền (`Hình 4.28`). |

*Nhận xét sau bảng:*
Sử dụng PostgreSQL qua toàn bộ chuỗi cập nhật `V1`–`V27` khi chạy kiểm thử Backend giúp kiểm chứng trực tiếp khóa cấp dòng, chỉ mục duy nhất có điều kiện và các ràng buộc kiểm tra ở tầng cơ sở dữ liệu.

*Bảng 4.2B: Tiêu chí đánh giá đạt và không đạt của 12 ca kiểm thử trọng tâm*

| Mã ca | Nội dung kiểm thử | Đạt | Không đạt |
| :---: | :--- | :--- | :--- |
| `TC01` | Đăng ký và kích hoạt OTP | Tạo tài khoản `ROLE_USER`, lưu mật khẩu băm BCrypt và kích hoạt thành công khi nhập đúng mã OTP còn hạn. | Dữ liệu hợp lệ bị từ chối, lưu mật khẩu thuần hoặc kích hoạt được bằng mã OTP hết hạn. |
| `TC02` | Đăng nhập sai mật khẩu và khóa tài khoản | Báo lỗi `401` khi sai mật khẩu; khi quản trị khóa tài khoản thì mã JWT cũ lập tức bị chặn ở yêu cầu kế tiếp. | Sai mật khẩu vẫn cấp mã phiên hoặc tài khoản đã khóa vẫn gọi được API đặt tiệc. |
| `TC03` | Phân quyền và chống truy cập chéo | Tài khoản khách truy cập nhánh `/api/v1/admin/*` hoặc xem/hủy đơn của tài khoản khác bị chặn mã `403`. | Trả về dữ liệu của tài khoản khác hoặc cho phép đổi trạng thái không đúng vai trò. |
| `TC04` | Tự phối thực đơn và cảnh báo món ẩn | Đổi số bàn tính đúng tổng tạm tính, báo thiếu nguyên liệu không khóa kho; cảnh báo khi món trong nháp bị ẩn. | Sai tổng tiền tạm tính, tự ý khóa giữ kho ở bước xem trước hoặc không cảnh báo món đã ẩn. |
| `TC05` | Gợi ý thực đơn AI và dự phòng quy tắc | Lọc đúng món chứa nguyên liệu dị ứng, hậu kiểm giá và tồn kho; tự chuyển bộ phối quy tắc khi Gemini lỗi. | Gợi ý món có chất dị ứng, vượt ngân sách hoặc lỗi mạng làm sập tính năng gợi ý. |
| `TC06` | Đặt tiệc, áp mã trần và giữ kho 15 phút | Tạo đơn mã `201`, cắt chiết khấu đúng mức trần, chụp đơn giá vào `order_items` và tạo phiếu giữ chỗ 15 phút. | Tính sai mức giảm trần, không tạo phiếu giữ chỗ hoặc không kiểm tra hạn đặt trước 24 giờ. |
| `TC07` | Chống gửi lặp theo `idempotencyKey` | Gửi lặp cùng khóa và cùng nội dung trả lại đúng đơn cũ; cùng khóa nhưng sửa số bàn bị từ chối mã `409`. | Tạo ra hai đơn tiệc trùng nhau hoặc ghi đè đơn cũ khi nội dung thay đổi. |
| `TC08` | Tranh chấp tồn kho đồng thời | Hai luồng đặt cùng nguyên liệu sát ngưỡng tồn chỉ một đơn giữ kho thành công; đơn sau nhận lỗi `409`, tồn không âm. | Cả hai đơn cùng giữ kho vượt tồn vật lý hoặc xảy ra deadlock làm treo giao dịch. |
| `TC09` | Thanh toán SePay IPN đúng hạn và trễ | IPN đúng `X-Secret-Key` chuyển đơn sang `PAID`, trừ tồn vật lý một lần; IPN trễ thiếu tồn chuyển `PAYMENT_REVIEW`. | Sai khóa vẫn cập nhật `PAID`, IPN gửi lặp trừ tồn hai lần hoặc IPN trễ làm âm tồn kho. |
| `TC10` | Hủy đơn đã thanh toán và hoàn kho | Gửi yêu cầu hủy khóa nút chuyển bước bếp; duyệt `RESTOCK_INGREDIENTS` hoàn kho đúng một lần theo `unit_cost_snapshot`. | Bếp vẫn chuyển hoàn thành khi đang chờ duyệt hủy, hoàn kho lặp hai lần hoặc sai giá vốn bình quân. |
| `TC11` | Nhập kho bình quân và báo hỏng | Xác nhận phiếu nhập tính đúng `avg_unit_cost`; báo hỏng thiếu ảnh bị chặn `400`, duyệt báo hỏng không phạm lượng giữ chỗ. | Sửa được phiếu nhập đã xác nhận, duyệt báo hỏng không có ảnh hoặc tồn vật lý thấp hơn lượng giữ chỗ. |
| `TC12` | Chốt kỳ lương và đối chiếu báo cáo | Chốt lương sai `previewHash` bị chặn `409`; JSON API Lợi nhuận và Dòng tiền khớp từng đồng với màn hình quản trị. | Cho phép chốt khi bảng công vừa bị sửa hoặc số liệu giao diện lệch với phản hồi JSON API. |

*Bảng 4.3BVQ: Thao tác và kết quả của 12 ca kiểm thử trọng tâm*

| Mã ca | Nội dung kiểm thử | Dữ liệu và thao tác | Kết quả thực tế | Đánh giá |
| :---: | :--- | :--- | :--- | :---: |
| `TC01` | Đăng ký và OTP | 1. Gửi đăng ký tài khoản khách mới hợp lệ. 2. Đọc mã OTP 6 số từ hàng đợi và gọi xác thực. 3. Thử xác thực lại bằng mã OTP đã hết hạn. | Tạo tài khoản `ROLE_USER`, băm BCrypt, kích hoạt thành công với OTP hợp lệ và từ chối OTP hết hạn (`400`). | Đạt |
| `TC02` | Đăng nhập sai và khóa tài khoản | 1. Gửi đăng nhập sai mật khẩu cho tài khoản `TC01`. 2. Đăng nhập đúng lấy JWT. 3. Quản trị khóa tài khoản rồi gọi lại API bằng JWT cũ. | Đăng nhập sai trả `401`. Sau khi tài khoản bị khóa, mọi yêu cầu mang JWT cũ đều bị chặn ngay. | Đạt |
| `TC03` | Phân quyền và quyền chủ đơn | 1. Dùng JWT `ROLE_USER` gọi `GET /api/v1/admin/orders`. 2. Dùng JWT khách A gọi xem và hủy mã đơn thuộc khách B. | Cả hai yêu cầu đều bị từ chối với mã `403 Forbidden`, không trả về dữ liệu đơn hàng của tài khoản khác. | Đạt |
| `TC04` | Tự phối thực đơn và món ẩn | 1. Chọn món trên `MenuBuilderPage` với 12 bàn, xem tổng tạm tính. 2. Ẩn một món đang có trong nháp `sessionStorage` rồi tải lại trang. | Tổng tạm tính và cảnh báo tồn khả dụng hiển thị đúng không tạo giữ chỗ; sau khi sửa lỗi, màn hình hiện đúng cảnh báo món vừa bị ẩn. | Đạt |
| `TC05` | Gợi ý AI và dự phòng | 1. Gọi gợi ý thực đơn với từ khóa dị ứng `"hai san"` và ngân sách giới hạn. 2. Giả lập Gemini API lỗi mạng hoặc trả JSON vượt ngân sách. | Loại bỏ toàn bộ món chứa tôm/mực, che số điện thoại trong ghi chú và tự chuyển sang bộ phối quy tắc trả về phương án đủ tồn kho. | Đạt |
| `TC06` | Đặt tiệc và giữ kho 15 phút | 1. Đặt 10 bàn tạm tính 24.500.000 đ kèm mã giảm 10% trần 1.500.000 đ, ngày đãi cách 48 giờ. 2. Kiểm tra `orders`, `order_items`, `stock_reservations`. | Chốt `total_amount = 23.000.000` đ, lưu nguyên giá món vào `order_items`, tạo phiếu giữ chỗ 15 phút và giảm đúng tồn khả dụng. | Đạt |
| `TC07` | Chống gửi lặp `idempotencyKey` | 1. Gửi lại đúng yêu cầu của `TC06` kèm cùng `idempotencyKey`. 2. Gửi tiếp cùng khóa nhưng đổi số bàn từ 10 sang 12. | Lần gửi trùng nội dung trả về đúng mã đơn cũ không tạo bản ghi mới; lần sửa số bàn bị chặn với mã `409 Conflict`. | Đạt |
| `TC08` | Tranh chấp tồn kho đồng thời | 1. Chuẩn bị nguyên liệu đủ cho đúng 1 đơn 12 bàn 7,2 kg thịt gà. 2. Chạy song song 2 luồng đặt cùng lúc trên PostgreSQL 17. | Khóa dòng `FOR UPDATE` sắp theo ID tăng dần cho 1 đơn thành công và từ chối đơn sau với mã `409`; tồn khả dụng về 0, không âm và không deadlock. | Đạt |
| `TC09` | Thanh toán SePay IPN | 1. Gửi IPN hợp lệ kèm `X-Secret-Key` cho đơn 12 bàn, rồi gửi lặp lại đúng bản tin IPN đó. 2. Gửi IPN trễ sau khi giữ chỗ hết hạn và kho không đủ. | IPN hợp lệ chuyển đơn sang `PAID`, trừ 7,2 kg gà một lần ở giá `70.000` đ/kg; IPN trùng bị bỏ qua; IPN trễ thiếu tồn chuyển đơn sang `PAYMENT_REVIEW`. | Đạt |
| `TC10` | Hủy đơn đã trả tiền | 1. Khách gửi yêu cầu hủy đơn `PAID`, nhân viên thử chuyển sang `PREPARING`. 2. Quản trị duyệt hủy chọn `RESTOCK_INGREDIENTS` rồi xác nhận hoàn tiền. | Bước chuyển trạng thái bếp bị chặn khi chờ duyệt hủy; duyệt hoàn kho cộng lại đúng 7,2 kg theo `unit_cost_snapshot = 70.000` đ/kg và đánh dấu `restocked = TRUE`. | Đạt |
| `TC11` | Nhập kho và báo hỏng | 1. Xác nhận phiếu nhập 10 kg gà giá 80.000 đ/kg khi đang tồn 10 kg giá 60.000 đ/kg. 2. Gửi phiếu báo hỏng thiếu ảnh, rồi gửi đủ ảnh vượt phần tồn chưa giữ. | Sau xác nhận, tồn tăng 20 kg và `avg_unit_cost = 70.000` đ/kg; phiếu thiếu ảnh bị chặn `400`, phiếu vượt phần chưa giữ bị từ chối khi duyệt. | Đạt |
| `TC12` | Chốt lương và đối chiếu API | 1. Sửa bảng công sau khi mở xem trước lương rồi bấm chốt bằng `previewHash` cũ. 2. Gửi 10 yêu cầu HTTP đối chiếu JSON Lợi nhuận và Dòng tiền. | Bấm chốt bằng mã cũ bị chặn `409`; JSON API trả đúng `-29.816.578` đ Lợi nhuận và `2.135.384` đ Dòng tiền, khớp từng đồng với màn hình quản trị. | Đạt |

*Bảng 4.4SUM: Tổng hợp kết quả các nhóm kiểm thử đã thực thi*

| Nhóm kiểm thử | Tổng số ca | Đạt | Không đạt |
| :--- | :---: | :---: | :---: |
| Kiểm thử tích hợp máy chủ JUnit và PostgreSQL | 207 | 207 | 0 |
| Kiểm thử thành phần giao diện Vitest và React Testing Library | 36 | 36 | 0 |
| Đối chiếu trực tiếp API báo cáo tài chính | 10 | 10 | 0 |
| Kiểm tra biên dịch tĩnh và đóng gói `tsc -b` và `vite build` | 1 | 1 | 0 |
| Tổng cộng | 254 | 254 | 0 |

#### Bảng 4.3: Thiết kế kịch bản kiểm thử thủ công chức năng

*Đoạn dẫn trước bảng:*
Cùng với các ca kiểm thử tự động, đề tài xây dựng 11 kịch bản kiểm thử thủ công cho các luồng nghiệp vụ đầu cuối từ danh mục món, đặt tiệc, thanh toán đến hủy đơn hoàn tiền và báo hỏng có ảnh minh chứng. Bảng 4.3 ghi mã ca, ngữ cảnh đầu vào và kết quả mong đợi cho từng kịch bản.

*Bảng 4.3: Thiết kế kịch bản kiểm thử thủ công chức năng (`CHƯA KIỂM CHỨNG` qua biên bản chạy tay)*

| Mã ca | Nghiệp vụ và mã đối chiếu | Kịch bản đầu vào chính | Kết quả mong đợi |
| :--- | :--- | :--- | :--- |
| `TC-F01` | Danh mục và định mức món (`UC-16`, `FR-05`, `FR-18`) | Truy vấn nhóm món, món `ACTIVE`, cập nhật `recipe_items` cho một món và thử lưu món chưa có công thức. | Trả đúng giá bán và định lượng theo bàn; món chưa có công thức hoặc định lượng không dương bị từ chối lưu. |
| `TC-F02` | Nhập kho, giá vốn bình quân và hủy nhập (`UC-17`, `FR-21`, `FR-31`) | Tạo phiếu nháp, xác nhận nhập kho, trả đủ 100% nhà cung cấp; thử hủy phiếu đã xác nhận kèm ảnh minh chứng và lý do. | Cộng tồn đúng lượng nhập, cập nhật `avg_unit_cost` theo công thức bình quân, chặn sửa phiếu đã xác nhận; hủy phiếu hợp lệ trừ lại tồn. |
| `TC-F03` | Dự toán, bản đồ, ưu đãi và đặt tiệc (`UC-04`, `UC-06`–`08`, `FR-09`–`11`) | Gọi xem trước theo số bàn, chọn điểm trên bản đồ, nhập mã giảm giá có mức giảm trần và gửi đơn kèm `idempotencyKey`. | Tính đúng chiết khấu giới hạn trần, lưu tọa độ hợp lệ, khóa giữ kho 15 phút và không tạo trùng đơn khi gửi lại cùng khóa. |
| `TC-F04` | Tranh chấp tồn kho đồng thời (`UC-08`, `NFR-02`) | Hai phiên đặt cùng lúc một nguyên liệu sát ngưỡng tồn khả dụng. | Chỉ một đơn giữ kho thành công; đơn đến sau bị từ chối kèm thông báo rõ nguyên liệu thiếu, tồn khả dụng không âm. |
| `TC-F05` | Thanh toán IPN SePay và tiêu hao (`UC-09`, `FR-12`) | Gửi thông báo IPN SePay hợp lệ kèm tiêu đề `X-Secret-Key`. | Trừ tồn vật lý, ghi sổ biến động kho, lưu `unit_cost_snapshot` vào tiêu hao và chuyển giữ kho sang đã dùng. |
| `TC-F06` | Hết hạn giữ chỗ và IPN đến trễ (`UC-10`, `UC-20`, `FR-13`, `FR-23`) | Đơn chờ thanh toán quá 15 phút được tác vụ định kỳ quét hoặc nhận IPN muộn khi tồn kho không còn đủ. | Đơn quá hạn chuyển Quá hạn, trả giữ kho và hoàn lượt ưu đãi; IPN thiếu tồn chuyển sang Cần đối soát. |
| `TC-F07` | Gợi ý thực đơn AI và dự phòng (`UC-05`, `FR-07`) | Gửi yêu cầu gợi ý có từ khóa dị ứng (không dấu) và mô phỏng lỗi dịch vụ Gemini. | Loại bỏ món chứa thành phần dị ứng; khi dịch vụ AI lỗi, máy chủ trả phương án phối dự phòng khớp ngân sách và tồn khả dụng. |
| `TC-F08` | Chấm công, chốt và chi trả lương (`UC-21`, `FR-25`, `FR-26`) | Chấm công ngày, thêm phụ cấp, xem trước, gửi `previewHash` để chốt kỳ lương và ghi chi trả. | Tính đúng lương theo tỷ lệ ngày công chuẩn, chặn chốt nếu dữ liệu đổi sau xem trước, khóa sửa công sau chốt và ghi nhật ký thay đổi. |
| `TC-F09` | Báo cáo Lợi nhuận và Dòng tiền (`UC-22`, `FR-28`) | Đối chiếu doanh thu, giá vốn tiêu hao, hao hụt báo hỏng, lương chốt, chi phí vận hành và thực chi nhà cung cấp. | Lợi nhuận không cộng trùng tồn nhập kho chưa tiêu hao; Dòng tiền chỉ tính thực thu và thực chi kể cả khoản hoàn tiền. |
| `TC-F10` | Hủy đơn đã thanh toán và hoàn tiền (`UC-23`, `FR-32`, `V26`) | Khách gửi yêu cầu hủy đơn Đã thanh toán; nhân viên thử chuyển sang Đang chuẩn bị; quản trị duyệt hoàn tồn hoặc giữ chi phí và xác nhận hoàn tiền. | Tiến độ bếp bị chặn khi có yêu cầu hủy chờ duyệt; duyệt hủy cập nhật hoàn tồn đúng một lần và ghi nhận chi hoàn tiền trên Dòng tiền. |
| `TC-F11` | Báo hỏng nguyên liệu có ảnh minh chứng (`UC-24`, `FR-33`, `V27`) | Nhân viên gửi phiếu báo hỏng kèm ảnh minh chứng; quản trị viên xem xét duyệt phiếu hoặc từ chối không nhập lý do. | Từ chối thiếu lý do bị chặn; duyệt phiếu trừ đúng tồn vật lý, giữ vết `unit_cost_snapshot` tại thời điểm duyệt và hạch toán vào Lợi nhuận. |

*Nhận xét sau bảng:*
Các hành vi nghiệp vụ cốt lõi của `TC-F01` đến `TC-F11` đã có kiểm thử tự động tương ứng ở máy chủ (`Bảng 4.6`), riêng việc thực thi thủ công toàn trình trên trình duyệt theo đúng 11 mã kịch bản trong Bảng 4.3 hiện chưa có biên bản riêng (`CHƯA KIỂM CHỨNG`).

#### Bảng 4.3B (Bổ sung theo `Bảng 3.32` báo cáo tham khảo): Tiêu chí đánh giá Đạt và Không đạt

*Đoạn dẫn trước bảng:*
Để việc nghiệm thu thủ công sau này có căn cứ phân định rõ ràng giống mẫu `Bảng 3.32` của báo cáo tham khảo, Bảng 4.3B quy định tiêu chí Đạt và Không đạt cho 11 ca chức năng và 5 ca bảo mật.

*Bảng 4.3B: Tiêu chí đánh giá Đạt và Không đạt cho 16 kịch bản thủ công*

| Mã ca và nội dung | Tiêu chí Đạt | Tiêu chí Không đạt |
| :--- | :--- | :--- |
| `TC-F01` Danh mục và định mức món | Trả đúng nhóm món, giá bán món đang phục vụ và bảng định lượng; từ chối món chưa có công thức. | Món thiếu định lượng vẫn lưu được vào danh mục đặt hoặc tính sai nhu cầu nguyên liệu. |
| `TC-F02` Nhập kho, giá vốn và hủy nhập | Phiếu nháp sửa được; xác nhận nhập cộng đúng tồn và cập nhật `avg_unit_cost`; hủy phiếu đã xác nhận trừ đúng lượng nhập khi có ảnh. | Cộng sai tồn, tính sai giá vốn bình quân hoặc vẫn sửa được phiếu đã xác nhận theo luồng nháp. |
| `TC-F03` Dự toán, bản đồ và đặt tiệc | Dự toán tính đúng mức giảm trần ưu đãi, lưu tọa độ bản đồ hợp lệ, giữ kho 15 phút và trả lại đơn cũ nếu trùng `idempotencyKey`. | Số tiền dự toán lệch với đơn tạo thành công hoặc thao tác xem trước tự khóa giữ kho. |
| `TC-F04` Tranh chấp tồn kho đồng thời | Hai yêu cầu đặt cùng lúc sát ngưỡng tồn chỉ có một đơn giữ kho thành công; đơn còn lại nhận thông báo nguyên liệu thiếu. | Cả hai đơn cùng tạo thành công gây âm lượng tồn khả dụng. |
| `TC-F05` Thanh toán IPN và tiêu hao | Thông báo IPN hợp lệ trừ đúng tồn vật lý, ghi sổ xuất kho, lưu giá vốn tiêu hao và chuyển giữ chỗ sang đã dùng. | Trừ tồn kho hai lần khi nhận lặp IPN hoặc không lưu giá vốn tại thời điểm thanh toán. |
| `TC-F06` Hết hạn giữ chỗ và IPN trễ | Đơn quá 15 phút chuyển Quá hạn, trả giữ kho và hoàn lượt ưu đãi; IPN muộn khi thiếu tồn chuyển Cần đối soát. | Đơn quá hạn vẫn giữ nguyên liệu hoặc IPN thiếu hàng vẫn ép trừ âm tồn vật lý. |
| `TC-F07` Gợi ý thực đơn AI | Lọc đúng món tránh dị ứng (kể cả không dấu); khi Gemini lỗi trả phương án dự phòng phù hợp ngân sách và tồn kho. | Đề xuất món chứa thành phần dị ứng hoặc API trả lỗi hệ thống `500` khi mô hình ngoài gián đoạn. |
| `TC-F08` Chấm công và chốt kỳ lương | Tính đúng lương theo công thực tế/công chuẩn cộng phụ cấp trừ khấu trừ; chặn chốt nếu đổi dữ liệu sau xem trước và khóa sửa công sau chốt. | Tính sai tiền thực lĩnh hoặc vẫn sửa được công và phụ cấp sau khi kỳ lương đã chốt. |
| `TC-F09` Báo cáo Lợi nhuận và Dòng tiền | Lợi nhuận tính đúng doanh thu trừ giá vốn tiêu hao, hao hụt báo hỏng, lương chốt và chi phí phát sinh; Dòng tiền chỉ tính thực thu và thực chi. | Cộng cả tồn kho chưa xuất vào chi phí Lợi nhuận hoặc số tổng kỳ lệch với tổng các tháng. |
| `TC-F10` Hủy đơn đã thanh toán | Khách gửi được yêu cầu hủy; tiến độ bếp bị tạm dừng; quản trị duyệt hoàn tồn đúng một lần và ghi nhận chi hoàn tiền vào Dòng tiền. | Nhân viên vẫn chuyển bước chế biến khi đơn đang chờ duyệt hủy hoặc hoàn tồn kho lặp lại hai lần. |
| `TC-F11` Báo hỏng có ảnh | Nhân viên gửi phiếu báo hỏng có ảnh ở trạng thái Chờ duyệt; quản trị duyệt trừ đúng tồn và neo `unit_cost_snapshot`; từ chối thiếu lý do bị chặn. | Vẫn lưu được phiếu báo hỏng thiếu ảnh hoặc thay đổi giá vốn hao hụt kỳ cũ khi nhập lô mới. |
| `SEC-01` Chặn truy cập ẩn danh | Tuyến cần đăng nhập từ chối truy cập khi thiếu JWT và trả phản hồi chuẩn `401` hoặc chuyển hướng về trang đăng nhập. | Trả về dữ liệu nghiệp vụ khi chưa đăng nhập hoặc phát sinh lỗi `500`. |
| `SEC-02` Cô lập quyền theo vai trò | Khách bị chặn vào `/admin/*` và `/employee/*`; nhân viên bị chặn vào thanh toán và nhập kho; tài khoản khóa không đăng nhập được. | Tài khoản thao tác được chức năng ngoài vai trò hoặc tài khoản bị khóa vẫn dùng được phiên cũ. |
| `SEC-03` Chặn sửa chứng từ chốt | Từ chối sửa phiếu nhập đã xác nhận, từ chối kiểm kê giảm tồn thấp hơn lượng đang giữ và chặn chuyển tiến độ tiệc nhảy bước hoặc đi lùi. | Vẫn ghi đè được chứng từ đã chốt hoặc phá vỡ trình tự trạng thái đơn tiệc. |
| `SEC-04` An toàn tích hợp AI và IPN | IPN sai khóa bảo mật trả `401`; email và số điện thoại được che trước khi gửi Gemini; vượt hạn mức gọi AI trả `429`. | Chấp nhận thông báo IPN giả mạo hoặc để lộ nguyên văn email, số điện thoại sang Gemini. |
| `SEC-05` Chống trùng lặp giao dịch | Gửi lại `POST /orders` cùng `idempotencyKey` trả lại đơn cũ; gửi lặp IPN cùng mã giao dịch không trừ tồn lần thứ hai. | Tạo hai đơn hàng giống hệt hoặc trừ tồn kho nhiều lần cho một giao dịch thanh toán. |

*Nhận xét sau bảng:*
Chỉ cần một tiêu chí ở cột Không đạt xảy ra trong quá trình chạy thử trên trình duyệt, cả kịch bản tương ứng phải được đánh giá Không đạt và ghi nhận lại giá trị sai lệch để đối chiếu mã nguồn.

#### Bảng 4.4: Kịch bản kiểm thử thủ công về bảo mật

*Đoạn dẫn trước bảng:*
Năm kịch bản trong Bảng 4.4 tập trung kiểm tra xác thực danh tính, cô lập dữ liệu theo chủ sở hữu, bất biến chứng từ và bảo vệ thông tin khi tích hợp ngoài.

*Bảng 4.4: Thiết kế kịch bản kiểm thử thủ công về bảo mật (`CHƯA KIỂM CHỨNG` qua biên bản chạy tay)*

| Mã ca | Hạng mục kiểm tra | Kịch bản kiểm chứng | Kết quả mong đợi |
| :--- | :--- | :--- | :--- |
| `SEC-01` | Chặn truy cập ẩn danh | Gửi yêu cầu tới `/api/v1/admin/catalog/dishes` và `/api/v1/orders` khi thiếu JWT. | Trả mã `401 Unauthorized` theo cấu trúc lỗi chuẩn; giao diện chuyển hướng tới trang đăng nhập. |
| `SEC-02` | Cô lập quyền vai trò và khóa tài khoản | `ROLE_USER` gọi `/admin/payments` hoặc `/employee/orders`; `ROLE_EMPLOYEE` gọi tuyến nhập kho; thử đăng nhập tài khoản bị khóa. | Trả mã `403 Forbidden` khi sai vai trò; tài khoản bị khóa không đăng nhập hoặc dùng lại JWT cũ được. |
| `SEC-03` | Chặn sửa chứng từ chốt và nhảy bước | Sửa phiếu nhập `CONFIRMED`, điều chỉnh tồn thấp hơn lượng đang giữ `ACTIVE`, chuyển đơn `PAID` thẳng sang `COMPLETED` hoặc chuyển khi đang chờ duyệt hủy. | Máy chủ từ chối với mã `400`/`409` kèm thông báo nguyên nhân rõ ràng. |
| `SEC-04` | An toàn tích hợp AI và IPN | Gửi IPN SePay sai `X-Secret-Key`; nhập email hoặc số điện thoại vào câu hỏi AI; gọi gợi ý AI vượt giới hạn lượt/giờ. | IPN sai trả `401`; dữ liệu gửi sang Gemini đã che thông tin cá nhân; vượt hạn mức trả `429`. |
| `SEC-05` | Chống trùng lặp giao dịch | Gửi lặp `POST /api/v1/orders` với cùng `idempotencyKey` (cùng nội dung và khác nội dung) hoặc gửi lặp IPN cùng mã giao dịch. | Cùng nội dung trả lại đơn cũ; khác nội dung trả `409`; IPN lặp được bỏ qua không trừ kho lần hai. |

*Nhận xét sau bảng:*
Khi thực hiện chạy tay các kịch bản ở Bảng 4.4, cần lưu nguyên trạng phản hồi HTTP để phân biệt lỗi từ chối đúng quy tắc (`401`/`403`/`409`) với lỗi hệ thống (`500`).

#### Bảng 4.4B (Bổ sung theo `Bảng 3.34` báo cáo tham khảo): Kịch bản kiểm thử giao diện đa kích thước màn hình

*Đoạn dẫn trước bảng:*
Báo cáo tham khảo kiểm tra bố cục trên 6 độ rộng chuẩn từ điện thoại cỡ nhỏ đến màn hình máy tính (`320 px` đến `1440 px`). Bảng 4.4B thiết lập danh mục 6 ca kiểm thử giao diện cho BanquetHub và giữ trung thực trạng thái `CHƯA KIỂM CHỨNG` do chưa có biên bản chạy kiểm tra đủ 6 khung nhìn trên trình duyệt thực tế.

*Bảng 4.4B: Kịch bản kiểm thử giao diện theo 6 độ rộng màn hình (`CHƯA KIỂM CHỨNG`)*

| Mã ca và độ rộng | Tuyến trang và thao tác kiểm tra dự kiến | Kết quả ghi nhận | Trạng thái |
| :--- | :--- | :--- | :--- |
| `TC-UI01` (`320 px`) | Mở `/dishes`, `/menus`, `/menu-builder` và `/login`; kiểm tra không tràn ngang toàn trang và các nút thao tác đủ vùng chạm. | Chưa có biên bản chạy kiểm tra trên khung nhìn `320 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI02` (`375 px`) | Tự phối món trong `/menu-builder`, thay đổi số bàn và kiểm tra bảng dự toán nguyên liệu cuộn ngang gọn trong vùng chứa. | Chưa có biên bản chạy kiểm tra trên khung nhìn `375 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI03` (`430 px`) | Thực hiện quy trình `/checkout`: chọn ngày/ca phục vụ, chọn điểm trên bản đồ OpenLayers, áp mã ưu đãi và gửi đơn. | Chưa có biên bản chạy kiểm tra trên khung nhìn `430 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI04` (`768 px`) | Mở cổng nhân viên (`/employee/orders`, `/employee/stock-exports`, `/employee/spoilage-reports`) kiểm tra lịch tiệc và biểu mẫu báo hỏng. | Chưa có biên bản chạy kiểm tra trên khung nhìn `768 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI05` (`1024 px`) | Mở ngăn kéo điều hướng quản trị, màn hình nhập kho (`/admin/inventory/receipts`) và duyệt báo hỏng (`/admin/inventory/ingredients`). | Chưa có biên bản chạy kiểm tra trên khung nhìn `1024 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI06` (`1440 px`) | Mở `/admin/dashboard`, `/admin/reports/profit` và `/admin/reports/cashflow`; kiểm tra biểu đồ doanh thu, cơ cấu chi phí và nút xuất CSV. | Đã xác nhận sửa lỗi chú giải biểu đồ chi phí (`AdminDashboardPage.tsx`) và tham số `'cash-flow'`; chưa có biên bản kiểm tra đủ 6 độ rộng. | `CHƯA KIỂM CHỨNG` |

*Nhận xét sau bảng:*
Hiện tại các màn hình giao diện mới được kiểm tra qua ảnh chụp minh họa ở mục 4.2 và kiểm thử thành phần Vitest, 36 ca; bước kiểm tra đủ 6 khung nhìn trên trình duyệt cần được thực hiện và lưu ảnh minh chứng vào hồ sơ nghiệm thu.

#### Bảng 4.5: Kết quả kiểm thử tự động Backend, Frontend và đóng gói giao diện

*Đoạn dẫn trước bảng:*
Kết quả thực thi tự động ghi nhận trực tiếp từ bộ báo cáo Surefire XML (`backend/target/surefire-reports/*.xml`, chạy ngày `08/12/2026`), lệnh `npm test` (`vitest run`) và lệnh `npm run build` (`tsc -b && vite build`) được tổng hợp trong Bảng 4.5.

*Bảng 4.5: Kết quả kiểm thử tự động và đóng gói giao diện*

| Hạng mục | Lệnh hoặc phạm vi thực hiện | Kết quả ghi nhận trực tiếp |
| :--- | :--- | :--- |
| Kiểm thử tự động Backend | Maven Surefire trên `17` tệp kiểm thử JUnit 5 (`08/12/2026`) | `207` ca chạy, `207` đạt, `0` thất bại, `0` lỗi, `0` bỏ qua. |
| Kiểm thử tự động Frontend | `npm test` (`vitest run`) trên `6` tệp kiểm thử Vitest ngày 09/12/2026 | `36` ca chạy, `36` đạt, `0` thất bại, `0` bỏ qua trong 41,45 giây. |
| Biên dịch và đóng gói Frontend | `npm run build` (`tsc -b && vite build`, `09/12/2026`) | Biên dịch TypeScript không lỗi; Vite đóng gói `2.960` mô-đun trong `21,58` giây; gói chính `503,95 kB` (`147,58 kB` sau gzip), còn cảnh báo khối lớn hơn `500 kB`. |

*Nhận xét sau bảng:*
So với bản thảo cũ (`181` ca JUnit), mã nguồn hiện tại đã tăng lên `207` ca JUnit (`17` tệp) và bổ sung `36` ca Vitest phía giao diện; đồng thời việc chia gói theo tuyến đã giảm kích thước tệp JavaScript khởi đầu từ `2.045,50 kB` xuống `503,95 kB` (vẫn vượt ngưỡng cảnh báo mặc định `500 kB` của Vite).

#### Bảng 4.6: Kết quả kiểm thử chi tiết theo 17 lớp JUnit và 6 tệp Vitest

*Đoạn dẫn trước bảng:*
Để đối chiếu từng phân hệ nghiệp vụ với số ca kiểm thử đã thực thi, Bảng 4.6 thống kê đầy đủ kết quả của toàn bộ `17` lớp JUnit 5 trích xuất từ `backend/target/surefire-reports/*.xml` cùng `6` tệp kiểm thử giao diện Vitest.

*Bảng 4.6: Phân bổ và kết quả chi tiết theo 17 lớp JUnit và 6 tệp Vitest*

| STT | Tệp kiểm thử | Số ca | Đạt | Thất bại / Lỗi | Bỏ qua | Thời gian (giây) |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: |
| 1 | `BugFixesUnitTest.java` | 4 | 4 | 0 | 0 | 1,307 |
| 2 | `Phase1IntegrationTest.java` | 8 | 8 | 0 | 0 | 14,700 |
| 3 | `Phase1R2ComplianceIntegrationTest.java` | 4 | 4 | 0 | 0 | 0,879 |
| 4 | `Phase2CancellationRefundIntegrationTest.java` | 3 | 3 | 0 | 0 | 3,742 |
| 5 | `Phase2IntegrationTest.java` | 23 | 23 | 0 | 0 | 3,584 |
| 6 | `Phase2StrictValidationAndEdgeTest.java` | 4 | 4 | 0 | 0 | 2,051 |
| 7 | `Phase3IntegrationTest.java` | 34 | 34 | 0 | 0 | 5,398 |
| 8 | `Phase3SpoilageEvidenceIntegrationTest.java` | 9 | 9 | 0 | 0 | 3,955 |
| 9 | `Phase4IntegrationTest.java` | 16 | 16 | 0 | 0 | 3,646 |
| 10 | `Phase5AiRecommendationTest.java` | 19 | 19 | 0 | 0 | 2,059 |
| 11 | `Phase6HrPayrollIntegrationTest.java` | 46 | 46 | 0 | 0 | 5,963 |
| 12 | `Phase7BusinessReportingIntegrationTest.java` | 10 | 10 | 0 | 0 | 0,987 |
| 13 | `Phase8ExtensionIntegrationTest.java` | 4 | 4 | 0 | 0 | 1,304 |
| 14 | `Phase9AuditFixesIntegrationTest.java` | 5 | 5 | 0 | 0 | 0,827 |
| 15 | `ProjectWideInvalidDataValidationTest.java` | 5 | 5 | 0 | 0 | 2,679 |
| 16 | `SePaySignerTest.java` | 1 | 1 | 0 | 0 | 0,001 |
| 17 | `UserManagementIntegrationTest.java` | 12 | 12 | 0 | 0 | 2,018 |
| | Tổng Backend (17 tệp JUnit 5) | 207 | 207 | 0 | 0 | 55,100 |
| 18 | `adminAndEmployeePortals.test.tsx` | 10 | 10 | 0 | 0 | 0,549 |
| 19 | `authAndPublicPages.test.tsx` | 6 | 6 | 0 | 0 | 0,289 |
| 20 | `inventoryAndSpoilage.test.tsx` | 6 | 6 | 0 | 0 | 0,972 |
| 21 | `orderAndCheckoutPages.test.tsx` | 6 | 6 | 0 | 0 | 0,462 |
| 22 | `projectWideValidationAndPortals.test.tsx` | 5 | 5 | 0 | 0 | 0,303 |
| 23 | `errorAndValidation.test.ts` | 3 | 3 | 0 | 0 | 0,007 |
| | Tổng Frontend (6 tệp Vitest) | 36 | 36 | 0 | 0 | 2,582 (tệp test) |

*Nhận xét sau bảng:*
Tất cả `207` ca JUnit và `36` ca Vitest đều chạy thành công (`0` lỗi); tuy nhiên, các lượt chạy này chưa xuất báo cáo tỷ lệ bao phủ mã nguồn (code coverage) và sử dụng phản hồi giả lập cho Gemini API cùng cổng SePay Sandbox.

#### Bảng 4.7: Kiểm tra nhanh API và đối chiếu dòng tiền mẫu

*Đoạn dẫn trước bảng:*
Để chứng minh dữ liệu trả về từ API khớp với số liệu hiển thị trên giao diện báo cáo ở Hình 4.27 và Hình 4.28, Bảng 4.7 trình bày kết quả đối chiếu `10` tuyến API trọng tâm ghi nhận trên dữ liệu mẫu kỳ `01/01–03/12/2026`.

*Bảng 4.7: Kết quả kiểm tra nhanh 10 tuyến API và đối chiếu số liệu mẫu*

| Phương thức | Đường dẫn | Kết quả mong đợi | Kết quả thực tế |
| :---: | :--- | :--- | :--- |
| `GET` | `/health` | Dịch vụ phản hồi trạng thái hoạt động. | Trả HTTP `200`, trạng thái `UP`. |
| `GET` | `/catalog/categories` | Trả danh mục nhóm món công khai. | Trả HTTP `200`, gồm 5 nhóm món. |
| `GET` | `/catalog/dishes` | Trả danh sách món đang phục vụ và đơn giá hợp lệ. | Trả HTTP `200`, gồm 16 món, toàn bộ đơn giá dương. |
| `GET` | `/menus` | Trả danh sách các bộ thực đơn mẫu. | Trả HTTP `200`, gồm 5 thực đơn mẫu. |
| `GET` | `/menus/4` | Trả chi tiết thực đơn và các món cấu thành. | Trả HTTP `200`, thực đơn 4 gồm 6 dòng món. |
| `POST` | `/orders/preview` | Tính dự toán 2 bàn kèm bảng nhu cầu nguyên liệu. | Trả HTTP `200`, tạm tính 580.000 đồng, 2 dòng nguyên liệu đủ tồn. |
| `GET` | `/admin/dashboard/overview` | Trả số đơn đã thanh toán và doanh thu kỳ mẫu. | Trả HTTP `200`, ghi nhận 6 đơn và doanh thu 116.970.000 đồng. |
| `GET` | `/admin/dashboard/cost-breakdown` | Trả cơ cấu chi phí gồm 3 nhóm có nhãn đầy đủ. | Trả HTTP `200`, gồm chi phí nguyên liệu, lương và vận hành. |
| `GET` | `/admin/reports/profit` | Trả chỉ tiêu lợi nhuận tổng hợp và chi tiết 12 tháng. | Trả HTTP `200` với 12 dòng tháng; khớp màn hình Lợi nhuận: doanh thu 116.970.000 đ, giá vốn 69.463.500 đ, lương 48.573.078 đ, chi phí 28.750.000 đ, lợi nhuận ước tính -29.816.578 đ. |
| `GET` | `/admin/reports/cash-flow` | Dòng tiền thuần bằng tổng thực thu trừ tổng thực chi. | Trả HTTP `200`; khớp màn hình Dòng tiền: thực thu 116.970.000 đ, thực chi 114.834.616 đ, dòng tiền thuần 2.135.384 đ. |

*Nhận xét sau bảng:*
Hai yêu cầu xuất tệp CSV dòng tiền và chi phí vận hành đều trả HTTP `200` với tệp dữ liệu khớp kỳ lọc; các phép đối chiếu trong Bảng 4.7 xác nhận tính nhất quán số học giữa cơ sở dữ liệu mẫu, API và màn hình báo cáo.

#### Bảng 4.7B (Bổ sung theo `Bảng 3.35` báo cáo tham khảo): Tổng hợp toàn hệ thống kiểm thử

*Đoạn dẫn trước bảng:*
Để tổng hợp tách bạch phần đã có bằng chứng thực thi và phần còn thiếu biên bản chạy tay như mẫu `Bảng 3.35` của báo cáo tham khảo, Bảng 4.7B thống kê toàn bộ `276` hạng mục kiểm thử và kiểm tra trong đồ án.

*Bảng 4.7B: Tổng hợp kết quả đánh giá toàn bộ hạng mục kiểm thử*

| Nhóm kiểm thử / kiểm tra | Tổng số ca | Đạt | Không đạt | Chưa kiểm chứng | Ghi chú phạm vi |
| :--- | :---: | :---: | :---: | :---: | :--- |
| Kiểm thử tự động Backend (JUnit 5 / MockMvc) | 207 | 207 | 0 | 0 | Trích từ `17` tệp XML tại `backend/target/surefire-reports/` (`08/12/2026`). |
| Kiểm thử tự động Frontend (Vitest / RTL) | 36 | 36 | 0 | 0 | Trích từ lần chạy `npm test` trên `6` tệp ngày 09/12/2026. |
| Kiểm tra biên dịch TypeScript & API mẫu | 11 | 11 | 0 | 0 | Gồm `tsc -b && vite build` ngày 09/12/2026 và `10` tuyến API đối chiếu mẫu (`03/12/2026`). |
| Kiểm thử thủ công chức năng | 11 | 0 | 0 | 11 | Đã thiết kế kịch bản và tiêu chí Đạt/Không đạt; chưa có biên bản chạy tay riêng. |
| Kiểm thử thủ công bảo mật | 5 | 0 | 0 | 5 | Đã có phần bao phủ tương đương trong JUnit; chưa tách biên bản chạy tay riêng. |
| Kiểm thử giao diện đa độ rộng | 6 | 0 | 0 | 6 | Cần biên bản chạy kiểm tra trên 6 khung nhìn `320 px` đến `1440 px`. |
| Tổng hợp toàn bộ hạng mục | 276 | 254 | 0 | 22 | Phản ánh trung thực số liệu đã đo và các hạng mục còn chờ nghiệm thu thủ công. |

*Nhận xét sau bảng:*
Tỷ lệ `254/276` hạng mục đạt thuộc về kiểm thử tự động máy chủ, giao diện, biên dịch và đối chiếu API mẫu; `22` kịch bản thủ công và đa độ rộng màn hình được giữ nguyên trạng thái `CHƯA KIỂM CHỨNG` theo đúng nguyên tắc trung thực báo cáo.

---

### 2.5. Bảng Chương 5 (theo mẫu `Bảng 3.36` báo cáo tham khảo)

#### Bảng 5.1: Tổng hợp kết quả thực hiện các mục tiêu của đồ án

*Đoạn dẫn trước bảng:*
Bảng 5.1 đối chiếu các mục tiêu đề ra ở Chương 1 với kết quả cài đặt đến phiên bản `V27`, bằng chứng kiểm chứng ở Chương 4 và mức độ đáp ứng cùng các giới hạn hiện tại theo cấu trúc `Bảng 3.36` của báo cáo tham khảo.

*Bảng 5.1: Đánh giá mục tiêu theo bằng chứng và giới hạn*

| Mục tiêu | Kết quả đạt được | Bằng chứng đánh giá | Mức đáp ứng và giới hạn |
| :--- | :--- | :--- | :--- |
| Quản lý đặt tiệc và lịch phục vụ | Hoàn thiện duyệt món, tự phối và lưu thực đơn cá nhân, kiểm tra giới hạn ngày/ca, định vị bản đồ và tạo đơn kèm giữ chỗ kho 15 phút. | `Phase3IntegrationTest` (`34` ca), `Phase8Extension` (`4` ca), `orderAndCheckoutPages.test.tsx`, `Hình 4.8`, `Hình 4.11`. | Đạt cả luồng đặt đơn, hủy trước thanh toán và gửi/duyệt hủy sau thanh toán; cần hoàn thiện thêm biên bản chạy tay `TC-F03` và `TC-UI01`–`06`. |
| Kiểm soát nguyên liệu và kho vận | Tính định lượng theo bàn, khóa giữ kho chống tranh chấp, tự thu hồi quá hạn, nhập kho bình quân gia quyền, hủy phiếu nhập có ảnh, xuất kho nhiều đợt và báo hỏng có ảnh. | `Phase2IntegrationTest` (`23` ca), `Phase2StrictValidation` (`4` ca), `Phase9AuditFixes` (`5` ca), `Phase3SpoilageEvidence` (`9` ca), `inventoryAndSpoilage.test.tsx`, `Hình 4.19`–`4.21`. | Đạt trên các ca tích hợp và neo giá vốn báo hỏng tại lúc duyệt; chưa có số đo tải đồng thời nhiều người dùng trên môi trường sản xuất. |
| Thanh toán trực tuyến, hoàn tiền và phục vụ | Tích hợp SePay Sandbox ký HMAC-SHA256, xử lý IPN chống lặp, đối soát ngoại lệ, duyệt hủy hoàn tiền, chuyển tiến độ tuần tự và gửi email qua hàng đợi. | `Phase4IntegrationTest` (`16` ca), `SePaySignerTest` (`1` ca), `Phase2CancellationRefund` (`3` ca), `Hình 4.12`, `4.13`, `4.23`. | Đạt trên SePay Sandbox và dữ liệu giả lập; chưa vận hành qua cổng thanh toán thương mại thật và máy chủ SMTP sản phẩm. |
| Hỗ trợ lựa chọn thực đơn bằng AI | Gợi ý thực đơn AI kiểm tra lại giá bán và tồn khả dụng, lọc dị ứng không dấu và tự chuyển dự phòng quy tắc khi cần. | `Phase5AiRecommendationTest` (`19` ca), `Hình 4.9`, `4.10`. | Đạt trên luồng gợi ý thực đơn và lọc món theo số bàn ở hộp thoại tư vấn; chưa khảo sát mức độ hài lòng khẩu vị trên khách hàng thực tế. |
| Quản trị nhân sự, lương và báo cáo | Hoàn thiện chấm công ngày, điều chỉnh phụ cấp/khấu trừ có kiểm toán, chốt lương theo `previewHash`, chi trả, chi phí vận hành, báo cáo và xuất CSV tiếng Việt. | `Phase6HrPayroll` (`46` ca), `Phase7BusinessReporting` (`10` ca), `UserManagement` (`12` ca), `Bảng 4.7`, `Hình 4.24`–`4.28`. | Đạt độ khớp số học trên dữ liệu kỳ mẫu và đã khắc phục lỗi chú giải biểu đồ chi phí; chưa triển khai tính năng hẹn lịch khóa tài khoản mở rộng. |
| Đánh giá hệ thống và kiểm thử | Xây dựng bộ `17` tệp kiểm thử Backend, 207 ca, `6` tệp kiểm thử Frontend, 36 ca và bộ `22` kịch bản đối chiếu thủ công. | `Bảng 4.3`–`4.7B`. | Đạt `207/207` ca Backend và `36/36` ca Frontend tự động; chưa có biên bản thực thi riêng cho `22` ca thủ công/đa khung nhìn, kiểm thử tải và độ bao phủ mã nguồn. |

*Nhận xét sau bảng:*
Bảng 5.1 phân định rõ những mục tiêu đã đạt bằng chứng trên môi trường thử nghiệm với các giới hạn cần tiếp tục đánh giá khi đưa hệ thống vào vận hành thực tế tại cơ sở.

---

### 2.7. Phụ lục C (Theo mẫu `Bảng C.1` và `C.2` tham khảo): Danh mục đầy đủ 214 ánh xạ API trên 40 Controller

*Đoạn dẫn trước bảng:*
Toàn bộ `214` ánh xạ API (`176` đường dẫn) dưới tiền tố `/api/v1` của máy chủ Spring Boot được liệt kê đầy đủ trong Phụ lục C, tách riêng khu vực nội bộ (`Bảng C.1`, `162` ánh xạ) và khu vực công khai, khách hàng (`Bảng C.2`, `52` ánh xạ).

#### Bảng C.1: Danh mục 162 ánh xạ API khu vực Quản trị viên, Nhân viên và Quản lý kho

*Bảng C.1: Danh mục 162 ánh xạ API khu vực Quản trị viên, Nhân viên và Quản lý kho*

| STT | Phương thức | Tuyến đường dẫn | Controller | Cơ chế kiểm soát truy cập |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/v1/admin/attendance` | `AdminAttendanceController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 2 | `GET` | `/api/v1/admin/attendance/summary` | `AdminAttendanceController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 3 | `PUT` | `/api/v1/admin/attendance/{employeeId}/{date}` | `AdminAttendanceController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 4 | `POST` | `/api/v1/admin/attendance/bulk` | `AdminAttendanceController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 5 | `GET` | `/api/v1/admin/catalog/categories` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 6 | `POST` | `/api/v1/admin/catalog/categories` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 7 | `GET` | `/api/v1/admin/catalog/ingredients` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 8 | `POST` | `/api/v1/admin/catalog/ingredients` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 9 | `PUT` | `/api/v1/admin/catalog/ingredients/{id}` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 10 | `GET` | `/api/v1/admin/catalog/dishes` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 11 | `GET` | `/api/v1/admin/catalog/dishes/{id}` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 12 | `POST` | `/api/v1/admin/catalog/dishes` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 13 | `PUT` | `/api/v1/admin/catalog/dishes/{id}` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 14 | `PATCH` | `/api/v1/admin/catalog/dishes/{id}/status` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 15 | `PUT` | `/api/v1/admin/catalog/dishes/{id}/recipe` | `AdminCatalogController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 16 | `GET` | `/api/v1/admin/employees` | `AdminEmployeeController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 17 | `GET` | `/api/v1/admin/employees/{id}` | `AdminEmployeeController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 18 | `POST` | `/api/v1/admin/employees` | `AdminEmployeeController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 19 | `PUT` | `/api/v1/admin/employees/{id}` | `AdminEmployeeController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 20 | `PATCH` | `/api/v1/admin/employees/{id}/status` | `AdminEmployeeController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 21 | `GET` | `/api/v1/employee/me` | `EmployeeSelfServiceController.java` | Nhân viên hoặc Quản trị viên (`hasAnyAuthority('ROLE_EMPLOYEE', 'ROLE_ADMIN')`) |
| 22 | `GET` | `/api/v1/employee/me/attendance` | `EmployeeSelfServiceController.java` | Nhân viên hoặc Quản trị viên (`hasAnyAuthority('ROLE_EMPLOYEE', 'ROLE_ADMIN')`) |
| 23 | `GET` | `/api/v1/employee/me/payrolls` | `EmployeeSelfServiceController.java` | Nhân viên hoặc Quản trị viên (`hasAnyAuthority('ROLE_EMPLOYEE', 'ROLE_ADMIN')`) |
| 24 | `GET` | `/api/v1/employee/me/payrolls/{id}` | `EmployeeSelfServiceController.java` | Nhân viên hoặc Quản trị viên (`hasAnyAuthority('ROLE_EMPLOYEE', 'ROLE_ADMIN')`) |
| 25 | `GET` | `/api/v1/admin/expenses` | `ExpenseController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 26 | `GET` | `/api/v1/admin/expenses/summary` | `ExpenseController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 27 | `GET` | `/api/v1/admin/expenses/categories` | `ExpenseController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 28 | `GET` | `/api/v1/admin/expenses/{id}` | `ExpenseController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 29 | `POST` | `/api/v1/admin/expenses` | `ExpenseController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 30 | `PUT` | `/api/v1/admin/expenses/{id}` | `ExpenseController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 31 | `PATCH` | `/api/v1/admin/expenses/{id}/pay` | `ExpenseController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 32 | `DELETE` | `/api/v1/admin/expenses/{id}` | `ExpenseController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 33 | `GET` | `/api/v1/admin/inventory/overview` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 34 | `GET` | `/api/v1/admin/inventory/ingredients` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 35 | `GET` | `/api/v1/admin/inventory/ingredients/{id}` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 36 | `DELETE` | `/api/v1/admin/inventory/ingredients/{id}` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 37 | `GET` | `/api/v1/admin/inventory/low-stock` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 38 | `GET` | `/api/v1/admin/inventory/adjustments` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 39 | `GET` | `/api/v1/admin/inventory/adjustments/pending-count` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 40 | `POST` | `/api/v1/admin/inventory/adjustments` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 41 | `POST` | `/api/v1/admin/inventory/adjustments/{id}/approve` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 42 | `POST` | `/api/v1/admin/inventory/adjustments/{id}/reject` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 43 | `GET` | `/api/v1/admin/inventory/movements` | `AdminInventoryController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 44 | `GET` | `/api/v1/admin/stock-receipts` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 45 | `GET` | `/api/v1/admin/stock-receipts/{id}` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 46 | `POST` | `/api/v1/admin/stock-receipts` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 47 | `PUT` | `/api/v1/admin/stock-receipts/{id}` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 48 | `DELETE` | `/api/v1/admin/stock-receipts/{id}` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 49 | `POST` | `/api/v1/admin/stock-receipts/{id}/confirm` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 50 | `POST` | `/api/v1/admin/stock-receipts/{id}/cancel` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 51 | `POST` | `/api/v1/admin/stock-receipts/{id}/payments` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 52 | `GET` | `/api/v1/admin/stock-receipts/{id}/pdf` | `AdminStockReceiptController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 53 | `GET` | `/api/v1/employee/inventory/ingredients` | `EmployeeInventoryController.java` | Nhân viên hoặc Quản trị viên (`hasAnyAuthority('ROLE_EMPLOYEE', 'ROLE_ADMIN')`) |
| 54 | `GET` | `/api/v1/employee/inventory/spoilage-reports` | `EmployeeInventoryController.java` | Nhân viên hoặc Quản trị viên (`hasAnyAuthority('ROLE_EMPLOYEE', 'ROLE_ADMIN')`) |
| 55 | `POST` | `/api/v1/employee/inventory/spoilage-reports` | `EmployeeInventoryController.java` | Nhân viên hoặc Quản trị viên (`hasAnyAuthority('ROLE_EMPLOYEE', 'ROLE_ADMIN')`) |
| 56 | `GET` | `/api/v1/inventory/export-requests/ingredients` | `StockExportRequestController.java` | Nhân viên hoặc Quản trị viên (kiểm tra trong `StockExportRequestController`) |
| 57 | `GET` | `/api/v1/inventory/export-requests` | `StockExportRequestController.java` | Nhân viên hoặc Quản trị viên (kiểm tra trong `StockExportRequestController`) |
| 58 | `GET` | `/api/v1/inventory/export-requests/{id}` | `StockExportRequestController.java` | Nhân viên hoặc Quản trị viên (kiểm tra trong `StockExportRequestController`) |
| 59 | `POST` | `/api/v1/inventory/export-requests` | `StockExportRequestController.java` | Nhân viên hoặc Quản trị viên (kiểm tra trong `StockExportRequestController`) |
| 60 | `POST` | `/api/v1/inventory/export-requests/{id}/confirm-receipt` | `StockExportRequestController.java` | Nhân viên hoặc Quản trị viên (kiểm tra trong `StockExportRequestController`) |
| 61 | `POST` | `/api/v1/admin/inventory/export-requests/{id}/batches` | `StockExportRequestController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 62 | `POST` | `/api/v1/admin/inventory/export-requests/{id}/complete` | `StockExportRequestController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 63 | `POST` | `/api/v1/admin/inventory/export-requests/{id}/reject` | `StockExportRequestController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 64 | `GET` | `/api/v1/admin/menus` | `AdminMenuController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 65 | `GET` | `/api/v1/admin/menus/{id}` | `AdminMenuController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 66 | `POST` | `/api/v1/admin/menus` | `AdminMenuController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 67 | `PUT` | `/api/v1/admin/menus/{id}` | `AdminMenuController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 68 | `PATCH` | `/api/v1/admin/menus/{id}/status` | `AdminMenuController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 69 | `GET` | `/api/v1/admin/notifications` | `AdminNotificationController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 70 | `POST` | `/api/v1/admin/notifications/{id}/retry` | `AdminNotificationController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 71 | `GET` | `/api/v1/admin/booking-settings` | `AdminBookingSettingsController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 72 | `GET` | `/api/v1/admin/booking-settings/availability` | `AdminBookingSettingsController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 73 | `PUT` | `/api/v1/admin/booking-settings` | `AdminBookingSettingsController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 74 | `GET` | `/api/v1/admin/orders` | `AdminOrderController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 75 | `GET` | `/api/v1/admin/orders/{id}` | `AdminOrderController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 76 | `POST` | `/api/v1/admin/orders/{id}/cancel` | `AdminOrderController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 77 | `GET` | `/api/v1/admin/overview` | `AdminOverviewController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 78 | `GET` | `/api/v1/employee/orders` | `EmployeeOrderController.java` | Nhân viên hoặc Quản trị viên (`hasAnyRole('EMPLOYEE', 'ADMIN')`) |
| 79 | `GET` | `/api/v1/employee/orders/{id}` | `EmployeeOrderController.java` | Nhân viên hoặc Quản trị viên (`hasAnyRole('EMPLOYEE', 'ADMIN')`) |
| 80 | `GET` | `/api/v1/admin/cancellation-requests` | `OrderCancellationController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 81 | `POST` | `/api/v1/admin/cancellation-requests/{reqId}/approve` | `OrderCancellationController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 82 | `POST` | `/api/v1/admin/cancellation-requests/{reqId}/reject` | `OrderCancellationController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 83 | `POST` | `/api/v1/admin/cancellation-requests/{reqId}/mark-refunded` | `OrderCancellationController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 84 | `POST` | `/api/v1/admin/orders/{id}/cancel-and-refund` | `OrderCancellationController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 85 | `PATCH` | `/api/v1/admin/orders/{id}/status` | `OrderFulfillmentController.java` | Nhân viên hoặc Quản trị viên (`hasAnyRole('ADMIN','EMPLOYEE')`) |
| 86 | `PATCH` | `/api/v1/employee/orders/{id}/status` | `OrderFulfillmentController.java` | Nhân viên hoặc Quản trị viên (`hasAnyRole('ADMIN','EMPLOYEE')`) |
| 87 | `POST` | `/api/v1/admin/payments/{id}/resolve` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 88 | `GET` | `/api/v1/admin/payments` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 89 | `GET` | `/api/v1/admin/payments/review` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 90 | `GET` | `/api/v1/admin/payments/{id}` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 91 | `POST` | `/api/v1/admin/payments/{id}/query` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò tại `SecurityConfig` và lớp dịch vụ) |
| 92 | `GET` | `/api/v1/admin/payroll-adjustments` | `AdminPayrollAdjustmentController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 93 | `POST` | `/api/v1/admin/payroll-adjustments` | `AdminPayrollAdjustmentController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 94 | `PUT` | `/api/v1/admin/payroll-adjustments/{id}` | `AdminPayrollAdjustmentController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 95 | `DELETE` | `/api/v1/admin/payroll-adjustments/{id}` | `AdminPayrollAdjustmentController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 96 | `GET` | `/api/v1/admin/payrolls` | `AdminPayrollController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 97 | `GET` | `/api/v1/admin/payrolls/summary` | `AdminPayrollController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 98 | `GET` | `/api/v1/admin/payrolls/{id}` | `AdminPayrollController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 99 | `POST` | `/api/v1/admin/payrolls/{id}/mark-paid` | `AdminPayrollController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 100 | `GET` | `/api/v1/admin/payroll-periods` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 101 | `POST` | `/api/v1/admin/payroll-periods` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 102 | `GET` | `/api/v1/admin/payroll-periods/{id}` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 103 | `PUT` | `/api/v1/admin/payroll-periods/{id}` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 104 | `GET` | `/api/v1/admin/payroll-periods/{id}/preview` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 105 | `POST` | `/api/v1/admin/payroll-periods/{id}/finalize` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 106 | `POST` | `/api/v1/admin/payroll-periods/{id}/close` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 107 | `GET` | `/api/v1/admin/payroll-periods/{id}/adjustments` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 108 | `POST` | `/api/v1/admin/payroll-periods/{id}/adjustments` | `AdminPayrollPeriodController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 109 | `GET` | `/api/v1/admin/salary-payments` | `AdminSalaryPaymentController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 110 | `GET` | `/api/v1/admin/dashboard/overview` | `AdminDashboardController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 111 | `GET` | `/api/v1/admin/dashboard/revenue-trend` | `AdminDashboardController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 112 | `GET` | `/api/v1/admin/dashboard/revenue-chart` | `AdminDashboardController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 113 | `GET` | `/api/v1/admin/dashboard/order-status` | `AdminDashboardController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 114 | `GET` | `/api/v1/admin/dashboard/order-status-stats` | `AdminDashboardController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 115 | `GET` | `/api/v1/admin/dashboard/cost-breakdown` | `AdminDashboardController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 116 | `GET` | `/api/v1/admin/dashboard/cost-structure` | `AdminDashboardController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 117 | `GET` | `/api/v1/admin/dashboard/alerts` | `AdminDashboardController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 118 | `GET` | `/api/v1/admin/reports/revenue` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 119 | `GET` | `/api/v1/admin/reports/revenue/summary` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 120 | `GET` | `/api/v1/admin/reports/revenue/trend` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 121 | `GET` | `/api/v1/admin/reports/revenue/top-dishes` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 122 | `GET` | `/api/v1/admin/reports/revenue/orders` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 123 | `GET` | `/api/v1/admin/reports/revenue/paid-orders` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 124 | `GET` | `/api/v1/admin/reports/inventory` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 125 | `GET` | `/api/v1/admin/reports/inventory/overview` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 126 | `GET` | `/api/v1/admin/reports/inventory/valuation` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 127 | `GET` | `/api/v1/admin/reports/inventory/purchases` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 128 | `GET` | `/api/v1/admin/reports/inventory/supplier-purchases` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 129 | `GET` | `/api/v1/admin/reports/payroll` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 130 | `GET` | `/api/v1/admin/reports/payroll/overview` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 131 | `GET` | `/api/v1/admin/reports/payroll/trend` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 132 | `GET` | `/api/v1/admin/reports/payroll/monthly-trend` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 133 | `GET` | `/api/v1/admin/reports/profit` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 134 | `GET` | `/api/v1/admin/reports/profit/trend` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 135 | `GET` | `/api/v1/admin/reports/profit/monthly-trend` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 136 | `GET` | `/api/v1/admin/reports/cashflow` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 137 | `GET` | `/api/v1/admin/reports/cash-flow` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 138 | `GET` | `/api/v1/admin/reports/export` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 139 | `GET` | `/api/v1/admin/reports/export/{typePath}` | `AdminReportsController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 140 | `GET` | `/api/v1/admin/inventory/reservations` | `AdminReservationController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 141 | `GET` | `/api/v1/admin/inventory/availability` | `AdminReservationController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 142 | `GET` | `/api/v1/admin/inventory/reservations/availability` | `AdminReservationController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 143 | `GET` | `/api/v1/admin/suppliers` | `AdminSupplierController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 144 | `GET` | `/api/v1/admin/suppliers/{id}` | `AdminSupplierController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 145 | `GET` | `/api/v1/admin/suppliers/{id}/receipts` | `AdminSupplierController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 146 | `POST` | `/api/v1/admin/suppliers` | `AdminSupplierController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 147 | `PUT` | `/api/v1/admin/suppliers/{id}` | `AdminSupplierController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 148 | `PATCH` | `/api/v1/admin/suppliers/{id}/toggle-active` | `AdminSupplierController.java` | Quản trị viên (`hasAuthority('ROLE_ADMIN')`) |
| 149 | `GET` | `/api/v1/admin/users` | `AdminUserController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 150 | `GET` | `/api/v1/admin/users/{id}` | `AdminUserController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 151 | `GET` | `/api/v1/admin/users/unlinked-employees` | `AdminUserController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 152 | `POST` | `/api/v1/admin/users` | `AdminUserController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 153 | `PUT` | `/api/v1/admin/users/{id}` | `AdminUserController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 154 | `PATCH` | `/api/v1/admin/users/{id}/status` | `AdminUserController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 155 | `POST` | `/api/v1/admin/users/{id}/reset-password` | `AdminUserController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 156 | `DELETE` | `/api/v1/admin/users/{id}` | `AdminUserController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 157 | `GET` | `/api/v1/admin/vouchers` | `AdminVoucherController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 158 | `GET` | `/api/v1/admin/vouchers/{id}` | `AdminVoucherController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 159 | `POST` | `/api/v1/admin/vouchers` | `AdminVoucherController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 160 | `PUT` | `/api/v1/admin/vouchers/{id}` | `AdminVoucherController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 161 | `PATCH` | `/api/v1/admin/vouchers/{id}/toggle-status` | `AdminVoucherController.java` | Quản trị viên (`hasRole('ADMIN')`) |
| 162 | `DELETE` | `/api/v1/admin/vouchers/{id}` | `AdminVoucherController.java` | Quản trị viên (`hasRole('ADMIN')`) |

#### Bảng C.2: Danh mục 52 ánh xạ API khu vực Công khai, Xác thực và Khách hàng

*Bảng C.2: Danh mục 52 ánh xạ API khu vực Công khai, Xác thực và Khách hàng*

| STT | Phương thức | Tuyến đường dẫn | Controller | Cơ chế kiểm soát truy cập |
| :---: | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/v1/health` | `SystemHealthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 2 | `POST` | `/api/v1/uploads/images` | `MediaUploadController.java` | Đã đăng nhập hợp lệ (JWT) |
| 3 | `POST` | `/api/v1/ai/chat` | `AiChatController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 4 | `POST` | `/api/v1/ai/menu/recommendations` | `AiMenuRecommendationController.java` | Đã đăng nhập + giới hạn lượt gọi theo giờ |
| 5 | `POST` | `/api/v1/auth/register` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 6 | `POST` | `/api/v1/auth/verify-email` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 7 | `POST` | `/api/v1/auth/resend-verification` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 8 | `POST` | `/api/v1/auth/login` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 9 | `POST` | `/api/v1/auth/customer/login` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 10 | `POST` | `/api/v1/auth/internal/login` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 11 | `POST` | `/api/v1/auth/forgot-password` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 12 | `POST` | `/api/v1/auth/reset-password` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 13 | `GET` | `/api/v1/auth/me` | `AuthController.java` | Đã đăng nhập hợp lệ (JWT) |
| 14 | `GET` | `/api/v1/catalog/categories` | `PublicCatalogController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 15 | `GET` | `/api/v1/catalog/dishes` | `PublicCatalogController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 16 | `GET` | `/api/v1/catalog/dishes/{id}` | `PublicCatalogController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 17 | `GET` | `/api/v1/menus` | `MenuController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 18 | `GET` | `/api/v1/menus/{id}` | `MenuController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 19 | `GET` | `/api/v1/menus/code/{code}` | `MenuController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 20 | `POST` | `/api/v1/orders/{id}/cancellation-requests` | `OrderCancellationController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 21 | `GET` | `/api/v1/orders/{id}/cancellation-requests` | `OrderCancellationController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 22 | `POST` | `/api/v1/orders` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 23 | `GET` | `/api/v1/orders/my` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 24 | `GET` | `/api/v1/orders/my-orders` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 25 | `GET` | `/api/v1/orders/{id}` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 26 | `GET` | `/api/v1/orders/code/{orderCode}` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 27 | `GET` | `/api/v1/orders/by-code/{orderCode}` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 28 | `POST` | `/api/v1/orders/{id}/cancel` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 29 | `POST` | `/api/v1/menus/preview` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 30 | `GET` | `/api/v1/menus/{id}/preview` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 31 | `POST` | `/api/v1/orders/preview` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 32 | `GET` | `/api/v1/orders/booking-availability` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 33 | `GET` | `/api/v1/orders/booking-settings` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 34 | `POST` | `/api/v1/payments/sepay/create` | `PaymentController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 35 | `POST` | `/api/v1/payments/orders/{id}/simulate-sandbox-pay` | `PaymentController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 36 | `POST` | `/api/v1/payments/sepay/ipn` | `PaymentController.java` | Công khai + Xác thực `X-Secret-Key` từ SePay |
| 37 | `GET` | `/api/v1/orders/{id}/payment-status` | `PaymentController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 38 | `GET` | `/api/v1/payments/reference/{reference}` | `PaymentController.java` | Công khai tra cứu theo mã tham chiếu; kiểm tra chủ đơn nếu đã đăng nhập |
| 39 | `GET` | `/api/v1/customer/saved-menus` | `CustomerSavedMenuController.java` | Khách hàng (`hasAuthority('ROLE_USER')`) |
| 40 | `GET` | `/api/v1/customer/saved-menus/{id}` | `CustomerSavedMenuController.java` | Khách hàng (`hasAuthority('ROLE_USER')`) |
| 41 | `POST` | `/api/v1/customer/saved-menus` | `CustomerSavedMenuController.java` | Khách hàng (`hasAuthority('ROLE_USER')`) |
| 42 | `PUT` | `/api/v1/customer/saved-menus/{id}` | `CustomerSavedMenuController.java` | Khách hàng (`hasAuthority('ROLE_USER')`) |
| 43 | `DELETE` | `/api/v1/customer/saved-menus/{id}` | `CustomerSavedMenuController.java` | Khách hàng (`hasAuthority('ROLE_USER')`) |
| 44 | `GET` | `/api/v1/users/profile` | `UserProfileController.java` | Đã đăng nhập hợp lệ (JWT) |
| 45 | `GET` | `/api/v1/auth/profile` | `UserProfileController.java` | Đã đăng nhập hợp lệ (JWT) |
| 46 | `PUT` | `/api/v1/users/profile` | `UserProfileController.java` | Đã đăng nhập hợp lệ (JWT) |
| 47 | `PUT` | `/api/v1/auth/profile` | `UserProfileController.java` | Đã đăng nhập hợp lệ (JWT) |
| 48 | `POST` | `/api/v1/users/change-password` | `UserProfileController.java` | Đã đăng nhập hợp lệ (JWT) |
| 49 | `POST` | `/api/v1/auth/change-password` | `UserProfileController.java` | Đã đăng nhập hợp lệ (JWT) |
| 50 | `GET` | `/api/v1/vouchers/available` | `VoucherController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 51 | `GET` | `/api/v1/vouchers/my-usages` | `VoucherController.java` | Đã đăng nhập hợp lệ (JWT) |
| 52 | `POST` | `/api/v1/vouchers/apply` | `VoucherController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
---

### 2.8. Phụ lục D (Theo mẫu `Bảng D.1` và `Bảng D.2` tham khảo): Bằng chứng kiểm thử và nhật ký thực thi

#### Bảng D.1: Dữ liệu đối chiếu của các ca kiểm thử và báo cáo mẫu

*Đoạn dẫn trước bảng:*
Tương tự `Bảng D.1` trong báo cáo tham khảo, Bảng D.1 tổng hợp các giá trị dữ liệu đầu vào và kết quả đối chiếu trước và sau thao tác ghi nhận được từ các bộ kiểm thử tích hợp (`Phase3`, `Phase4`, `Phase2CancellationRefund`, `Phase3SpoilageEvidence`) và kỳ kiểm tra mẫu `01/01–03/12/2026`.

*Bảng D.1: Dữ liệu đối chiếu trước và sau thao tác kiểm thử*

| Ca đối chiếu | Ngữ cảnh và giá trị ban đầu | Kết quả thay đổi dữ liệu ghi nhận |
| :--- | :--- | :--- |
| Đặt tiệc, giữ kho và thanh toán IPN (`Phase3`, `Phase4`, `TC-F03`, `TC-F05`) | Nguyên liệu có tồn vật lý `X`, tổng lượng đang giữ `R`. | Khi tạo đơn, `order_status` là `PENDING_PAYMENT`, tạo giữ chỗ `ACTIVE` lượng `D` nên tồn khả dụng còn `X - (R + D)`. Khi nhận IPN hợp lệ (`X-Secret-Key`), tồn vật lý giảm còn `X - D`, giữ chỗ chuyển `CONSUMED`, ghi `stock_movements` và chốt `unit_cost_snapshot` trong `order_ingredient_consumptions`. |
| Hết hạn giữ chỗ 15 phút (`Phase3`, `TC-F06`) | Đơn Chờ thanh toán quá hạn `payment_expires_at`, đang giữ lượng `D` và `1` lượt mã ưu đãi. | Tác vụ định kỳ mỗi `60` giây khóa đơn kiểm tra lại rồi chuyển sang `EXPIRED`, đổi giữ chỗ sang `EXPIRED` trả lượng `D` về tồn khả dụng, đóng phiên thanh toán chờ và giảm `used_count` của mã ưu đãi. |
| Hủy đơn đã thanh toán và hoàn tiền (`V26`, `Phase2CancellationRefund`, `TC-F10`) | Đơn đang ở trạng thái `PAID` hoặc `PREPARING`, tổng tiền đã thu `T`, đã trừ tồn `order_ingredient_consumptions`. | Khi khách gửi yêu cầu hủy (`PENDING_REVIEW`), bước chuyển sang `PREPARING`/`COMPLETED` bị chặn. Khi quản trị duyệt với phương án `RESTOCK_INGREDIENTS`, hệ thống cộng trả tồn, đánh dấu `restocked = TRUE`, chuyển đơn sang `CANCELLED` và ghi nhận `refunded_at` khi xác nhận `REFUNDED`. |
| Báo hỏng nguyên liệu có ảnh (`V27`, `Phase3SpoilageEvidence`, `TC-F11`) | Phiếu báo hỏng của nhân viên ở trạng thái `PENDING`, có `evidence_image_url` và `quantity_change < 0`. | Khi quản trị phê duyệt (`APPROVED`), máy chủ khóa nguyên liệu bảo vệ phần đang giữ chỗ, trừ tồn vật lý, lưu `unit_cost_snapshot` tại thời điểm duyệt và ghi sổ `stock_movements` loại `ADJUSTMENT`; khi từ chối (`REJECTED`) bắt buộc có `review_note` và giữ nguyên tồn kho. |
| Đối chiếu Lợi nhuận và Dòng tiền kỳ mẫu (`Bảng 4.7`, `Hình 4.27`, `Hình 4.28`) | Dữ liệu mẫu kỳ `01/01–03/12/2026` gồm `6` đơn đã thanh toán trên PostgreSQL cục bộ. | Doanh thu `116.970.000` đồng, giá vốn và hao hụt `69.463.500` đồng, lương chốt `48.573.078` đồng, chi phí vận hành phát sinh `28.750.000` đồng cho Lợi nhuận ước tính `-29.816.578` đồng; Dòng tiền ghi nhận thực thu `116.970.000` đồng trừ thực chi `114.834.616` đồng cho dòng tiền thuần `2.135.384` đồng. |

*Nhận xét sau bảng:*
Các phép đối chiếu trong Bảng D.1 xác nhận tính khớp giữa thay đổi trạng thái đơn, biến động kho nguyên liệu và số liệu tổng hợp trên báo cáo Lợi nhuận, Dòng tiền.

#### Bảng D.2: Phạm vi, môi trường và kết quả từng lượt kiểm thử

*Đoạn dẫn trước bảng:*
Để phản ánh đúng tiến trình phát triển mã nguồn và phân tách từng lần chạy có nhật ký, Bảng D.2 ghi lại năm lượt kiểm thử từ bản nền `V25` đến mã nguồn hiện tại `V27` và lượt kiểm thử thủ công dự kiến.

*Bảng D.2: Phạm vi, môi trường và kết quả từng lượt kiểm thử*

| Lượt kiểm thử | Phạm vi thực hiện | Môi trường | Kết quả ghi nhận |
| :--- | :--- | :--- | :--- |
| Lượt 1 từ commit `56d96ce` | Bộ `12` lớp kiểm thử Backend JUnit 5 và đóng gói giao diện ban đầu. | Java 21, Maven `3.9.16`, PostgreSQL 17.10, Node.js `24.19`. | `181` ca JUnit đạt `0` lỗi; bản dựng giao diện xử lý `2.959` mô-đun (tệp chính `2.045,50 kB`). |
| Lượt 2 ngày 02–03/12/2026 | Đối chiếu `10` tuyến API công khai/quản trị và số liệu Lợi nhuận, Dòng tiền kỳ mẫu `01/01–03/12/2026`. | Máy chủ Spring Boot `:8080` + PostgreSQL cục bộ + SePay Sandbox. | `10/10` tuyến trả HTTP `200`; số liệu khớp `Hình 4.27` -29.816.578 đồng và `Hình 4.28` 2.135.384 đồng. |
| Lượt 3 ngày 08/12/2026 qua nhật ký Surefire XML | Chạy toàn bộ `17` tệp kiểm thử Backend JUnit 5 sau khi hoàn thiện `V26` và `V27`. | Java 21, Maven `3.9.16`, PostgreSQL 17.10, phản hồi Gemini và IPN giả lập. | `207/207` ca JUnit đạt, `0` thất bại, `0` lỗi, `0` bỏ qua trong 55,100 giây. |
| Lượt 4 ngày 09/12/2026 | Chạy bộ kiểm thử giao diện Vitest, 6 tệp và biên dịch đóng gói `npm run build`. | Vitest `5.1.2`, React Testing Library `16.3.3`, jsdom `29.1.1`, Vite `6.3.5`. | `36/36` ca Vitest đạt trong 41,45 giây; `tsc -b && vite build` thành công qua `2.960` mô-đun, gói chính giảm còn `503,95 kB` (`147,58 kB` gzip). |
| Lượt 5 `[DỰ KIẾN]` | Thực thi chạy tay `11` ca chức năng, `5` ca bảo mật và `6` khung nhìn giao diện. | PostgreSQL 17.10 + trình duyệt ở các độ rộng `320 px` đến `1440 px`. | `CHƯA KIỂM CHỨNG`: cần lưu biên bản và ảnh chụp màn hình vào hồ sơ nghiệm thu. |

*Nhận xét sau bảng:*
Bảng D.2 cho thấy rõ sự tiến triển của hệ thống kiểm thử qua từng mốc cập nhật (`181` ca -> `207` ca Backend, bổ sung `36` ca Frontend, tách gói giao diện giảm kích thước gói chính) và phần việc kiểm thử thủ công còn phải hoàn tất trước nghiệm thu cuối cùng.

---

## Phần 3. Danh mục chú thích và thuyết minh 74 hình ảnh (Chương 3 và Chương 4)

### 3.1. Bộ 46 sơ đồ thiết kế Chương 3 (`Hình 3.1` đến `Hình 3.46`)

#### Hình 3.1 (`kien_truc_tong_quan.png`)
- **Chú thích dưới hình:** *Hình 3.1. Kiến trúc tổng thể hệ thống BanquetHub theo mô hình đơn khối mô-đun*
- **Nội dung thuyết minh:** Giao diện React SPA triển khai trên Vercel trao đổi dữ liệu qua HTTPS REST JSON kèm mã JWT với máy chủ Spring Boot trên Railway. Máy chủ quản lý 18 mô-đun nghiệp vụ, đọc ghi cơ sở dữ liệu PostgreSQL 17 (41 bảng qua Flyway V1–V27), lưu tệp minh chứng tại /uploads và kết nối có kiểm soát tới SePay Sandbox, Google Gemini API cùng máy chủ SMTP.

#### Hình 3.2 (`image3.png`)
- **Chú thích dưới hình:** *Hình 3.2. Thành phần xử lý và chiều phụ thuộc giữa các tầng phía máy chủ*
- **Nội dung thuyết minh:** Yêu cầu từ trình duyệt đi qua bộ lọc CORS và xác thực JWT của Spring Security trước khi vào Controller kiểm tra định dạng DTO. Tầng Service giữ ranh giới giao dịch, khóa dữ liệu và gọi tầng truy xuất dữ liệu (JPA hoặc JdbcTemplate) cùng các dịch vụ ngoài.

#### Hình 3.3 (`image4.png`)
- **Chú thích dưới hình:** *Hình 3.3. Tổ chức 18 mô-đun nghiệp vụ và gói dùng chung trong mã nguồn máy chủ*
- **Nội dung thuyết minh:** Mã nguồn chia theo từng miền trách nhiệm gồm nhóm tài khoản và thực đơn, nhóm đặt tiệc và giữ kho, nhóm thanh toán và thông báo, cùng nhóm nhân sự, tiền lương và báo cáo; toàn bộ dùng chung cấu hình bảo mật, xử lý ngoại lệ và lưu tệp trong gói common.

#### Hình 3.4 (`kien_truc_trien_khai.png`)
- **Chú thích dưới hình:** *Hình 3.4. Mô hình phát triển cục bộ và triển khai đám mây trên Vercel và Railway*
- **Nội dung thuyết minh:** Ở môi trường cục bộ, Vite cổng 5173 chuyển tiếp /api và /uploads về Spring Boot (:8080) kết nối PostgreSQL cổng 5433 để chạy kiểm thử. Khi triển khai đám mây, Vercel phân phối gói tĩnh React SPA và trỏ VITE_API_BASE_URL sang container Spring Boot trên Railway kết nối Railway PostgreSQL 17, nhận trực tiếp webhook IPN từ SePay qua HTTPS.

#### Hình 3.5 (`proc_12_ai_menu_recommendation.png`)
- **Chú thích dưới hình:** *Hình 3.5. Quy trình gợi ý thực đơn AI, kiểm chứng giá bán, tồn kho và dự phòng quy tắc*
- **Nội dung thuyết minh:** Máy chủ loại trước các món chứa nguyên liệu khách kiêng hoặc dị ứng, che email và số điện thoại rồi mới gọi Gemini dưới giới hạn 10 luồng đồng thời. Kết quả JSON trả về được tính lại theo đơn giá bảng dishes và tồn khả dụng thực tế; nếu mô hình ngoài lỗi hoặc vượt ngân sách, bộ phối theo quy tắc tự động thay thế.

#### Hình 3.6 (`image7.png`)
- **Chú thích dưới hình:** *Hình 3.6. Sơ đồ ngữ cảnh tương tác giữa BanquetHub với người dùng và dịch vụ ngoài*
- **Nội dung thuyết minh:** Bốn nhóm người dùng gồm khách truy cập, khách hàng, nhân viên và quản trị viên tương tác với hệ thống theo quyền được cấp; bốn dịch vụ ngoài gồm SePay Sandbox, Gemini, SMTP và dịch vụ bản đồ trao đổi thông tin qua các điểm kết nối riêng.

#### Hình 3.7 (`uc_overview.png`)
- **Chú thích dưới hình:** *Hình 3.7. Sơ đồ use case tổng quát của hệ thống BanquetHub*
- **Nội dung thuyết minh:** Các chức năng đặt bên trong ranh giới hệ thống phân tách theo bốn tác nhân con người ở bên trái và các hệ thống tích hợp thanh toán, trí tuệ nhân tạo, thư điện tử ở bên phải.

#### Hình 3.8 (`uc_customer.png`)
- **Chú thích dưới hình:** *Hình 3.8. Sơ đồ use case khu vực khách hàng*
- **Nội dung thuyết minh:** Khách truy cập xem được món ăn, thực đơn mẫu và dự toán; sau khi đăng ký xác thực OTP và đăng nhập, khách hàng tự phối và lưu thực đơn, nhận gợi ý AI, đặt tiệc giữ nguyên liệu 15 phút, thanh toán qua SePay và gửi yêu cầu hủy đơn khi cần.

#### Hình 3.9 (`uc_employee.png`)
- **Chú thích dưới hình:** *Hình 3.9. Sơ đồ use case cổng nhân viên vận hành*
- **Nội dung thuyết minh:** Nhân viên xem lịch các đơn đã thu tiền và định lượng nguyên liệu, cập nhật tiến độ chế biến tuần tự, lập phiếu yêu cầu xuất kho kèm xác nhận thực nhận, gửi phiếu báo hỏng có ảnh minh chứng và tra cứu ngày công, phiếu lương của chính mình.

#### Hình 3.10 (`uc_admin.png`)
- **Chú thích dưới hình:** *Hình 3.10. Sơ đồ use case khu vực quản trị viên*
- **Nội dung thuyết minh:** Quản trị viên thiết lập danh mục món, công thức BOM, lịch phục vụ và mã ưu đãi; quản lý phiếu nhập, xuất kho nhiều đợt, duyệt báo hỏng, đối soát SePay, duyệt hủy hoàn tiền, chấm công, chốt kỳ lương và xem báo cáo tài chính.

#### Hình 3.11 (`class_01_catalog.png`)
- **Chú thích dưới hình:** *Hình 3.11. Biểu đồ lớp quản lý danh mục, món ăn, định mức và thực đơn*
- **Nội dung thuyết minh:** Mỗi món ăn (Dish) thuộc một danh mục (DishCategory) và liên kết với nguyên liệu (Ingredient) qua bảng định mức một phần ăn (RecipeItem). Các gói thực đơn mẫu (Menu) và thực đơn lưu riêng của khách (CustomerSavedMenu) tham chiếu trực tiếp tới món ăn đang phục vụ.

#### Hình 3.12 (`class_02_inventory.png`)
- **Chú thích dưới hình:** *Hình 3.12. Biểu đồ lớp quản lý kho, phiếu nhập, báo hỏng và sổ biến động*
- **Nội dung thuyết minh:** Phiếu nhập đã xác nhận (StockReceipt) cộng tồn và tính lại giá vốn bình quân trên Ingredient, đi kèm chứng từ trả nhà cung cấp (SupplierPayment). Mọi thay đổi từ nhập hàng, xuất kho hay duyệt báo hỏng có ảnh (StockAdjustment) đều ghi dòng lịch sử vào StockMovement.

#### Hình 3.13 (`class_03_orders.png`)
- **Chú thích dưới hình:** *Hình 3.13. Biểu đồ lớp đơn đặt tiệc, giữ chỗ nguyên liệu 15 phút và yêu cầu hủy*
- **Nội dung thuyết minh:** Lớp Order giữ vai trò trung tâm, lưu mã chống gửi lặp, tách trạng thái phục vụ với trạng thái tiền, lưu bản chụp giá món trong OrderItem, gắn tối đa một phiếu giữ kho 15 phút (StockReservation) và kiểm soát tối đa một yêu cầu hủy đang mở (OrderCancellationRequest).

#### Hình 3.14 (`class_04_payments.png`)
- **Chú thích dưới hình:** *Hình 3.14. Biểu đồ lớp giao dịch thanh toán SePay, hoàn tiền và hàng đợi email*
- **Nội dung thuyết minh:** PaymentTransaction lưu mã tham chiếu phiên SePay và mã giao dịch cổng xác nhận kèm nhật ký PaymentNotificationLog. EmailOutbox liên kết với cả Order và OrderCancellationRequest để gửi thư xác nhận đơn, từ chối hủy hoặc xác nhận hoàn tiền.

#### Hình 3.15 (`class_05_payroll.png`)
- **Chú thích dưới hình:** *Hình 3.15. Biểu đồ lớp quản lý nhân sự, chấm công, kỳ lương và chi trả*
- **Nội dung thuyết minh:** Hồ sơ Employee nối với bảng công ngày Attendance và phiếu lương tháng Payroll thuộc kỳ PayrollPeriod. Các khoản cộng trừ lưu vết sửa đổi trong PayrollAdjustmentAudit, còn khoản giải ngân thực tế ghi tại SalaryPayment.

#### Hình 3.16 (`class_06_stock_exports.png`)
- **Chú thích dưới hình:** *Hình 3.16. Biểu đồ lớp tiêu hao định mức đơn tiệc và xuất kho theo nhiều đợt*
- **Nội dung thuyết minh:** OrderIngredientConsumption ghi nhận lượng nguyên liệu trừ tự động theo công thức BOM khi đơn thanh toán thành công và cờ hoàn kho restocked khi hủy đơn; StockExportRequest và StockExportBatch phục vụ cấp phát vật tư vận hành qua nhiều đợt bàn giao.

#### Hình 3.17 (`proc_14_menu_builder_preview.png`)
- **Chú thích dưới hình:** *Hình 3.17. Quy trình tự phối thực đơn và kiểm tra tồn khả dụng không khóa kho*
- **Nội dung thuyết minh:** Khi khách thêm món hoặc đổi số bàn, giao diện lưu tạm vào sessionStorage (loại bỏ và báo tên món nếu món vừa bị quản trị ẩn) rồi gọi API xem trước để cộng gộp định lượng so sánh với tồn khả dụng mà chưa tạo bản ghi giữ chỗ.

#### Hình 3.18 (`seq_02_goi_y_thuc_don_ai.png`)
- **Chú thích dưới hình:** *Hình 3.18. Biểu đồ tuần tự gợi ý thực đơn AI và kiểm chứng phương án*
- **Nội dung thuyết minh:** Trình tự trao đổi từ lúc khách gửi ngân sách, số bàn và từ khóa dị ứng đến bước máy chủ lọc tập món mở bán, gọi Gemini nhận JSON có cấu trúc và hậu kiểm lại tổng tiền cùng lượng nguyên liệu khả dụng.

#### Hình 3.19 (`proc_01_order_creation.png`)
- **Chú thích dưới hình:** *Hình 3.19. Quy trình tạo đơn đặt tiệc, kiểm tra sức chứa và khóa giữ nguyên liệu 15 phút*
- **Nội dung thuyết minh:** Máy chủ đồng bộ khóa chống gửi lặp hai tầng, kiểm tra giới hạn đơn theo ngày và ca trong cấu hình lịch, khóa các dòng nguyên liệu theo mã tăng dần để lập phiếu giữ chỗ 15 phút và chụp đơn giá món trong cùng một giao dịch.

#### Hình 3.20 (`proc_02_sepay_payment_ipn.png`)
- **Chú thích dưới hình:** *Hình 3.20. Quy trình thanh toán SePay Sandbox và xử lý thông báo IPN*
- **Nội dung thuyết minh:** Luồng chuyển hướng trình duyệt chỉ đọc trạng thái theo mã tham chiếu để hiển thị. Việc trừ tồn vật lý, lưu giá vốn tiêu hao vào order_ingredient_consumptions và xếp hàng email chỉ thực hiện khi máy chủ xác thực đúng thông báo IPN có khóa X-Secret-Key.

#### Hình 3.21 (`state_01_order_lifecycle.png`)
- **Chú thích dưới hình:** *Hình 3.21. Sơ đồ trạng thái vòng đời đơn đặt tiệc, thanh toán và hủy hoàn tiền*
- **Nội dung thuyết minh:** Đơn đi từ Chờ thanh toán sang Đã thanh toán, Đang chuẩn bị và Hoàn thành, hoặc rẽ sang Quá hạn, Đã hủy và Cần đối soát. Khi đơn đã thu tiền có yêu cầu hủy chờ duyệt, nhánh chuyển bước chế biến tạm khóa cho tới khi quản trị viên xử lý xong yêu cầu.

#### Hình 3.22 (`proc_04_order_cancellation_refund.png`)
- **Chú thích dưới hình:** *Hình 3.22. Quy trình tiếp nhận yêu cầu hủy đơn trước và sau thanh toán*
- **Nội dung thuyết minh:** Nếu đơn đang chờ thanh toán và chưa thu tiền trên cổng, hệ thống hủy ngay và giải phóng giữ kho. Nếu đơn đã thanh toán, hệ thống tạo yêu cầu chờ duyệt để quản trị viên chọn hoàn nguyên liệu về kho (kèm tính lại giá vốn bình quân) hoặc giữ chi phí tiêu hao trước khi ghi nhận hoàn tiền.

#### Hình 3.23 (`proc_05_reservation_expiry.png`)
- **Chú thích dưới hình:** *Hình 3.23. Quy trình quét định kỳ giải phóng lượng nguyên liệu giữ chỗ quá hạn*
- **Nội dung thuyết minh:** Mỗi 60 giây, tác vụ nền tìm các đơn chờ thanh toán đã quá mốc payment_expires_at, khóa bản ghi đơn để tránh xung đột với IPN vừa tới, chuyển đơn sang EXPIRED, đóng phiếu giữ kho và hoàn lại lượt dùng mã giảm giá.

#### Hình 3.24 (`proc_03_order_fulfillment.png`)
- **Chú thích dưới hình:** *Hình 3.24. Quy trình tiếp nhận đơn đã thanh toán và cập nhật tiến độ phục vụ*
- **Nội dung thuyết minh:** Nhân viên bếp chỉ nhận các đơn đã thu tiền và chuyển tuần tự sang PREPARING rồi COMPLETED; hệ thống chặn thao tác nhảy bước, lùi bước hoặc chuyển bước trên đơn đang chờ xét duyệt hủy.

#### Hình 3.25 (`fig_3_18_combined.png`)
- **Chú thích dưới hình:** *Hình 3.25. Quy trình xuất kho theo nhiều đợt và xác nhận giao nhận giữa kho với bếp*
- **Nội dung thuyết minh:** Nhân viên lập phiếu yêu cầu xuất kho; thủ kho kiểm tra tồn vật lý dưới khóa dòng để xuất từng đợt và chốt xuất đủ hoặc xuất thiếu có lý do, sau đó nhân viên đối chiếu xác nhận lượng thực nhận.

#### Hình 3.26 (`proc_21_spoilage_evidence.png`)
- **Chú thích dưới hình:** *Hình 3.26. Quy trình ghi nhận nguyên liệu hư hỏng có ảnh minh chứng và phê duyệt trừ kho*
- **Nội dung thuyết minh:** Phiếu báo hỏng do nhân viên gửi bắt buộc đính kèm ảnh chụp minh chứng và nằm ở trạng thái PENDING chưa trừ tồn. Khi quản trị viên duyệt, máy chủ kiểm tra không lẹm vào phần đang giữ chỗ, trừ tồn vật lý và chốt unit_cost_snapshot tại thời điểm duyệt.

#### Hình 3.27 (`proc_13_dish_bom_management.png`)
- **Chú thích dưới hình:** *Hình 3.27. Quy trình quản lý món ăn, định mức nguyên liệu và ẩn thực đơn mẫu liên quan*
- **Nội dung thuyết minh:** Món mở bán phải có giá từ 1.000 đồng và ít nhất một nguyên liệu định lượng dương; khi quản trị viên chuyển món sang trạng thái ẩn, các gói thực đơn mẫu chứa món đó được ẩn theo.

#### Hình 3.28 (`proc_08_stock_receipt.png`)
- **Chú thích dưới hình:** *Hình 3.28. Quy trình xác nhận phiếu nhập kho và cập nhật giá vốn bình quân gia quyền*
- **Nội dung thuyết minh:** Phiếu nhập nháp chưa làm đổi số tồn; khi xác nhận chuyển sang CONFIRMED, hệ thống khóa nguyên liệu để cộng lượng nhập, tính lại đơn giá bình quân làm tròn 4 chữ số thập phân và ghi sổ biến động kho.

#### Hình 3.29 (`proc_09_stock_receipt_cancel.png`)
- **Chú thích dưới hình:** *Hình 3.29. Quy trình hủy phiếu nhập đã xác nhận và ghi nhận thanh toán nhà cung cấp*
- **Nội dung thuyết minh:** Thanh toán nhà cung cấp yêu cầu chi trả đủ 100% giá trị phiếu nhập trong một lần. Trường hợp hủy phiếu nhập đã xác nhận phải có lý do, ảnh chứng từ và kiểm tra lượng tồn hiện có đủ để hoàn trừ.

#### Hình 3.30 (`state_02_payment_and_receipt.png`)
- **Chú thích dưới hình:** *Hình 3.30. Sơ đồ trạng thái giao dịch thanh toán SePay và phiếu nhập kho*
- **Nội dung thuyết minh:** Đối chiếu vòng đời phiên giao dịch SePay (PENDING, SUCCESS, FAILED, REVIEW_REQUIRED, REVIEW_CLOSED) với vòng đời phiếu nhập kho (DRAFT, CONFIRMED, CANCELLED) và trạng thái chi trả nhà cung cấp.

#### Hình 3.31 (`proc_06_sepay_reconciliation.png`)
- **Chú thích dưới hình:** *Hình 3.31. Quy trình truy vấn cổng SePay và xử lý ngoại lệ cần đối soát*
- **Nội dung thuyết minh:** Với các giao dịch IPN đến muộn khi thiếu tồn hoặc bị cổng báo hủy đảo, quản trị viên truy vấn lại trạng thái từ SePay (giới hạn 30 giây mỗi lượt) rồi quyết định kết toán lại đơn khi đủ kho hoặc đóng đối soát kèm mã chứng từ.

#### Hình 3.32 (`proc_07_email_outbox.png`)
- **Chú thích dưới hình:** *Hình 3.32. Quy trình gửi email từ hàng đợi và khôi phục thư lỗi SMTP*
- **Nội dung thuyết minh:** Bản ghi thư tạo trong bảng email_outbox cùng giao dịch nghiệp vụ được tiến trình nền lấy gửi qua SMTP và thử lại tối đa 5 lần nếu lỗi mạng; thư vượt số lần thử chuyển sang FAILED để quản trị viên bấm gửi lại khi cần.

#### Hình 3.33 (`proc_15_payroll_period.png`)
- **Chú thích dưới hình:** *Hình 3.33. Quy trình tính toán, chốt cố định kỳ lương và ghi nhận chi trả*
- **Nội dung thuyết minh:** Quản trị viên xem trước bảng lương để nhận mã kiểm tra previewHash. Lúc bấm chốt kỳ, máy chủ tính lại mã băm nhằm bảo đảm ngày công và khoản điều chỉnh không bị đổi xen giữa, kiểm tra không có thực lĩnh âm rồi mới đóng băng các phiếu lương.

#### Hình 3.34 (`seq_15_tra_cuu_phieu_luong_ca_nhan.png`)
- **Chú thích dưới hình:** *Hình 3.34. Biểu đồ tuần tự tra cứu phiếu lương cá nhân của nhân viên*
- **Nội dung thuyết minh:** Máy chủ lấy tài khoản từ JWT để tìm hồ sơ nhân viên liên kết, chỉ trả danh sách các kỳ lương đã chốt (FINALIZED hoặc CLOSED) của đúng nhân viên đó và ẩn các kỳ đang soạn nháp.

#### Hình 3.35 (`state_03_export_payroll_email.png`)
- **Chú thích dưới hình:** *Hình 3.35. Sơ đồ trạng thái phiếu xuất kho nhiều đợt, kỳ lương và hàng đợi email*
- **Nội dung thuyết minh:** Tổng hợp các bước chuyển trạng thái hợp lệ của phiếu yêu cầu xuất kho (gồm cả trạng thái CANCELLED khi đơn tiệc hủy giữa chừng), kỳ lương tháng và bản ghi thư trong hàng đợi.

#### Hình 3.36 (`proc_16_financial_reports.png`)
- **Chú thích dưới hình:** *Hình 3.36. Quy trình tổng hợp báo cáo tài chính quản trị và xuất tệp CSV*
- **Nội dung thuyết minh:** Máy chủ kiểm tra khoảng ngày lọc rồi chạy các truy vấn tổng hợp qua JdbcTemplate cho năm báo cáo; khi xuất CSV, hệ thống ghi thêm ký tự UTF-8 BOM ở đầu tệp để mở đúng dấu tiếng Việt trên Excel.

#### Hình 3.37 (`luoc_do_csdl_ngang.png`)
- **Chú thích dưới hình:** *Hình 3.37. Lược đồ tổng quan 41 bảng cơ sở dữ liệu quan hệ của BanquetHub*
- **Nội dung thuyết minh:** Toàn bộ 41 bảng ứng dụng sau bản di trú V27 đặt quanh bảng trung tâm orders; mỗi khung liệt kê tên cột, kiểu dữ liệu, ký hiệu khóa chính PK, khóa ngoại FK và dấu hỏi cho cột có thể để trống.

#### Hình 3.38 (`image30.png`)
- **Chú thích dưới hình:** *Hình 3.38. Lược đồ ERD nhóm tài khoản, danh mục món ăn và cấu hình lịch phục vụ*
- **Nội dung thuyết minh:** Sáu bảng nền tảng gồm users, dish_categories, dishes, ingredients, bảng nối định mức recipe_items và bảng cấu hình một dòng catering_booking_settings (id = 1).

#### Hình 3.39 (`image31.png`)
- **Chú thích dưới hình:** *Hình 3.39. Lược đồ ERD nhóm kho nguyên liệu, nhà cung cấp và thanh toán phiếu nhập*
- **Nội dung thuyết minh:** Sáu bảng theo dõi hồ sơ suppliers, phiếu nhập stock_receipts, dòng hàng nhập, chứng từ trả tiền supplier_payments, sổ kho stock_movements và bảng kiểm kê/báo hỏng stock_adjustments.

#### Hình 3.40 (`image32.png`)
- **Chú thích dưới hình:** *Hình 3.40. Lược đồ ERD nhóm thực đơn, đặt tiệc, giữ chỗ kho và mã ưu đãi*
- **Nội dung thuyết minh:** Mười một bảng quản lý gói thực đơn mẫu, thực đơn lưu cá nhân, đơn tiệc orders, chi tiết món chụp giá order_items, lịch sử trạng thái, giữ chỗ kho 15 phút và lượt áp dụng mã giảm giá.

#### Hình 3.41 (`image33.png`)
- **Chú thích dưới hình:** *Hình 3.41. Lược đồ ERD nhóm thanh toán, yêu cầu hủy, tiêu hao, email và gợi ý AI*
- **Nội dung thuyết minh:** Sáu bảng xử lý sau tạo đơn gồm payment_transactions, nhật ký IPN, tiêu hao nguyên liệu order_ingredient_consumptions, yêu cầu hủy hoàn tiền order_cancellation_requests, hàng đợi email_outbox và đếm lượt gọi AI.

#### Hình 3.42 (`image34.png`)
- **Chú thích dưới hình:** *Hình 3.42. Lược đồ ERD nhóm nhân sự, chấm công, tiền lương và chi phí vận hành*
- **Nội dung thuyết minh:** Tám bảng quản lý nhân viên, công nhật (ràng buộc duy nhất theo nhân viên và ngày làm việc), kỳ lương, điều chỉnh kèm kiểm toán, phiếu lương cố định, giải ngân lương và chi phí vận hành.

#### Hình 3.43 (`image35.png`)
- **Chú thích dưới hình:** *Hình 3.43. Lược đồ ERD nhóm phiếu yêu cầu xuất kho và các đợt bàn giao thực tế*
- **Nội dung thuyết minh:** Bốn bảng tách riêng lượng nguyên liệu bếp đề nghị trên stock_export_request_items với lượng thủ kho thực xuất qua từng đợt trên stock_export_batch_items.

#### Hình 3.44 (`ui_01_so_do_dieu_huong.png`)
- **Chú thích dưới hình:** *Hình 3.44. Sơ đồ điều hướng và phân vùng bảo vệ tuyến giao diện theo vai trò*
- **Nội dung thuyết minh:** Cấu trúc phân nhánh trong AppRouter.tsx tách khu vực khách xem công khai, khu vực tài khoản khách hàng, cổng đăng nhập nội bộ dẫn sang khu vực nhân viên và khu vực quản trị viên.

#### Hình 3.45 (`ui_02_bo_cuc_phoi_thuc_don_va_dat_tiec.png`)
- **Chú thích dưới hình:** *Hình 3.45. Bố cục thiết kế màn hình tự phối thực đơn và xác nhận đặt tiệc*
- **Nội dung thuyết minh:** Bố cục khung dây kết hợp vùng lọc chọn món bên trái với thẻ tóm tắt dự toán, cảnh báo nguyên liệu thiếu bên phải và biểu mẫu xác nhận ngày ca, địa điểm, tổng tiền máy chủ tính ở bước đặt tiệc.

#### Hình 3.46 (`ui_03_bo_cuc_quan_tri_kho.png`)
- **Chú thích dưới hình:** *Hình 3.46. Bố cục thiết kế màn hình quản trị kho nguyên liệu và giá vốn*
- **Nội dung thuyết minh:** Bố cục khu vực quản trị gồm thanh điều hướng dọc bên trái, bốn thẻ chỉ số tồn kho phía trên và bảng tra cứu nguyên liệu, ngưỡng cảnh báo, giá vốn bình quân cùng thao tác điều chỉnh tồn ở trung tâm.

---

### 3.2. Bộ 28 ảnh giao diện triển khai Chương 4 (`Hình 4.1` đến `Hình 4.28`)

*(Ghi chú dữ liệu mẫu: các giao dịch thanh toán thực hiện trên SePay Sandbox; ngày trên giao diện tài chính hiển thị dạng tháng/ngày/năm, ví dụ `12/03/2026` tương ứng ngày `03/12/2026`).*

#### Hình 4.1
- **Chú thích dưới hình:** *Hình 4.1. Giao diện trang chủ hệ thống BanquetHub*
- **Nội dung thuyết minh:** Màn hình mở đầu giới thiệu dịch vụ đặt tiệc lưu động và thanh điều hướng dẫn vào danh mục món ăn, gói thực đơn mẫu, tự phối thực đơn và trợ lý gợi ý AI.

#### Hình 4.2
- **Chú thích dưới hình:** *Hình 4.2. Giao diện đăng nhập và hai bước khôi phục mật khẩu qua OTP email*
- **Nội dung thuyết minh:** Cổng đăng nhập khách hàng kèm luồng nhập email nhận mã OTP 6 chữ số có hạn 15 phút để đặt lại mật khẩu mới.

#### Hình 4.3
- **Chú thích dưới hình:** *Hình 4.3. Giao diện đăng ký tài khoản mới và kiểm tra độ mạnh mật khẩu*
- **Nội dung thuyết minh:** Biểu mẫu đăng ký đánh giá trực tiếp các điều kiện độ dài và ký tự mật khẩu ngay khi gõ trước khi gửi yêu cầu tạo tài khoản chờ kích hoạt OTP.

#### Hình 4.4
- **Chú thích dưới hình:** *Hình 4.4. Giao diện hồ sơ cá nhân và đổi mật khẩu tài khoản khách hàng*
- **Nội dung thuyết minh:** Khách hàng cập nhật họ tên, số điện thoại liên hệ và mật khẩu, trong khi trường email đăng nhập được giữ cố định chỉ đọc.

#### Hình 4.5
- **Chú thích dưới hình:** *Hình 4.5. Giao diện chi tiết đơn tiệc và thanh tiến độ phục vụ bốn giai đoạn*
- **Nội dung thuyết minh:** Trang tra cứu đơn hiển thị bốn chặng phục vụ, lịch sử mốc thời gian, nút tải hợp đồng PDF, nút đặt lại thực đơn cũ và thao tác hủy đơn hoặc gửi yêu cầu hoàn tiền.

#### Hình 4.6
- **Chú thích dưới hình:** *Hình 4.6. Giao diện chi tiết món tiệc và bảng định lượng nguyên liệu theo quy mô bàn*
- **Nội dung thuyết minh:** Hiển thị đơn giá món ăn cùng bảng thành phần nguyên liệu tự động nhân quy đổi khi khách thay đổi số bàn xem thử.

#### Hình 4.7
- **Chú thích dưới hình:** *Hình 4.7. Giao diện danh mục thực đơn mẫu định sẵn theo bàn 10 khách*
- **Nội dung thuyết minh:** Các thẻ gói thực đơn trình bày danh sách món cấu thành và mức giá trọn gói theo bàn 10 khách để khách chọn đặt ngay hoặc mở sang trang tùy chỉnh.

#### Hình 4.8
- **Chú thích dưới hình:** *Hình 4.8. Giao diện tự phối thực đơn Menu Builder tính dự toán và kiểm tra tồn kho*
- **Nội dung thuyết minh:** Khách chọn món theo từng nhóm và đổi số bàn để xem ngay tổng tiền dự kiến cùng cảnh báo nguyên liệu vượt tồn khả dụng mà chưa khóa kho.

#### Hình 4.9
- **Chú thích dưới hình:** *Hình 4.9. Giao diện trợ lý AI gợi ý thực đơn tiệc và bộ lọc nguyên liệu dị ứng*
- **Nội dung thuyết minh:** Biểu mẫu tiếp nhận loại sự kiện, số bàn, ngân sách và từ khóa thực phẩm cần tránh; yêu cầu đăng nhập tài khoản khách để kiểm soát hạn mức gọi theo giờ.

#### Hình 4.10
- **Chú thích dưới hình:** *Hình 4.10. Giao diện cửa sổ trò chuyện tư vấn dịch vụ đặt tiệc trực tuyến*
- **Nội dung thuyết minh:** Hộp thoại góc màn hình hỗ trợ khách vãng lai hỏi quy định nhận tiệc và gợi ý món đang còn nguyên liệu theo số bàn nêu trong câu hỏi.

#### Hình 4.11
- **Chú thích dưới hình:** *Hình 4.11. Giao diện xác nhận thông tin người đặt, địa điểm, tóm tắt đơn tiệc và mã ưu đãi*
- **Nội dung thuyết minh:** Minh họa đơn tiệc 6 bàn gồm thông tin liên hệ, ngày giờ phục vụ, bản đồ OpenLayers chọn tọa độ ở cột trái và danh sách món, ô mã giảm giá ở cột phải.

#### Hình 4.12
- **Chú thích dưới hình:** *Hình 4.12. Trạng thái đếm ngược giữ kho 15 phút và kết quả thanh toán trên SePay Sandbox*
- **Nội dung thuyết minh:** Ảnh trái hiển thị đồng hồ đếm ngược 15 phút giữ nguyên liệu của đơn chờ thanh toán; ảnh phải hiển thị kết quả giao dịch đọc qua mã tham chiếu sau khi quay về từ SePay Sandbox.

#### Hình 4.13
- **Chú thích dưới hình:** *Hình 4.13. Giao diện lịch đặt tiệc và điều phối chế biến của nhân viên*
- **Nội dung thuyết minh:** Danh sách các đơn đã thanh toán sắp theo ngày tổ chức kèm định lượng nguyên liệu bếp và nút chuyển bước sang Đang chuẩn bị hoặc Hoàn thành.

#### Hình 4.14
- **Chú thích dưới hình:** *Hình 4.14. Giao diện nhân viên tra cứu lịch sử chấm công theo từng ngày trong tháng*
- **Nội dung thuyết minh:** Lịch công cá nhân hiển thị các ngày đủ công, nửa công hoặc nghỉ trong tháng ở chế độ chỉ đọc.

#### Hình 4.15
- **Chú thích dưới hình:** *Hình 4.15. Giao diện tra cứu phiếu lương cá nhân và trạng thái chi trả*
- **Nội dung thuyết minh:** Hiển thị các phiếu lương thuộc kỳ đã chốt của nhân viên đang đăng nhập cùng chi tiết phụ cấp, khấu trừ và trạng thái giải ngân.

#### Hình 4.16
- **Chú thích dưới hình:** *Hình 4.16. Giao diện tổng quan vận hành đơn tiệc và cảnh báo đối soát*
- **Nội dung thuyết minh:** Tổng hợp nhanh số đơn chờ thanh toán, đơn cần chuẩn bị, giao dịch SePay cần đối soát và thư lỗi trong hàng đợi để quản trị viên mở xử lý ngay.

#### Hình 4.17
- **Chú thích dưới hình:** *Hình 4.17. Bảng điều khiển kinh doanh và biểu đồ cơ cấu chi phí trên dữ liệu mẫu*
- **Nội dung thuyết minh:** Hiển thị xu hướng doanh thu theo ngày và biểu đồ vành khuyên cơ cấu ba khoản chi phí gồm nguyên liệu, tiền lương và chi phí vận hành với nhãn chú giải tương ứng.

#### Hình 4.18
- **Chú thích dưới hình:** *Hình 4.18. Giao diện quản lý danh mục món ăn và công thức định lượng phía quản trị*
- **Nội dung thuyết minh:** Bảng tra cứu món ăn kèm trạng thái mở bán hoặc tạm ẩn và hộp thoại chỉnh sửa định mức nguyên liệu cho một phần ăn.

#### Hình 4.19
- **Chú thích dưới hình:** *Hình 4.19. Giao diện tổng quan kho nguyên liệu, giá vốn và biến động nhập xuất gần đây*
- **Nội dung thuyết minh:** Thống kê tổng giá trị tồn kho tính theo đơn giá bình quân hiện hành, cảnh báo mặt hàng dưới ngưỡng tối thiểu và các dòng biến động kho mới nhất.

#### Hình 4.20
- **Chú thích dưới hình:** *Hình 4.20. Giao diện quản lý danh sách phiếu nhập kho từ nhà cung cấp*
- **Nội dung thuyết minh:** Phân biệt phiếu nháp, phiếu đã xác nhận cộng tồn và phiếu đã hủy kèm trạng thái thanh toán nhà cung cấp và nút tải phiếu PDF.

#### Hình 4.21
- **Chú thích dưới hình:** *Hình 4.21. Giao diện theo dõi tồn vật lý, lượng đang giữ và tồn khả dụng theo nguyên liệu*
- **Nội dung thuyết minh:** Đặt ba cột tồn vật lý, lượng đang giữ của các đơn chờ thanh toán và lượng còn khả dụng cạnh nhau, tích hợp khu vực duyệt phiếu báo hỏng có ảnh.

#### Hình 4.22
- **Chú thích dưới hình:** *Hình 4.22. Giao diện quản lý danh sách đơn đặt tiệc phía quản trị viên*
- **Nội dung thuyết minh:** Hỗ trợ lọc đơn theo trạng thái phục vụ, trạng thái thanh toán hoặc đơn đang có yêu cầu hủy chờ xét duyệt hoàn tiền.

#### Hình 4.23
- **Chú thích dưới hình:** *Hình 4.23. Giao diện danh sách giao dịch SePay Sandbox cùng các tab đối soát và hàng đợi email*
- **Nội dung thuyết minh:** Theo dõi mã tham chiếu giao dịch, mở tab truy vấn xử lý các khoản Cần đối soát và tab gửi lại những email gặp lỗi kết nối SMTP.

#### Hình 4.24
- **Chú thích dưới hình:** *Hình 4.24. Giao diện bảng chấm công hàng ngày dạng ma trận theo tháng*
- **Nội dung thuyết minh:** Bảng nhập công theo từng nhân viên và từng ngày trong tháng với ký hiệu P, H, A; tự động khóa sửa khi kỳ lương tháng đó đã chốt.

#### Hình 4.25
- **Chú thích dưới hình:** *Hình 4.25. Giao diện bảng lương nhân viên đã chốt và trạng thái chi trả*
- **Nội dung thuyết minh:** Trên kỳ dữ liệu mẫu, tổng thực lĩnh đã chốt là 48.573.078 đồng, trong đó đã chi 40.884.616 đồng và còn phải trả 7.688.462 đồng.

#### Hình 4.26
- **Chú thích dưới hình:** *Hình 4.26. Giao diện quản lý chi phí vận hành phát sinh, đã chi và còn phải trả*
- **Nội dung thuyết minh:** Ghi nhận các khoản điện nước, mặt bằng, vệ sinh trên kỳ mẫu với tổng phát sinh 28.750.000 đồng, đã thanh toán 26.950.000 đồng và còn nợ 1.800.000 đồng.

#### Hình 4.27
- **Chú thích dưới hình:** *Hình 4.27. Giao diện báo cáo Lợi nhuận ước tính và biểu đồ phân tích theo tháng*
- **Nội dung thuyết minh:** Đối chiếu trên kỳ mẫu 01/01–03/12/2026: doanh thu 116.970.000 đồng trừ giá vốn và hao hụt 69.463.500 đồng, lương chốt 48.573.078 đồng, chi phí vận hành 28.750.000 đồng, cho lợi nhuận ước tính -29.816.578 đồng.

#### Hình 4.28
- **Chú thích dưới hình:** *Hình 4.28. Giao diện báo cáo Dòng tiền thu, chi, dòng tiền thuần và công nợ*
- **Nội dung thuyết minh:** Cùng kỳ mẫu trên, thực thu 116.970.000 đồng trừ thực chi 114.834.616 đồng cho dòng tiền thuần dương 2.135.384 đồng; các khoản chưa thanh toán tách riêng sang mục công nợ.

