# Kế hoạch chỉnh sửa Chương 3, Chương 4 và hệ thống bảng biểu cho báo cáo BanquetHub

Tài liệu này đối chiếu trực tiếp bản thảo [TranVanKhien-22014013-ĐATN-New.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/TranVanKhien-22014013-ĐATN-New.docx) với báo cáo tham khảo [Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx](file:///c:/DATN---Book-catering-services/source_code/docs/report/m%E1%BA%ABu%20b%C3%A1o%20c%C3%A1o%20tham%20kh%E1%BA%A3o/Bao-cao-tot-nghiep-Phenikaa-Bui-Van-Quoc-A4-hoan-chinh.docx) để chuẩn hóa cấu trúc bảng, đồng bộ số liệu thực tế và cung cấp bộ bảng mẫu sẵn dùng cho Chương 3, Chương 4, Chương 5 cùng các phụ lục C, D và E.

Mọi hạng mục trong báo cáo được tách thành ba nhóm dữ liệu: (1) dữ liệu đã kiểm chứng trực tiếp từ 25 bản cập nhật cơ sở dữ liệu, 38 bộ điều phối API, 12 tệp kiểm thử tự động Backend và mã nguồn giao diện hiện hành; (2) các ca kiểm thử thủ công và kiểm thử giao diện đa kích thước gắn nhãn `CHƯA KIỂM CHỨNG` do chưa có biên bản thực thi; (3) phạm vi mở rộng hủy đơn đã thanh toán và hoàn tiền gắn nhãn `DỰ KIẾN` chưa cài đặt vào mã nguồn.

---

## Phần 1. Đối chiếu cấu trúc và danh mục điểm cần sửa

So sánh hai tài liệu cho thấy bản thảo BanquetHub đã có đủ mô tả từng phân hệ, nhưng thiếu cấu trúc truy vết khép kín từ yêu cầu đến kiểm chứng và thiếu chi tiết ở các bảng đặc tả ca sử dụng, từ điển dữ liệu, API và bằng chứng kiểm thử. Bảng 1 tổng hợp các điểm chênh lệch và đầu việc cần chỉnh sửa.

| Mục trong mẫu tham khảo | Mục tương ứng trong BanquetHub | Khoảng trống hoặc sai lệch đã xác minh | Việc cần làm trong báo cáo BanquetHub |
| :--- | :--- | :--- | :--- |
| `Bảng 2.2` (Yêu cầu chức năng có cột `Cách kiểm tra`) | Mục `3.3.1`, `Bảng 3.5` (31 yêu cầu, 3 cột) | Thiếu cột gắn yêu cầu với kịch bản kiểm chứng thực tế. | Bổ sung cột `Cách kiểm tra / Nguồn kiểm chứng`; giữ 31 yêu cầu hiện hành (`FR-01` đến `FR-31`) và thêm `FR-32 [DỰ KIẾN]` nếu tích hợp hủy đơn hoàn tiền. |
| `Bảng 2.23` (Yêu cầu phi chức năng có cách kiểm chứng) | Mục `3.3.2`, `Bảng 3.6` (5 nhóm chất lượng) | Thiếu mã định danh từng tiêu chí và thiếu cách thức kiểm chứng cụ thể. | Đánh mã `NFR-01` đến `NFR-08`, tách bạch phần đã kiểm tra trên Backend với phần chưa đo tải thực tế. |
| `Bảng 2.3` (Ma trận quyền 4 cột theo vai trò) | Mục `3.6.4`, `Bảng 3.14` (2 cột văn xuôi) | Chỉ tóm tắt chung theo từng đoạn mô tả, chưa thể hiện rõ quyền đọc/ghi/chặn của từng vai trò trên mỗi nghiệp vụ. | Chuyển sang ma trận 6 cột: `Nghiệp vụ`, `Khách truy cập`, `Khách hàng`, `Nhân viên`, `Quản trị viên`, `Hệ thống ngoài`. |
| `Bảng 2.4–2.20` (17 bảng đặc tả UC 5 dòng) | Mục `3.4.2`, `Bảng 3.8` (12/22 UC, 3 cột) | Thiếu 10 ca sử dụng (`UC-02, 03, 06, 07, 11, 12, 14, 15, 18, 19`); thiếu mục `Tác nhân`, `Điều kiện trước`, `Kết quả`. | Mở rộng đủ `UC-01` đến `UC-22` (thêm `UC-23 [DỰ KIẾN]`) theo cấu trúc chuẩn 5 nội dung. |
| `Bảng 2.24` (Ma trận truy vết RTM) | Văn bản mục `3.3.1` nhắc tới nhưng không có bảng | Văn bản ghi có ma trận liên kết yêu cầu với sơ đồ và ca kiểm thử nhưng toàn báo cáo không chứa bảng này. | Bổ sung `Bảng 3.8B` (Ma trận truy vết yêu cầu từ yêu cầu chức năng/phi chức năng sang ca sử dụng, sơ đồ và nguồn kiểm chứng). |
| `Bảng 3.1` (Trách nhiệm các thành phần xử lý) | Mục `3.1.2`, `Bảng 3.1` (4 tầng chung) | Mới nêu bốn tầng tổng quát, chưa mô tả đầu vào, trách nhiệm và sự phối hợp của từng khối xử lý nghiệp vụ. | Giữ `Bảng 3.1` tổng quan kiến trúc hoặc bổ sung bảng trách nhiệm theo từng khối xử lý chính của BanquetHub. |
| `Bảng 3.2–3.26` (Trường chính + 24 bảng chi tiết) | Mục `3.5.3`, `Bảng 3.9` và `Bảng 3.10` (9 dòng tóm tắt) | Cơ sở dữ liệu có 40 bảng ứng dụng qua 25 lượt cập nhật nhưng chỉ tóm tắt theo 9 nhóm, thiếu chi tiết từng cột và ràng buộc. | Giữ `Bảng 3.9`, bổ sung bảng trường dữ liệu cốt lõi quy trình đặt tiệc và từ điển dữ liệu đủ 40 bảng (đặt tại mục `3.5.4` hoặc Phụ lục B). |
| `Bảng 3.27–3.30` + `Phụ lục C` (`Bảng C.1–C.2`) | Mục `3.6.2–3.6.3`, `Bảng 3.11–3.13` | Thiếu bảng phân bước xử lý yêu cầu đặt tiệc, thiếu bảng đầu vào/đầu ra các nhóm API nghiệp vụ và thiếu danh mục API đầy đủ ở Phụ lục. | Bổ sung hai bảng trình tự xử lý và dữ liệu vào/ra; bổ sung `Phụ lục C` liệt kê đủ 199 cặp phương thức và đường dẫn. |
| `3.2.2.6` + `Hình 2.7` + `Phụ lục E` (Yêu cầu hủy & hoàn tiền) | Hủy đơn chỉ áp dụng trước thanh toán | Hệ thống chưa hỗ trợ khách gửi yêu cầu hủy và quản trị viên duyệt hoàn tiền cho đơn đã trả tiền đang chờ hoặc đang chế biến. | Lập báo cáo chi tiết yêu cầu sửa mã nguồn cho quy trình hủy đơn và hoàn tiền (giữ nguyên mã ứng dụng hiện tại cho tới khi phê duyệt). |
| `3.3` (`Bảng 3.32–3.35`) + `Phụ lục D` | Mục `4.3` (`Bảng 4.2–4.7`) | `Bảng 4.6` ghi `181` ca trong khi mã nguồn hiện có `182` ca kiểm thử Backend; thiếu bảng tiêu chí Đạt/Không đạt, kiểm thử giao diện theo 6 kích thước màn hình (`320..1440 px`), bảng tổng hợp và `Phụ lục D`. | Chạy lại bộ kiểm thử để cập nhật nhật ký mới (`182` ca), thêm bảng tiêu chí, kiểm thử giao diện đa độ rộng, bảng tổng hợp và `Phụ lục D` (giữ nhãn `CHƯA KIỂM CHỨNG` với phần chưa thực thi). |
| `Bảng 3.36` (Đánh giá mục tiêu kèm `Mức đáp ứng và giới hạn`) | Chương 5, `Bảng 5.1` (3 cột) | Thiếu cột nêu mức độ đáp ứng thực tế và các giới hạn còn tồn tại của từng mục tiêu. | Thêm cột `Mức đáp ứng và giới hạn` cho `Bảng 5.1`. |

### Các số liệu sai lệch hoặc lỗi thời cần sửa ngay trong bản thảo

1. **Số ca kiểm thử Backend (`Bảng 4.5`, `Bảng 4.6`, mục `4.3.5` và `Bảng 5.1`):** Bản thảo đang ghi `181` ca (ghi lớp kiểm thử `Phase9` có `4` ca). Thực tế trong mã nguồn kiểm thử hiện tại có **182 ca trên 12 tệp**, do tệp kiểm thử sửa lỗi `Phase9` đã bổ sung thêm thành **5** ca. Cần chạy lại toàn bộ bộ kiểm thử máy chủ trên PostgreSQL, lưu nhật ký mới rồi cập nhật đồng nhất con số `182`.
2. **Dòng `R8` trong `Bảng 3.16` (Tương tác màn hình Lợi nhuận và Dòng tiền):** Bản thảo nhận xét nút xuất CSV dòng tiền chưa có tên loại khớp với API xuất. Thực tế mã nguồn hiện hành tại trang báo cáo dòng tiền ([AdminCashFlowReportPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminCashFlowReportPage.tsx#L69)) và dịch vụ xuất tệp ([ReportExportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ReportExportService.java#L59-L61)) đã thống nhất chuỗi `'cash-flow'` và kiểm thử tích hợp đã bao phủ tình huống này. Cần cập nhật lại dòng mô tả tương ứng.
3. **Số lượng ánh xạ API ở mục `3.6.2`:** Văn bản nêu *"164 đường dẫn và 199 cặp phương thức"*. Kiểm tra toàn bộ 38 bộ điều phối Backend xác nhận có đúng **199** ánh xạ phương thức và đường dẫn (gồm cả các tuyến khai báo song song cho hai vai trò quản trị và nhân viên ở thao tác cập nhật tiến độ phục vụ, và hai tuyến xuất báo cáo CSV). Cần đưa trọn bộ 199 ánh xạ này vào `Phụ lục C` để người đọc đối chiếu trực tiếp.
4. **Cảnh báo món tạm ngừng phục vụ khi nạp lại thực đơn:** Nút đặt lại từ lịch sử đơn ([OrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/OrderDetailPage.tsx#L125-L138)) đã truyền đủ số lượng khách và dùng đúng khóa lưu nháp, nhưng trang tự phối thực đơn ([MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx#L178-L187)) vẫn bỏ qua âm thầm món đã bị ẩn khi khôi phục bản nháp mà chưa hiện thông báo cho khách. Cần nêu rõ giới hạn này trong mục hạn chế giao diện.
5. **Chú giải biểu đồ cơ cấu chi phí ở trang tổng quan quản trị (`ISS-11`):** Tại biểu đồ tròn cơ cấu chi phí ([AdminDashboardPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminDashboardPage.tsx#L515-L562)), thành phần vẽ biểu đồ đọc trường tên thứ nhất trong khi danh sách chú thích bên dưới đọc dự phòng trường nhãn khác; nếu dữ liệu trả về thiếu trường tên đầu tiên thì chú giải hiển thị lặp chuỗi `'amount'`.

---

## Phần 2. Hệ thống bảng đặc tả yêu cầu Chương 3 (theo mẫu Chương 2 của báo cáo tham khảo)

### 2.1. Bảng 3.5 (Sửa đổi): Danh mục yêu cầu chức năng và nguồn kiểm chứng

Bảng dưới giữ mã `FR-01` đến `FR-31` hiện hành, chuẩn hóa theo 4 cột của `Bảng 2.2` trong báo cáo tham khảo bằng ngôn ngữ nghiệp vụ tự nhiên và bổ sung `FR-32 [DỰ KIẾN]` cho luồng hủy đơn sau thanh toán.

| Mã | Nhóm | Yêu cầu chức năng | Cách kiểm tra / Nguồn kiểm chứng |
| :--- | :--- | :--- | :--- |
| `FR-01` | Xác thực | Đăng ký tài khoản mới, mã hóa mật khẩu một chiều và kích hoạt tài khoản qua mã xác thực gửi thư điện tử có thời hạn. | Nhóm kiểm thử xác thực (`8` ca Backend) và kịch bản thủ công `TC-F01` (dự kiến). |
| `FR-02` | Xác thực | Đăng nhập tách riêng cổng khách hàng và cổng nội bộ, kiểm tra trạng thái hoạt động cùng xác thực email rồi cấp phiên truy cập theo vai trò. | Nhóm kiểm thử xác thực (`8` ca Backend), `SEC-01`, `SEC-02`. |
| `FR-03` | Xác thực | Yêu cầu đặt lại mật khẩu khi quên qua email xác thực và tự đổi mật khẩu khi đang đăng nhập. | Nhóm kiểm thử tài khoản; cần bổ sung ca thủ công kiểm tra riêng luồng quên mật khẩu. |
| `FR-04` | Hồ sơ | Người dùng xem và chỉnh sửa họ tên, số điện thoại của chính tài khoản đang đăng nhập. | Nhóm kiểm thử quản lý người dùng và API hồ sơ cá nhân. |
| `FR-05` | Khách hàng | Tìm kiếm, lọc nhóm món đang mở bán, xem công thức định lượng theo bàn và duyệt thực đơn mẫu. | Nhóm kiểm thử danh mục (`23` ca Backend), `Bảng 4.7` (tra cứu danh mục, thực đơn). |
| `FR-06` | Khách hàng | Tự phối thực đơn theo số bàn và khẩu phần, giữ nháp tạm trên trình duyệt và xem trước độ sẵn sàng của kho nguyên liệu. | Nhóm kiểm thử đặt tiệc (`34` ca Backend), `TC-F03`. |
| `FR-07` | Trợ lý AI | Gợi ý thực đơn theo số bàn, ngân sách và nguyên liệu dị ứng; máy chủ đối chiếu lại giá bán và tồn kho, tự chuyển dự phòng theo quy tắc khi dịch vụ AI bận hoặc lỗi. | Nhóm kiểm thử gợi ý thực đơn (`19` ca Backend), `TC-F07`. |
| `FR-08` | Trợ lý AI | Hộp thoại tư vấn quy định tiệc và đề xuất món theo số bàn khách hỏi. | Kịch bản kiểm tra chatbot và `ISS-08` (chưa đồng bộ kiểm tồn chặt chẽ như `FR-07`). |
| `FR-09` | Đặt tiệc | Xem trước tổng chi phí theo đơn giá hiện hành và nhu cầu nguyên liệu đối chiếu với tồn khả dụng mà chưa khóa giữ kho. | Nhóm kiểm thử đặt tiệc (`34` ca Backend), `Bảng 4.7` (dự toán 2 bàn). |
| `FR-10` | Đặt tiệc | Tiếp nhận yêu cầu đặt tiệc, chống gửi lặp, kiểm tra lịch và sức chứa theo ngày/ca, áp ưu đãi và khóa giữ nguyên liệu tối đa 15 phút trong cùng một giao dịch. | Nhóm kiểm thử đặt tiệc (`34` ca Backend), `TC-F03`, `TC-F04`, `SEC-05`. |
| `FR-11` | Đặt tiệc | Tìm kiếm địa chỉ và chọn vị trí tổ chức tiệc trên bản đồ tương tác kèm lưu tọa độ hợp lệ. | Nhóm kiểm thử đặt tiệc kiểm tra ràng buộc tọa độ và địa điểm. |
| `FR-12` | Thanh toán | Khởi tạo giao dịch thanh toán SePay có chữ ký xác thực, tiếp nhận thông báo kết quả hợp lệ để trừ tồn kho, lưu giá vốn tiêu hao và hẹn gửi thư. | Nhóm kiểm thử thanh toán (`16` ca Backend + kiểm thử chữ ký), `TC-F05`, `SEC-04`. |
| `FR-13` | Đặt tiệc | Cho phép hủy đơn đang chờ thanh toán đủ điều kiện; hệ thống tự động quét đơn quá hạn mỗi 60 giây để trả giữ kho và hoàn lượt ưu đãi. | Nhóm kiểm thử đặt tiệc, `TC-F06`. |
| `FR-14` | Đặt tiệc | Xem tiến độ phục vụ 4 chặng, nhật ký trạng thái, tải hợp đồng PDF và nạp lại món của đơn cũ sang màn hình tự phối. | Nhóm kiểm thử đặt tiệc và chi tiết đơn; còn điểm tồn đọng cảnh báo món ẩn (`ISS-04`). |
| `FR-15` | Nhân viên | Xem danh sách đơn đã thanh toán, món cần chế biến và bảng định lượng nguyên liệu đã trừ kho của đơn. | Nhóm kiểm thử đặt tiệc và màn hình điều phối nhân viên. |
| `FR-16` | Nhân viên | Chuyển tiến độ phục vụ tuần tự từ đã thanh toán sang đang chuẩn bị và hoàn thành kèm xếp hàng gửi thư thông báo cho khách. | Kiểm thử luồng phục vụ, hàng đợi thư điện tử và `SEC-03`. |
| `FR-17` | Nhân viên | Nhân viên tự xem bảng chấm công từng ngày trong tháng và phiếu lương cá nhân sau khi kỳ lương đã chốt. | Nhóm kiểm thử nhân sự và tiền lương (`46` ca Backend). |
| `FR-18` | Danh mục | Quản trị viên thêm, sửa, đổi trạng thái phục vụ món ăn, lập định lượng nguyên liệu cho một khẩu phần và tự ẩn thực đơn mẫu khi ẩn món. | Nhóm kiểm thử danh mục (`23` ca Backend), `TC-F01`. |
| `FR-19` | Danh mục | Quản trị tạo, chỉnh sửa và bật/ẩn các bộ thực đơn mẫu gồm nhiều món và định lượng phần mỗi bàn. | Nhóm kiểm thử đặt tiệc và danh mục thực đơn mẫu. |
| `FR-20` | Kho vận | Quản lý nhà cung cấp, nguyên liệu tồn kho và thiết lập ngưỡng cảnh báo tồn tối thiểu. | Nhóm kiểm thử kho vận (`23` ca Backend). |
| `FR-21` | Kho vận | Lập phiếu nhập nháp, xác nhận nhập cộng tồn và tính lại giá vốn bình quân gia quyền, in phiếu PDF và chi trả đủ 100 phần trăm cho nhà cung cấp. | Nhóm kiểm thử kho vận (`23` ca Backend), `TC-F02`. |
| `FR-22` | Kho vận | Điều chỉnh kiểm kê tăng/giảm tồn kho bảo vệ phần đang giữ chỗ, tra cứu sổ biến động kho và danh sách giữ chỗ còn hiệu lực. | Nhóm kiểm thử kho vận và kiểm tra ràng buộc tồn khả dụng. |
| `FR-23` | Thanh toán | Theo dõi giao dịch cần đối soát do hết tồn hoặc thông báo trễ, truy vấn lại cổng SePay (tối thiểu cách 30 giây) và kích hoạt đơn hoặc đóng đối soát thủ công. | Nhóm kiểm thử thanh toán (`16` ca Backend), `TC-F06`. |
| `FR-24` | Khuyến mãi | Quản lý mã giảm giá theo số tiền cố định hoặc phần trăm, mức giảm trần, đơn tối thiểu, thời hạn và giới hạn lượt toàn hệ thống/mỗi tài khoản. | Nhóm kiểm thử đặt tiệc (`34` ca Backend) kiểm tra tính ưu đãi và hoàn lượt. |
| `FR-25` | Nhân sự | Lập hồ sơ nhân viên liên kết tài khoản và chấm công theo ngày (đủ công, nửa công, nghỉ) từng ô hoặc hàng loạt theo tháng. | Nhóm kiểm thử nhân sự và tiền lương (`46` ca Backend). |
| `FR-26` | Tiền lương | Lập kỳ lương tháng, thêm/sửa phụ cấp và khấu trừ có lưu nhật ký thay đổi, đối chiếu bản xem trước trước khi chốt cố định phiếu lương và ghi chi trả. | Nhóm kiểm thử nhân sự và tiền lương (`46` ca Backend), `TC-F08`. |
| `FR-27` | Hệ thống | Quản trị tài khoản người dùng (tạo, sửa, khóa/mở khóa, đặt lại mật khẩu) và theo dõi chi phí vận hành ngoài nguyên liệu, tiền lương. | Nhóm kiểm thử người dùng (`12` ca) và báo cáo (`10` ca). |
| `FR-28` | Báo cáo | Tổng hợp báo cáo Doanh thu, Tồn kho, Tiền lương, Lợi nhuận, Dòng tiền và xuất tệp CSV hỗ trợ hiển thị tiếng Việt. | Nhóm kiểm thử báo cáo (`10` ca) và sửa lỗi báo cáo (`5` ca), `TC-F09`, `Bảng 4.7`. |
| `FR-29` | Khách hàng | Lưu, xem, đổi tên, chỉnh món và xóa thực đơn tự phối thuộc riêng tài khoản khách hàng. | Nhóm kiểm thử mở rộng (`4` ca Backend). |
| `FR-30` | Đặt tiệc | Cho phép quản trị viên cấu hình khung giờ phục vụ, thời gian báo trước tối thiểu và giới hạn số đơn nhận trong ngày hoặc trong từng ca. | Nhóm kiểm thử mở rộng (`4` ca Backend). |
| `FR-31` | Kho vận | Cho phép hủy phiếu nhập đã xác nhận khi có ảnh minh chứng, lý do và đủ tồn kho; quản lý yêu cầu xuất kho nhiều đợt và nhân viên xác nhận thực nhận. | Nhóm kiểm thử sửa lỗi và xuất kho nhiều đợt (`5` ca Backend). |
| `FR-32` | Đặt tiệc [DỰ KIẾN] | Cho phép khách hàng gửi yêu cầu hủy và quản trị viên duyệt hủy hoàn tiền cho đơn đã thanh toán chưa hoàn thành, tạm dừng chuyển bước phục vụ và xử lý hoàn tồn hoặc ghi nhận hao hụt (`ISS-18`). | Chưa cài đặt (`CHƯA TRIỂN KHAI`); xem chi tiết tại báo cáo yêu cầu sửa mã nguồn hủy đơn. |

### 2.2. Bảng 3.6 (Sửa đổi): Yêu cầu phi chức năng và phương pháp kiểm chứng

| Mã | Nhóm | Yêu cầu phi chức năng | Cơ chế triển khai và cách kiểm chứng |
| :--- | :--- | :--- | :--- |
| `NFR-01` | Bảo mật dữ liệu | Không cho phép tài khoản này đọc, sửa hoặc hủy đơn hàng, thực đơn cá nhân và phiếu lương của tài khoản khác. | Kiểm tra phiên đăng nhập, phân vùng đường dẫn theo vai trò và đối chiếu chủ dữ liệu ở máy chủ; kiểm chứng qua các bộ kiểm thử tích hợp Backend và kịch bản `SEC-01`, `SEC-02`. |
| `NFR-02` | Toàn vẹn giao dịch | Tính tiền, áp ưu đãi, kiểm tra sức chứa và giữ hoặc trừ kho diễn ra ở máy chủ trong một giao dịch thống nhất, không trừ âm tồn kho khi nhiều khách đặt cùng lúc. | Khóa xử lý các dòng nguyên liệu, đơn hàng và cấu hình đặt tiệc khi ghi dữ liệu; dùng khóa chống gửi trùng yêu cầu; kiểm chứng qua kiểm thử tranh chấp đặt tiệc và `TC-F04`, `SEC-05`. |
| `NFR-03` | Bảo mật tích hợp | Bảo mật khóa kết nối cổng thanh toán và trí tuệ nhân tạo ở cấu hình môi trường; xác thực thông báo IPN; ẩn thông tin cá nhân trước khi gửi dịch vụ AI. | Kiểm tra chữ ký biểu mẫu và khóa bảo mật trên thông báo IPN; thay thế email và số điện thoại bằng nhãn che thông tin trước khi gọi AI; kiểm chứng qua kiểm thử thanh toán, AI và `SEC-04`. |
| `NFR-04` | Nhất quán kho và tài chính | Phiếu nhập đã xác nhận và kỳ lương đã chốt không bị sửa đè số liệu; giá vốn tiêu hao và hao hụt tính vào Lợi nhuận, tiền thực thu và thực chi tính vào Dòng tiền. | Lưu bản chụp đơn giá tại thời điểm đặt, giá vốn tại thời điểm thanh toán, phiếu lương cố định khi chốt kỳ kèm mã kiểm soát dữ liệu; kiểm chứng qua kiểm thử kho, lương, báo cáo và đối chiếu `Bảng 4.7`. |
| `NFR-05` | Độ tin cậy | Gửi thư điện tử chịu lỗi tạm thời của máy chủ thư; gợi ý thực đơn không gián đoạn khi dịch vụ AI bận hoặc gặp sự cố. | Hàng đợi thư có cơ chế giữ khóa tạm thời tránh gửi trùng và tự thử lại tối đa 5 lần; luồng gợi ý AI giới hạn đồng thời và tự chuyển sang bộ phối theo quy tắc; đã kiểm chứng ở kịch bản giả lập, **chưa đo tải nhiều máy chủ**. |
| `NFR-06` | Hiệu năng | Giới hạn lượng dữ liệu tải mỗi lần bằng phân trang hoặc lọc theo kỳ; giới hạn tần suất truy vấn lại cổng thanh toán và gọi AI. | Phân trang danh sách đơn/nguyên liệu/giao dịch, chặn truy vấn SePay quá dày dưới 30 giây, giới hạn số lượt gọi AI theo tài khoản; **chưa đo độ trễ chịu tải thực tế (p95/p99)**. |
| `NFR-07` | Giao diện đáp ứng | Giao diện sử dụng rõ ràng trên màn hình từ `320 px` đến `1440 px`, hiển thị trạng thái tải và thông báo lỗi khi mất kết nối hoặc sai dữ liệu. | Bố cục lưới đáp ứng trên từng màn hình khách hàng, nhân viên và quản trị viên; **hiện mới quan sát trực quan khi chụp ảnh minh họa, chưa có biên bản kiểm tra đủ 6 độ rộng (`CHƯA KIỂM CHỨNG`)**. |
| `NFR-08` | Khả năng bảo trì | Tách phân hệ theo nghiệp vụ rõ ràng, quản lý lược đồ cơ sở dữ liệu theo từng phiên bản tăng dần và có tài liệu mô tả API. | Tổ chức mã nguồn theo 18 nhóm nghiệp vụ độc lập, quản lý lược đồ qua 25 bản cập nhật tuần tự và tài liệu OpenAPI; kiểm chứng khi dựng mới toàn bộ cơ sở dữ liệu thử nghiệm từ đầu đến bản mới nhất. |

### 2.3. Bảng 3.14 (Sửa đổi): Ma trận phân quyền theo tác nhân

Bảng dưới thay thế bảng 2 cột cũ bằng ma trận 6 cột đối chiếu chính xác với bộ quy tắc kiểm soát truy cập hiện hành của hệ thống.

| Nghiệp vụ | Khách truy cập (Chưa đăng nhập) | Khách hàng (`ROLE_USER`) | Nhân viên (`ROLE_EMPLOYEE`) | Quản trị viên (`ROLE_ADMIN`) | Hệ thống ngoài (SePay / Gemini) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Xác thực, OTP và hồ sơ | Đăng ký, đăng nhập, xác thực OTP, quên và đặt lại mật khẩu. | Xem/sửa họ tên, số điện thoại và đổi mật khẩu tài khoản mình. | Xem/sửa hồ sơ và đổi mật khẩu tài khoản mình. | Quản lý, tạo, sửa, khóa/mở khóa và đặt lại mật khẩu người dùng. | Gmail tiếp nhận thư gửi mã OTP. |
| Danh mục món, thực đơn mẫu và xem trước | Xem món đang bán, nhóm món, thực đơn mẫu, xem dự toán và tra ưu đãi công khai. | Xem công khai như khách truy cập; thử áp dụng mã ưu đãi hợp lệ. | Xem công khai; không chỉnh sửa danh mục hay giá bán. | Tạo, sửa, ẩn/hiện món ăn, định mức nguyên liệu, thực đơn mẫu và mã ưu đãi. | Không truy cập. |
| Gợi ý AI, Chatbot và thực đơn cá nhân | Nhắn tin hỏi tư vấn ở hộp thoại trực tuyến. | Gọi gợi ý thực đơn AI và tạo, sửa, xóa thực đơn lưu riêng của mình. | Có thể gọi gợi ý AI khi đã đăng nhập; không truy cập khu vực lưu thực đơn của khách. | Quản trị dữ liệu món gốc dùng cho AI; không sửa thực đơn cá nhân của khách. | Gemini AI nhận mô tả đã che thông tin cá nhân và trả danh sách gợi ý. |
| Đặt tiệc và theo dõi đơn hàng | Xem khung giờ phục vụ và số suất trống theo ngày/ca. | Đặt đơn, xem danh sách/chi tiết đơn của mình, tải PDF và hủy đơn chờ thanh toán đủ điều kiện. | Xem danh sách/chi tiết đơn để phục vụ; bị chặn tạo hoặc hủy đơn thay khách. | Xem mọi đơn hàng, hủy đơn chờ đủ điều kiện và cấu hình giới hạn đặt tiệc theo ngày/ca. | Không truy cập. |
| Thanh toán trực tuyến và đối soát | Tra cứu kết quả thanh toán theo mã tham chiếu khi chưa đăng nhập để trang chuyển hướng từ cổng hoạt động. | Tạo phiên thanh toán và xem trạng thái giao dịch thuộc đơn của mình; nếu đăng nhập bị chặn xem đơn người khác. | Bị chặn mọi nghiệp vụ thanh toán, đối soát và báo cáo tiền. | Xem mọi giao dịch, truy vấn SePay, kích hoạt lại đơn hoặc đóng đối soát thủ công. | SePay gửi thông báo kết quả giao dịch về máy chủ kèm khóa xác thực. |
| Chế biến tiệc và xuất kho nhiều đợt | Không truy cập. | Không truy cập. | Chuyển tiến độ phục vụ của đơn đã trả tiền; lập phiếu yêu cầu xuất kho và xác nhận lượng thực nhận. | Cấp phát nhiều đợt xuất kho, chốt đủ/thiếu, từ chối phiếu chưa xuất; chuyển tiến độ đơn. | Không truy cập. |
| Nhập kho, kiểm kê và nhà cung cấp | Không truy cập. | Không truy cập. | Không truy cập khu vực quản trị kho. | Quản lý nhà cung cấp, lập/xác nhận/hủy phiếu nhập có ảnh minh chứng, chi trả nhà cung cấp và kiểm kê tồn. | Không truy cập. |
| Nhân sự, chấm công, lương, chi phí và báo cáo | Không truy cập. | Không truy cập. | Chỉ xem hồ sơ, lịch chấm công và phiếu lương cá nhân liên kết với tài khoản mình. | Quản lý toàn bộ hồ sơ nhân sự, chấm công, chốt và trả lương, chi phí vận hành, báo cáo và xuất CSV. | Không truy cập. |
| Hủy đơn đã thanh toán & hoàn tiền `[DỰ KIẾN]` | Không truy cập. | Gửi yêu cầu hủy đối với đơn đã thanh toán chưa hoàn thành của mình và xem kết quả duyệt. | Không duyệt hoàn tiền; chỉ thấy cảnh báo đơn đang tạm giữ duyệt hủy để không chuyển bước chế biến. | Tạo hủy hộ hoặc duyệt/từ chối yêu cầu hủy, quyết định hoàn tồn hay giữ hao hụt và xác nhận đã hoàn tiền. | Kênh thanh toán / chuyển khoản đối chiếu qua mã tham chiếu hoàn tiền. |

### 2.4. Bộ bảng đặc tả đầy đủ 23 Use Case (theo mẫu `Bảng 2.4–2.20` của báo cáo tham khảo)

Nhằm thay thế `Bảng 3.8` rút gọn mới liệt kê 12 ca sử dụng, bảng dưới đặc tả đầy đủ `UC-01` đến `UC-22` hiện hành và `UC-23 [DỰ KIẾN]` bằng ngôn ngữ nghiệp vụ rõ 5 mục: `Tác nhân`, `Điều kiện trước`, `Luồng chính`, `Ngoại lệ`, `Kết quả`.

| Mã Use Case | Tác nhân | Điều kiện trước | Luồng chính | Ngoại lệ | Kết quả |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **UC-01: Đăng ký và xác thực OTP** | Khách truy cập | Email đăng ký chưa từng tồn tại trong hệ thống. | Người dùng nhập họ tên, email, số điện thoại và mật khẩu; máy chủ kiểm tra định dạng, mã hóa mật khẩu, lưu tài khoản ở trạng thái chưa xác thực và gửi mã OTP 6 chữ số có hạn 15 phút qua email; người dùng nhập lại mã để kích hoạt tài khoản. | Email đã tồn tại hoặc mật khẩu quá yếu bị từ chối; nhập sai hoặc quá hạn mã OTP được báo lỗi và cho phép gửi lại mã mới. | Tài khoản khách hàng được kích hoạt và cấp phiên đăng nhập hợp lệ. |
| **UC-02: Đăng nhập, hồ sơ và đổi mật khẩu** | Khách hàng, Nhân viên, Quản trị viên | Tài khoản đã tồn tại, đang hoạt động và đã xác thực email. | Người dùng đăng nhập qua đúng cổng dành cho vai trò của mình; máy chủ kiểm tra thông tin xác thực, lưu thời điểm đăng nhập và cấp phiên truy cập; sau khi vào hệ thống có thể xem/sửa họ tên, số điện thoại hoặc đổi mật khẩu. | Sai mật khẩu, tài khoản bị khóa hoặc đăng nhập nhầm cổng vai trò bị từ chối truy cập. | Phiên làm việc được xác lập an toàn và thông tin hồ sơ được cập nhật đúng người dùng. |
| **UC-03: Duyệt danh mục món ăn và thành phần** | Khách truy cập, Khách hàng | Có danh mục món và món ăn đang mở bán kèm công thức nguyên liệu. | Người dùng lọc theo nhóm món hoặc nhập từ khóa tìm kiếm; mở chi tiết món để xem hình ảnh, đơn giá theo khẩu phần và bảng nguyên liệu cấu thành món theo quy mô bàn. | Từ khóa không khớp trả về danh sách trống; món bị quản trị tạm ẩn không còn hiển thị cho khách hàng. | Khách nắm rõ giá bán và thành phần nguyên liệu của từng món trước khi phối thực đơn. |
| **UC-04: Chọn thực đơn mẫu, tự phối và lưu thực đơn** | Khách hàng, Khách truy cập (xem trước) | Các món lựa chọn đang ở trạng thái mở bán; cần đăng nhập nếu lưu thực đơn cá nhân. | Khách chọn sẵn một bộ thực đơn mẫu hoặc tự thêm bớt món ăn, chỉnh số phần mỗi bàn và số bàn trong giao diện tự phối; nháp được giữ tạm trên trình duyệt và gửi lên máy chủ tính dự toán; khách đã đăng nhập có thể đặt tên và lưu thực đơn về tài khoản. | Nếu có nguyên liệu vượt quá lượng khả dụng, giao diện báo rõ danh sách thiếu; món vừa bị tạm ẩn bị loại khỏi cấu hình (cần hoàn thiện thêm cảnh báo rõ trên màn hình tự phối). | Khách có bộ thực đơn kèm báo giá dự toán chính xác và đánh giá khả năng đáp ứng kho. |
| **UC-05: Gợi ý thực đơn AI Gemini và Chatbot** | Khách hàng, Khách truy cập (hộp thoại tư vấn) | Hệ thống có các món đang mở bán đủ công thức nguyên liệu. | Khách nhập quy mô bàn, ngân sách và nguyên liệu kiêng/dị ứng; hệ thống lọc món phù hợp (khớp từ khóa kiêng cả tiếng Việt không dấu), che thông tin cá nhân rồi gửi yêu cầu tới Gemini; đối chiếu lại đơn giá bán, tổng định mức và tồn kho từng phương án trước khi hiển thị; hoặc khách hỏi trực tiếp trên khung tư vấn. | Quá giới hạn số lượt gọi sẽ bị chặn tạm thời; khi dịch vụ AI lỗi hoặc quá tải đồng thời, hệ thống tự chuyển sang bộ phối dự phòng theo quy tắc; nếu không có phương án đạt chuẩn sẽ trả rỗng và ghi nhật ký. | Khách nhận tối đa 3 phương án thực đơn đã được máy chủ kiểm chứng lại giá bán và tồn kho. |
| **UC-06: Định vị địa điểm tổ chức tiệc** | Khách hàng | Khách đang hoàn tất thông tin đặt tiệc ở bước xác nhận đơn. | Khách tìm kiếm địa chỉ bằng văn bản hoặc chọn trực tiếp vị trí trên bản đồ tương tác để xác định nơi giao và phục vụ tiệc, gửi kèm tọa độ khi tạo đơn. | Tọa độ ngoài phạm vi hợp lệ hoặc chỉ gửi một nửa cặp vĩ độ/kinh độ sẽ bị từ chối. | Địa chỉ và tọa độ buổi tiệc được lưu chính xác trên hồ sơ đơn hàng. |
| **UC-07: Kiểm tra và áp dụng mã ưu đãi Voucher** | Khách hàng | Mã ưu đãi đang bật hiệu lực và nằm trong khoảng ngày áp dụng. | Khách xem danh sách mã công khai hoặc nhập mã tại bước xác nhận đơn để máy chủ kiểm tra giá trị đơn tối thiểu, tổng lượt còn lại của chương trình và giới hạn lượt dùng trên mỗi tài khoản. | Mã hết hạn, hết tổng lượt, vượt giới hạn cá nhân hoặc đơn chưa đủ mức tối thiểu bị báo lỗi chi tiết và không trừ tiền. | Số tiền giảm giá (có giới hạn mức giảm tối đa với mã phần trăm) được tính chuẩn xác tại máy chủ. |
| **UC-08: Xác nhận đặt tiệc và giữ nguyên liệu** | Khách hàng | Đã có thực đơn hợp lệ, thời gian đặt cách hiện tại tối thiểu 24 giờ (theo cấu hình) và nằm trong khung giờ phục vụ. | Khách gửi yêu cầu đặt tiệc kèm khóa chống gửi lặp; máy chủ khóa xử lý cấu hình sức chứa và từng nguyên liệu liên quan để kiểm tra đồng thời giờ mở cửa, giới hạn đơn trong ngày/ca, giá bán thực tế, mã ưu đãi và lượng tồn khả dụng; lưu đơn chờ thanh toán, chụp chi tiết món và giữ nguyên liệu tối đa 15 phút. | Gửi trùng khóa cùng nội dung trả lại đơn cũ; trùng khóa nhưng sai khác nội dung bị từ chối; hết suất nhận đơn trong ngày/ca hoặc thiếu nguyên liệu sẽ hủy toàn bộ giao dịch đặt. | Đơn đặt tiệc và giữ chỗ nguyên liệu được lưu đồng bộ, trừ ngay phần giữ chỗ khỏi tồn khả dụng. |
| **UC-09: Thanh toán SePay và trừ kho tự động** | Khách hàng, Cổng SePay | Đơn đang chờ thanh toán, chưa trả tiền và chưa quá hạn giữ chỗ. | Khách chọn thanh toán qua cổng SePay; máy chủ tạo phiên giao dịch có chữ ký xác thực và chuyển hướng tới cổng; khi cổng gửi thông báo kết quả hợp lệ về máy chủ, hệ thống kiểm tra thời hạn và tồn kho một lần nữa rồi trừ tồn vật lý, lưu giá vốn tiêu hao, đổi đơn sang Đã thanh toán và xếp hàng gửi thư xác nhận. | Thông báo sai khóa bảo mật bị từ chối; thông báo lặp lại được bỏ qua không trừ kho hai lần; thông báo đến lúc thiếu tồn kho hoặc bị cổng đảo hủy được chuyển sang Cần đối soát. | Đơn hoàn tất thu tiền, giữ kho chuyển thành tiêu hao và giá vốn đơn hàng được chốt. |
| **UC-10: Hủy đơn chờ thanh toán và thu hồi giữ kho** | Khách hàng, Quản trị viên, Hệ thống tự động | Đơn đang chờ thanh toán; với thao tác thủ công phải đúng chủ đơn hoặc quản trị viên. | Khách hoặc quản trị viên gửi lệnh hủy đơn; hoặc hệ thống định kỳ quét mỗi 60 giây phát hiện đơn quá hạn 15 phút; máy chủ khóa đơn kiểm tra điều kiện, đổi sang Đã hủy hoặc Quá hạn, đóng giữ chỗ nguyên liệu và hoàn lại lượt dùng mã ưu đãi. | Đơn đã hoàn thành, đã hủy trước đó hoặc đã thanh toán bị từ chối hủy theo luồng này; phiên thanh toán SePay đang chờ chưa hết hạn hiện tại cũng chặn hủy trực tiếp. | Nguyên liệu đang giữ và lượt ưu đãi được giải phóng ngay cho khách hàng khác. |
| **UC-11: Theo dõi tiến độ đơn hàng và xuất hợp đồng PDF** | Khách hàng | Khách hàng là chủ sở hữu đơn đặt tiệc cần xem. | Khách mở danh sách hoặc chi tiết đơn hàng để xem thanh tiến độ 4 chặng, nhật ký các lần chuyển trạng thái, tải hợp đồng PDF chi tiết hoặc bấm đặt lại để nạp danh sách món, số bàn, số khách sang màn hình tự phối. | Khách xem đơn của tài khoản khác bị từ chối; món đã bị ẩn trên đơn cũ chưa có cảnh báo riêng khi nạp lại sang tự phối. | Khách theo dõi minh bạch tiến độ và lưu giữ chứng từ hợp đồng dưới dạng tệp PDF. |
| **UC-12: Tiếp nhận đơn tiệc và định mức chế biến** | Nhân viên | Nhân viên đăng nhập hợp lệ; đơn tiệc đã ở trạng thái Đã thanh toán trở lên. | Nhân viên mở danh sách đơn phục vụ theo lịch tổ chức, xem danh sách món ăn, số lượng phần và bảng định lượng nguyên liệu đã tính cho buổi tiệc để chuẩn bị chế biến. | Đơn chưa thanh toán xong không được đưa sang hàng chờ bếp; khách hàng không truy cập được màn hình này. | Đội ngũ bếp nắm chính xác khối lượng món và thời gian cần giao tiệc. |
| **UC-13: Cập nhật tiến độ phục vụ tiệc** | Nhân viên, Quản trị viên | Đơn đã thanh toán đủ tiền và đang ở bước Đã thanh toán hoặc Đang chuẩn bị. | Nhân viên hoặc quản trị viên cập nhật tiến độ lần lượt từ Đã thanh toán sang Đang chuẩn bị rồi sang Hoàn thành; máy chủ lưu lịch sử người cập nhật và đưa thư điện tử thông báo tiến độ vào hàng đợi gửi khách. | Nhảy bước từ Đã thanh toán thẳng sang Hoàn thành hoặc đi lùi trạng thái bị máy chủ từ chối. | Tiến độ thực tế của buổi tiệc được cập nhật đồng bộ tới khách hàng qua trang theo dõi và email. |
| **UC-14: Tra cứu lịch sử chấm công cá nhân** | Nhân viên | Tài khoản đăng nhập đã được liên kết với một hồ sơ nhân viên trong danh mục nhân sự. | Nhân viên mở màn hình chấm công cá nhân và chọn tháng để xem trạng thái đi làm hằng ngày (đủ công, nửa ngày công hoặc nghỉ). | Tài khoản chưa gắn với hồ sơ nhân viên nhận thông báo chưa có liên kết hồ sơ; không sửa được dữ liệu công và không xem được công của người khác. | Nhân viên tự theo dõi và đối chiếu số công thực tế trong tháng. |
| **UC-15: Tra cứu phiếu lương cá nhân** | Nhân viên | Kỳ tính lương tháng đã được quản trị chốt và tài khoản liên kết đúng hồ sơ nhân viên. | Nhân viên mở mục phiếu lương của tôi để xem danh sách các kỳ lương đã chốt cùng chi tiết ngày công quy đổi, phụ cấp, khấu trừ, tiền thực lĩnh và trạng thái đã chi trả. | Kỳ lương đang ở trạng thái nháp chưa công bố cho nhân viên; xem phiếu của người khác bị từ chối. | Nhân viên nắm rõ thu nhập theo dữ liệu chụp cố định tại thời điểm chốt kỳ lương. |
| **UC-16: Quản lý món ăn, định mức và thực đơn mẫu** | Quản trị viên | Có danh mục món và nguyên liệu trong kho. | Quản trị viên tạo/sửa nhóm món, món ăn (giá bán tối thiểu 1.000đ), gán công thức định lượng từng nguyên liệu cho một phần ăn, bật/ẩn trạng thái phục vụ (tự ẩn thực đơn mẫu liên quan khi ẩn món) và biên tập bộ thực đơn mẫu. | Món chưa có định mức hoặc định lượng không dương bị từ chối lưu; món bị ẩn không còn xuất hiện trên thực đơn mở bán. | Giá bán và định mức nguyên liệu đồng bộ giữa đặt món, dự toán và tính giá vốn. |
| **UC-17: Lập, xác nhận, hủy phiếu nhập và trả nhà cung cấp** | Quản trị viên | Có nhà cung cấp và danh mục nguyên liệu đang hoạt động. | Quản trị viên lập phiếu nhập nháp, sửa hoặc xác nhận nhập để cộng tồn kho và tính lại giá vốn bình quân gia quyền di động, xuất chứng từ PDF, ghi nhận thanh toán đủ 100 phần trăm cho nhà cung cấp, hoặc hủy phiếu đã xác nhận kèm ảnh minh chứng và nhóm lý do. | Phiếu đã xác nhận không sửa theo kiểu nháp; thanh toán khác đúng 100 phần trăm giá trị phiếu bị từ chối; hủy phiếu khi hàng trong kho không còn đủ để hoàn trừ hoặc thiếu ảnh bị chặn lại. | Tồn kho, giá vốn bình quân và công nợ thanh toán nhà cung cấp luôn cân đối có chứng từ. |
| **UC-18: Giám sát tồn kho, kiểm kê và xuất kho nhiều đợt** | Quản trị viên, Nhân viên | Kho đã có danh mục nguyên liệu; nhân viên có nhu cầu xin xuất nguyên liệu. | Nhân viên tạo phiếu yêu cầu xuất kho (có thể gắn mã đơn tiệc); quản trị viên xuất hàng thành một hoặc nhiều đợt (kiểm tra đủ tồn trước khi trừ mỗi đợt), chốt xuất đủ hoặc xuất thiếu kèm lý do giải trình, hoặc từ chối khi chưa xuất đợt nào; sau đó nhân viên xác nhận thực nhận đủ hoặc báo thiếu; quản trị viên đồng thời theo dõi lượng giữ chỗ và điều chỉnh kiểm kê. | Lượng xuất vượt tồn vật lý hoặc kiểm kê giảm xuống thấp hơn lượng đang giữ cho đơn chờ thanh toán bị từ chối; xuất đủ rồi không xuất thêm đợt mới. | Kiểm soát chặt lượng nguyên liệu cấp phát thực tế theo từng đợt và đối chiếu hai chiều giữa thủ kho với người nhận. |
| **UC-19: Quản trị chiến dịch mã giảm giá Voucher** | Quản trị viên | Quản trị viên đăng nhập hợp lệ. | Quản trị viên tạo mới, cập nhật thông tin, bật/tắt trạng thái áp dụng hoặc xóa các mã ưu đãi chưa phát sinh sử dụng; theo dõi lượt đã dùng trên mỗi chiến dịch. | Mã đã có đơn hàng sử dụng không cho xóa cứng để giữ lịch sử tài chính; mức giảm phần trăm vượt 100 hoặc giá trị âm bị chặn. | Chiến dịch khuyến mãi tuân thủ đúng ngân sách và điều kiện áp dụng. |
| **UC-20: Đối soát giao dịch SePay và hàng đợi thư điện tử** | Quản trị viên | Có giao dịch ở trạng thái Cần đối soát hoặc thư gửi thất bại. | Quản trị viên mở danh sách giao dịch cần đối soát để truy vấn lại trạng thái từ cổng SePay (tối thiểu cách 30 giây mỗi lần), rồi chọn kích hoạt lại đơn (nếu cổng đã thu tiền và kho đủ) hoặc đóng đối soát thủ công kèm lý do và mã chứng từ (trả đơn về Chưa thanh toán); đồng thời có thể bấm gửi lại các thư báo lỗi SMTP. | Kích hoạt lại đơn khi kho vẫn thiếu hoặc đóng thủ công mà thiếu chứng từ giải trình bị hệ thống từ chối. | Giải quyết triệt để các giao dịch treo ngoại lệ thanh toán và khôi phục các thư thông báo gián đoạn. |
| **UC-21: Quản lý tài khoản, nhân sự, chấm công và lương** | Quản trị viên | Có danh sách tài khoản hệ thống và hồ sơ nhân viên. | Quản trị viên quản trị tài khoản người dùng, hồ sơ nhân sự, chấm công theo tháng, tạo kỳ lương nháp, chỉnh sửa phụ cấp/khấu trừ (có lưu nhật ký kiểm toán thay đổi), kiểm tra bản xem trước trước khi chốt cố định kỳ lương và ghi nhận chi trả 100 phần trăm để đóng kỳ. | Dữ liệu thay đổi sau lúc xem trước hoặc có nhân viên thực lĩnh âm bị chặn chốt kỳ; kỳ đã chốt khóa mọi chỉnh sửa công và phụ cấp; cấm tự khóa chính tài khoản quản trị đang đăng nhập hoặc tài khoản quản trị hoạt động cuối cùng. | Bảng lương bảo toàn lịch sử tính toán, không bị sửa ngược sau chi trả và an toàn quyền quản trị. |
| **UC-22: Quản lý chi phí vận hành, cấu hình lịch và báo cáo** | Quản trị viên | Có dữ liệu đơn hàng, nhập xuất, công lương hoặc chi phí trong kỳ lọc. | Quản trị viên ghi nhận chi phí vận hành ngoài nguyên liệu/lương (điện nước, mặt bằng, vệ sinh, tiếp thị...), thiết lập giới hạn giờ và công suất nhận đơn, theo dõi biểu đồ tổng quan và xem 5 nhóm báo cáo (Doanh thu, Kho, Lương, Lợi nhuận, Dòng tiền) kèm xuất tệp CSV. | Khoảng thời gian lọc có ngày bắt đầu sau ngày kết thúc bị từ chối; báo cáo Lợi nhuận chỉ ghi nhận đơn đã thu tiền cùng giá vốn tiêu hao/hao hụt thực tế, tách bạch với báo cáo Dòng tiền thực thu thực chi. | Số liệu điều hành kinh doanh rõ ràng giữa lãi lỗ hạch toán và tiền mặt thực thu thực chi. |
| **UC-23 [DỰ KIẾN]: Yêu cầu hủy và hoàn tiền đơn đã thanh toán** | Khách hàng, Quản trị viên | Đơn đã thu tiền, đang ở trạng thái Đã thanh toán hoặc Đang chuẩn bị (chưa Hoàn thành) và chưa có yêu cầu hủy nào khác đang chờ duyệt. | Khách hàng gửi yêu cầu hủy kèm lý do (hoặc quản trị viên khởi tạo hủy hộ); hệ thống tạm dừng không cho chuyển sang bước chuẩn bị/hoàn thành tiếp theo; quản trị viên kiểm tra tình hình chế biến và xuất kho để chọn từ chối (mở lại phục vụ) hoặc duyệt hủy, quyết định hoàn nguyên liệu về kho hay giữ chi phí hao hụt và ghi nhận đã hoàn tiền kèm mã chứng từ hoàn. | Đơn đã hoàn thành phục vụ hoặc đã hủy trước đó bị từ chối; mỗi đơn chỉ có tối đa một yêu cầu đang chờ duyệt tại cùng thời điểm; xác nhận hoàn tiền chuyển khoản mà thiếu mã tham chiếu giao dịch hoàn bị chặn lại. | Quy trình hủy sau thanh toán kiểm soát đồng thời được tiến độ bếp, tồn kho nguyên liệu và số liệu thực chi hoàn tiền trên báo cáo. |

### 2.5. Bảng 3.8B (Bổ sung mới): Ma trận truy vết yêu cầu (`RTM`)

Bảng này liên kết khép kín từ yêu cầu chức năng và phi chức năng sang ca sử dụng, sơ đồ quy trình và nguồn kiểm chứng, bổ sung phần còn thiếu trong bản thảo hiện hành.

| Yêu cầu | Ca sử dụng và sơ đồ thiết kế tương ứng | Nguồn kiểm chứng |
| :--- | :--- | :--- |
| `FR-01`–`FR-04`, `NFR-01` | `UC-01`, `UC-02`, `UC-21` (luồng xác thực, phân quyền theo vai trò và quản lý người dùng) | Nhóm kiểm thử xác thực (`8` ca) và người dùng (`12` ca), `SEC-01`, `SEC-02`. |
| `FR-05`, `FR-06`, `FR-18`, `FR-19`, `FR-29` | `UC-03`, `UC-04`, `UC-16` (`proc_13_dish_bom_management`, `proc_14_menu_builder_preview`) | Nhóm kiểm thử danh mục (`23` ca), đặt tiệc (`34` ca), mở rộng (`4` ca), `TC-F01`. |
| `FR-07`, `FR-08`, `NFR-03`, `NFR-05` | `UC-05` (`proc_12_ai_menu_recommendation`) | Nhóm kiểm thử gợi ý AI (`19` ca), `TC-F07`, `ISS-08` (Chatbot còn đồng bộ tồn kho). |
| `FR-09`–`FR-11`, `FR-24`, `FR-30`, `NFR-02` | `UC-06`, `UC-07`, `UC-08` (`proc_01_order_creation`) | Nhóm kiểm thử đặt tiệc (`34` ca), mở rộng (`4` ca), kiểm thử đơn vị (`4` ca), `TC-F03`, `TC-F04`, `SEC-05`. |
| `FR-12`, `FR-13`, `FR-23`, `NFR-03` | `UC-09`, `UC-10`, `UC-20` (`proc_02_sepay_payment_ipn`, `proc_05_reservation_expiry`, `proc_06_sepay_reconciliation`, `state_01`, `state_02`) | Nhóm kiểm thử thanh toán (`16` ca + chữ ký `1` ca), `TC-F05`, `TC-F06`, `SEC-04`. |
| `FR-14`–`FR-16`, `NFR-05` | `UC-11`, `UC-12`, `UC-13` (`proc_03_order_fulfillment`, `proc_07_email_outbox`, `state_03`) | Nhóm kiểm thử đặt tiệc, sửa lỗi, `SEC-03`, còn ghi nhận tồn đọng `ISS-04`. |
| `FR-20`–`FR-22`, `FR-31`, `NFR-04` | `UC-17`, `UC-18` (`proc_08_stock_receipt`, `proc_09_stock_receipt_cancel`, `proc_10_stock_export_issue`, `proc_11_stock_export_confirm`, `state_02`, `state_03`) | Nhóm kiểm thử kho (`23` ca) và xuất kho nhiều đợt/hủy nhập (`5` ca), `TC-F02`, mở rộng `ISS-21`. |
| `FR-17`, `FR-25`–`FR-28`, `NFR-04` | `UC-14`, `UC-15`, `UC-21`, `UC-22` (`proc_15_payroll_period`, `proc_16_financial_reports`, `state_03`) | Nhóm kiểm thử nhân sự lương (`46` ca), báo cáo tài chính (`10` ca), `TC-F08`, `TC-F09`, `Bảng 4.7`. |
| `FR-32 [DỰ KIẾN]` | `UC-23 [DỰ KIẾN]` (`proc_04_order_cancellation_refund`, nhánh nét đứt `state_01`) | Chưa cài đặt (`ISS-18`, `ISS-19`); kiểm thử tự động và giao diện thực hiện sau khi sửa code. |

---

## Phần 3. Bảng trách nhiệm các thành phần xử lý và trường dữ liệu cốt lõi (`Bảng 3.1` & `Bảng 3.2`)

### 3.1. Bảng 3.1B (Bổ sung theo `Bảng 3.1` tham khảo): Trách nhiệm các thành phần xử lý chính

| Khối xử lý nghiệp vụ | Đầu vào và trách nhiệm chính | Kết quả hoặc thành phần phối hợp |
| :--- | :--- | :--- |
| Khối Tiếp nhận & Đặt tiệc | Kiểm tra yêu cầu lặp, khung giờ và công suất nhận đơn theo ngày/ca, xác thực đơn giá bán món đang phục vụ, tính mức giảm ưu đãi và khóa giữ lượng nguyên liệu cần dùng trong 15 phút. | Tạo đơn chờ thanh toán, chi tiết món chụp giá, phiếu giữ kho nguyên liệu và lượt ưu đãi trong cùng giao dịch. |
| Khối Thu hồi giữ chỗ quá hạn | Quét định kỳ mỗi 60 giây hoặc kiểm tra khi khách thao tác muộn để khóa từng đơn quá hạn 15 phút trước khi cập nhật. | Chuyển đơn sang Quá hạn, đóng giữ chỗ nguyên liệu, đóng phiên thanh toán chờ và hoàn lượt mã ưu đãi. |
| Khối Thanh toán SePay & Đối soát | Tạo biểu mẫu thanh toán có chữ ký bảo mật, xác minh thông báo IPN, trừ tồn vật lý kèm chốt giá vốn tiêu hao, xử lý truy vấn lại cổng SePay và đối soát ngoại lệ. | Cập nhật đơn Đã thanh toán hoặc Cần đối soát, lưu nhật ký giao dịch và xếp hàng gửi thư xác nhận. |
| Khối Phục vụ & Gửi thư thông báo | Kiểm soát điều kiện đơn đã trả đủ tiền trước khi chuyển tuần tự qua các chặng chuẩn bị và hoàn thành; định kỳ lấy thư đến hạn không trùng lặp để gửi qua máy chủ thư. | Lưu lịch sử trạng thái đơn tiệc và cập nhật trạng thái gửi thư (hẹn thử lại hoặc chuyển gửi lỗi sau 5 lần). |
| Khối Kho vận & Xuất nhiều đợt | Xác nhận phiếu nhập cộng tồn và tính lại giá vốn bình quân gia quyền; hủy phiếu nhập đã xác nhận có ảnh minh chứng; cấp phát xuất kho nhiều đợt và ghi nhận xác nhận thực nhận. | Cập nhật tồn kho vật lý, sổ cái biến động kho bất biến, trạng thái phiếu xuất và lịch sử trả nhà cung cấp. |
| Khối Tư vấn AI & Thực đơn cá nhân | Lọc món tránh nguyên liệu dị ứng, che thông tin cá nhân, kiểm tra giới hạn đồng thời trước khi gọi Gemini AI, đối chiếu lại đơn giá và tồn kho, tự chuyển gợi ý quy tắc khi cần. | Trả tối đa 3 phương án thực đơn đã kiểm chứng hoặc lưu/tải thực đơn tự phối của riêng tài khoản khách hàng. |
| Khối Nhân sự, Tiền lương & Báo cáo | Tính công nhật, phụ cấp/khấu trừ có nhật ký thay đổi, đối chiếu mã nhất quán trước khi chốt cố định phiếu lương; tổng hợp Lợi nhuận, Dòng tiền và xuất tệp CSV. | Lưu bảng lương bất biến, dữ liệu biểu đồ tổng quan và báo cáo tài chính đồng bộ giữa các kỳ. |

### 3.2. Bảng 3.2B (Bổ sung theo `Bảng 3.2` tham khảo): Các trường dữ liệu chính trong quy trình đặt tiệc và thanh toán

| Bảng và trường | Kiểu và ràng buộc CSDL | Ý nghĩa thiết kế |
| :--- | :--- | :--- |
| `orders.order_code` | `VARCHAR(50); NOT NULL; UNIQUE` | Mã đơn hiển thị cho khách hàng và gửi đối chiếu với cổng thanh toán, tách biệt khóa chính kỹ thuật. |
| `orders.idempotency_key`, `orders.payload_hash` | `VARCHAR(100) UNIQUE`, `VARCHAR(64)` | Phát hiện yêu cầu gửi lặp do mạng chập chờn và ngăn dùng cùng một khóa gửi lặp cho nội dung đơn khác. |
| `orders.order_status`, `orders.payment_status` | `VARCHAR(30)` có ràng buộc tập giá trị hợp lệ | Tách riêng tiến độ phục vụ tiệc với trạng thái thu tiền và đối soát/hoàn tiền. |
| `orders.payment_expires_at` | `TIMESTAMPTZ NOT NULL` | Mốc hết hạn giữ nguyên liệu tối đa 15 phút (rút ngắn tương ứng nếu đặt sát giờ tiệc). |
| `order_items.unit_price_snapshot`, `line_total` | `NUMERIC(15,2) CHECK (>= 0)` | Lưu nguyên đơn giá tại thời điểm tạo đơn, bảo đảm đơn cũ không đổi tiền khi nhà hàng điều chỉnh giá món về sau. |
| `stock_reservations.order_id`, `status` | `BIGINT UNIQUE FK orders`, tập trạng thái giữ kho | Bảo đảm mỗi đơn có tối đa một phiếu giữ kho tổng, cộng gộp vào phần bị khóa khi tính lượng tồn khả dụng. |
| `payment_transactions.transaction_reference` | `VARCHAR(64) NOT NULL UNIQUE` | Mã tham chiếu giao dịch gắn với phiên SePay, phục vụ tra cứu kết quả trên trang chờ và bỏ qua thông báo lặp. |
| `order_ingredient_consumptions.unit_cost_snapshot`, `total_cost` | `NUMERIC(18,4)`, `NUMERIC(24,4)` | Chốt giá vốn bình quân gia quyền tại lúc thanh toán thành công để tính chính xác Lợi nhuận của từng đơn tiệc. |

---
## Phần 4. Từ điển dữ liệu đầy đủ 40 bảng ứng dụng (`V1`–`V25`)
Phần này thay thế `Bảng 3.10` tóm tắt trong bản thảo bằng đặc tả cấu trúc từng cột của toàn bộ **40** bảng ứng dụng (`41` bảng nếu tính `flyway_schema_history`) theo đúng mẫu `Bảng 3.3–3.26` của báo cáo tham khảo.

### Nhóm 1. Tài khoản, danh mục nền và cấu hình lịch đặt tiệc

#### Bảng 3.10.1: Cấu trúc bảng `users` (nguồn `V1__init_phase1_schema.sql`)

Lưu tài khoản đăng nhập, vai trò hệ thống và thông tin xác thực OTP.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `full_name` | `VARCHAR(120)` | NOT NULL | Họ và tên đầy đủ. |
| `email` | `VARCHAR(150)` | NOT NULL UNIQUE | Địa chỉ thư điện tử. |
| `password_hash` | `VARCHAR(255)` | NOT NULL | Chuỗi mật khẩu đã băm bằng thuật toán BCrypt. |
| `phone` | `VARCHAR(25)` | NULL hợp lệ | Số điện thoại liên hệ. |
| `role` | `VARCHAR(30)` | NOT NULL CHECK (role IN ('ROLE_USER', 'ROLE_EMPLOYEE', 'ROLE_ADMIN')) | Vai trò phân quyền (ROLE_USER, ROLE_EMPLOYEE, ROLE_ADMIN). |
| `active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ cho biết bản ghi còn đang hoạt động hay đã khóa/ẩn. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V21__user_management_enhancements.sql] ALTER: ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ; [V22__order_event_contact_and_email_verification.sql] ALTER: ADD COLUMN IF NOT EXISTS email_verified BOOLEAN NOT NULL DEFAULT TRUE, ADD COLUMN IF NOT EXISTS verification_code VARCHAR(20), ADD COLUMN IF NOT EXISTS verification_expires_at TIMESTAMP WITH TIME ZONE.

#### Bảng 3.10.2: Cấu trúc bảng `dish_categories` (nguồn `V1__init_phase1_schema.sql`)

Lưu nhóm phân loại món ăn phục vụ duyệt thực đơn.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(120)` | NOT NULL | Tên hiển thị của đối tượng. |
| `description` | `VARCHAR(500)` | NULL hợp lệ | Mô tả chi tiết thông tin đối tượng. |
| `display_order` | `INTEGER` | NOT NULL DEFAULT 0 | Thứ tự sắp xếp hiển thị trên giao diện. |
| `active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ cho biết bản ghi còn đang hoạt động hay đã khóa/ẩn. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.3: Cấu trúc bảng `catering_booking_settings` (nguồn `V24__phase8_booking_settings_saved_menus_and_seed.sql`)

Lưu cấu hình đơn bản ghi duy nhất cho giờ phục vụ và sức chứa đặt tiệc.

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

#### Bảng 3.10.4: Cấu trúc bảng `ingredients` (nguồn `V1__init_phase1_schema.sql`)

Lưu danh mục nguyên liệu, tồn kho vật lý và giá vốn bình quân MWAC.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(150)` | NOT NULL | Tên hiển thị của đối tượng. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu (kg, lít, phần, quả...). |
| `min_stock_threshold` | `NUMERIC(12, 3)` | NOT NULL DEFAULT 0 CHECK (min_stock_threshold >= 0) | Ngưỡng tồn tối thiểu để cảnh báo nhập bổ sung. |
| `current_stock` | `NUMERIC(12, 3)` | NOT NULL DEFAULT 0 CHECK (current_stock >= 0) | Số lượng tồn kho vật lý hiện tại. |
| `avg_unit_cost` | `NUMERIC(15, 2)` | NOT NULL DEFAULT 0 CHECK (avg_unit_cost >= 0) | Đơn giá vốn bình quân gia quyền di động hiện hành. |
| `active` | `BOOLEAN` | NOT NULL DEFAULT TRUE | Cờ cho biết bản ghi còn đang hoạt động hay đã khóa/ẩn. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V3__phase2_inventory_suppliers.sql] ALTER: ADD COLUMN version BIGINT NOT NULL DEFAULT 0; [V3__phase2_inventory_suppliers.sql] ALTER: ALTER COLUMN avg_unit_cost TYPE NUMERIC(18, 4).

#### Bảng 3.10.5: Cấu trúc bảng `suppliers` (nguồn `V3__phase2_inventory_suppliers.sql`)

Lưu thông tin liên hệ và trạng thái hợp tác của nhà cung cấp nguyên liệu.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.6: Cấu trúc bảng `stock_receipts` (nguồn `V3__phase2_inventory_suppliers.sql`)

Lưu phiếu nhập kho từ nhà cung cấp kèm trạng thái thanh toán và hủy V25.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT chk_receipt_paid_not_exceed_total CHECK (amount_paid <= total_amount); CONSTRAINT chk_receipt_confirmed_fields CHECK ( (status = 'DRAFT' AND confirmed_at IS NULL) OR (status = 'CONFIRMED' AND confirmed_at IS NOT NULL) ); [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: DROP CONSTRAINT IF EXISTS stock_receipts_status_check; [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: ADD CONSTRAINT stock_receipts_status_check CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')); [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: DROP CONSTRAINT IF EXISTS chk_receipt_confirmed_fields; [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: ADD CONSTRAINT chk_receipt_confirmed_fields CHECK ( (status = 'DRAFT' AND confirmed_at IS NULL) OR (status IN ('CONFIRMED', 'CANCELLED') AND confirmed_at IS NOT NULL) ); [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: ADD COLUMN IF NOT EXISTS cancel_reason_category VARCHAR(40), ADD COLUMN IF NOT EXISTS cancel_reason_detail VARCHAR(1000), ADD COLUMN IF NOT EXISTS cancel_evidence_image_url VARCHAR(500), ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMPTZ, ADD COLUMN IF NOT EXISTS cancelled_by BIGINT REFERENCES users(id), ADD COLUMN IF NOT EXISTS cancelled_by_name VARCHAR(120).

#### Bảng 3.10.7: Cấu trúc bảng `stock_receipt_items` (nguồn `V3__phase2_inventory_suppliers.sql`)

Lưu từng dòng nguyên liệu, số lượng và đơn giá nhập trên phiếu nhập kho.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `receipt_id` | `BIGINT` | NOT NULL REFERENCES stock_receipts(id) ON DELETE CASCADE | Khóa ngoại liên kết tới phiếu nhập kho trong bảng stock_receipts. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `line_no` | `INTEGER` | NOT NULL CHECK (line_no > 0) | Số thứ tự dòng hàng trong phiếu nhập. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu (kg, lít, phần, quả...). |
| `quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity > 0) | Số lượng theo đơn vị tính. |
| `unit_price` | `NUMERIC(15, 2)` | NOT NULL CHECK (unit_price >= 0) | Đơn giá tại thời điểm lập chứng từ. |
| `line_total` | `NUMERIC(15, 2)` | NOT NULL CHECK (line_total >= 0) | Thành tiền của dòng chi tiết. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_receipt_item_ingredient UNIQUE (receipt_id, ingredient_id).

#### Bảng 3.10.8: Cấu trúc bảng `stock_adjustments` (nguồn `V3__phase2_inventory_suppliers.sql`)

Lưu phiếu điều chỉnh kiểm kê tăng hoặc giảm tồn kho kèm lý do.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `quantity_change` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity_change <> 0) | Lượng tăng hoặc giảm kiểm kê (khác 0). |
| `reason` | `VARCHAR(500)` | NOT NULL CHECK (LENGTH(TRIM(reason)) > 0) | Lý do thực hiện thao tác nghiệp vụ. |
| `created_by` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_by_name` | `VARCHAR(120)` | NULL hợp lệ | Ảnh chụp họ tên người tạo tại thời điểm ghi nhận. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

#### Bảng 3.10.9: Cấu trúc bảng `stock_movements` (nguồn `V3__phase2_inventory_suppliers.sql`)

Lưu sổ cái bất biến ghi nhận mọi biến động nhập, xuất và điều chỉnh kho.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT chk_movement_balance CHECK (stock_after = stock_before + quantity_change); CONSTRAINT chk_movement_direction CHECK ( (movement_type = 'IMPORT' AND quantity_change > 0) OR (movement_type = 'EXPORT' AND quantity_change < 0) OR (movement_type = 'ADJUSTMENT') ); [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: DROP CONSTRAINT IF EXISTS stock_movements_reference_type_check; [V25__phase9_receipt_cancel_and_stock_export_requests.sql] ALTER: ADD CONSTRAINT stock_movements_reference_type_check CHECK ( reference_type IN ( 'OPENING_BALANCE', 'STOCK_RECEIPT', 'STOCK_RECEIPT_CANCEL', 'STOCK_ADJUSTMENT', 'STOCK_EXPORT_REQUEST', 'ORDER' ) ).

#### Bảng 3.10.10: Cấu trúc bảng `stock_export_requests` (nguồn `V25__phase9_receipt_cancel_and_stock_export_requests.sql`)

Lưu yêu cầu xuất kho nguyên liệu nhiều đợt phục vụ chế biến hoặc vận hành.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `order_id` | `BIGINT` | REFERENCES orders(id) | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `order_code_snapshot` | `VARCHAR(40)` | NULL hợp lệ | Ảnh chụp mã đơn hàng gắn với yêu cầu xuất kho (nếu có). |
| `recipient_user_id` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người nhận nguyên liệu. |
| `recipient_name` | `VARCHAR(150)` | NOT NULL | Tên người nhận hàng tại bếp hoặc vận chuyển. |
| `recipient_role` | `VARCHAR(100)` | NULL hợp lệ | Vai trò hoặc bộ phận của người nhận. |
| `purpose` | `VARCHAR(500)` | NOT NULL | Mục đích yêu cầu xuất nguyên liệu. |
| `needed_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm cần bàn giao nguyên liệu. |
| `status` | `VARCHAR(30)` | NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'IN_PROGRESS', 'ISSUED_FULL', 'ISSUED_SHORT', 'CONFIRMED_FULL', 'CONFIRMED_SHORT', 'REJECTED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.11: Cấu trúc bảng `stock_export_request_items` (nguồn `V25__phase9_receipt_cancel_and_stock_export_requests.sql`)

Lưu tổng lượng yêu cầu và tổng lượng đã xuất theo từng nguyên liệu.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `request_id` | `BIGINT` | NOT NULL REFERENCES stock_export_requests(id) ON DELETE CASCADE | Khóa ngoại liên kết tới phiếu yêu cầu xuất kho. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu (kg, lít, phần, quả...). |
| `requested_quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (requested_quantity > 0) | Tổng lượng nguyên liệu đề nghị xuất. |
| `issued_quantity` | `NUMERIC(12, 3)` | NOT NULL DEFAULT 0 CHECK (issued_quantity >= 0) | Lượng nguyên liệu đã xuất lũy kế qua các đợt. |
| `note` | `VARCHAR(300)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_export_req_ingredient UNIQUE (request_id, ingredient_id).

#### Bảng 3.10.12: Cấu trúc bảng `stock_export_batches` (nguồn `V25__phase9_receipt_cancel_and_stock_export_requests.sql`)

Lưu từng đợt bàn giao thực tế thuộc một phiếu yêu cầu xuất kho.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `request_id` | `BIGINT` | NOT NULL REFERENCES stock_export_requests(id) ON DELETE CASCADE | Khóa ngoại liên kết tới phiếu yêu cầu xuất kho. |
| `batch_no` | `INTEGER` | NOT NULL CHECK (batch_no > 0) | Số thứ tự đợt xuất trong cùng phiếu (1, 2, ...). |
| `handed_over_to` | `VARCHAR(150)` | NOT NULL | Tên người trực tiếp nhận bàn giao trong đợt. |
| `note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `issued_by` | `BIGINT` | REFERENCES users(id) | Tài khoản thủ kho thực hiện xuất đợt. |
| `issued_by_name` | `VARCHAR(150)` | NOT NULL | Tên thủ kho thực hiện xuất đợt. |
| `issued_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm ghi nhận đợt xuất kho. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_export_batch_no UNIQUE (request_id, batch_no).

#### Bảng 3.10.13: Cấu trúc bảng `stock_export_batch_items` (nguồn `V25__phase9_receipt_cancel_and_stock_export_requests.sql`)

Lưu lượng nguyên liệu và đơn giá vốn snapshot của từng đợt xuất kho.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `batch_id` | `BIGINT` | NOT NULL REFERENCES stock_export_batches(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đợt xuất kho. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu (kg, lít, phần, quả...). |
| `quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity > 0) | Số lượng theo đơn vị tính. |
| `unit_cost_snapshot` | `NUMERIC(18, 4)` | NOT NULL DEFAULT 0 | Đơn giá vốn MWAC tại thời điểm xuất đợt. |

### Nhóm 3. Món ăn, công thức BOM, thực đơn mẫu và thực đơn cá nhân

#### Bảng 3.10.14: Cấu trúc bảng `dishes` (nguồn `V1__init_phase1_schema.sql`)

Lưu món ăn đơn lẻ, giá bán niêm yết và trạng thái phục vụ.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.15: Cấu trúc bảng `recipe_items` (nguồn `V1__init_phase1_schema.sql`)

Lưu định mức nguyên liệu tiêu hao cho một khẩu phần món ăn (BOM).

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `dish_id` | `BIGINT` | NOT NULL REFERENCES dishes(id) ON DELETE CASCADE | Khóa ngoại liên kết tới món ăn trong bảng dishes. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (quantity > 0) | Số lượng theo đơn vị tính. |
| `note` | `VARCHAR(255)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_recipe_dish_ingredient UNIQUE (dish_id, ingredient_id).

#### Bảng 3.10.16: Cấu trúc bảng `menus` (nguồn `V5__phase3_menu_orders_reservation.sql`)

Lưu danh mục các bộ thực đơn mẫu định sẵn theo bàn.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `code` | `VARCHAR(30)` | NOT NULL UNIQUE | Mã nghiệp vụ duy nhất dùng hiển thị và tra cứu. |
| `name` | `VARCHAR(200)` | NOT NULL | Tên hiển thị của đối tượng. |
| `description` | `TEXT` | NULL hợp lệ | Mô tả chi tiết thông tin đối tượng. |
| `image_url` | `VARCHAR(500)` | NULL hợp lệ | Đường dẫn ảnh minh họa lưu trữ. |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'HIDDEN', 'ARCHIVED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.17: Cấu trúc bảng `menu_items` (nguồn `V5__phase3_menu_orders_reservation.sql`)

Lưu danh sách món ăn và số phần mặc định trên mỗi bàn của thực đơn mẫu.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `menu_id` | `BIGINT` | NOT NULL REFERENCES menus(id) ON DELETE CASCADE | Khóa ngoại liên kết tới thực đơn mẫu trong bảng menus. |
| `dish_id` | `BIGINT` | NOT NULL REFERENCES dishes(id) | Khóa ngoại liên kết tới món ăn trong bảng dishes. |
| `quantity_per_table` | `INTEGER` | NOT NULL DEFAULT 1 CHECK (quantity_per_table > 0) | Số lượng phần ăn quy định cho mỗi bàn tiệc. |
| `display_order` | `INTEGER` | NOT NULL DEFAULT 0 | Thứ tự sắp xếp hiển thị trên giao diện. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_menu_dish UNIQUE (menu_id, dish_id).

#### Bảng 3.10.18: Cấu trúc bảng `customer_saved_menus` (nguồn `V24__phase8_booking_settings_saved_menus_and_seed.sql`)

Lưu thực đơn tự phối cá nhân gắn với tài khoản khách hàng.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `user_id` | `BIGINT` | NOT NULL REFERENCES users(id) ON DELETE CASCADE | Khóa ngoại liên kết tới tài khoản trong bảng users. |
| `name` | `VARCHAR(150)` | NOT NULL | Tên hiển thị của đối tượng. |
| `note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `default_table_count` | `INT` | NOT NULL DEFAULT 5 CHECK (default_table_count BETWEEN 1 AND 500) | Số bàn mặc định lưu kèm thực đơn cá nhân. |
| `default_guest_count` | `INT` | NOT NULL DEFAULT 50 CHECK (default_guest_count BETWEEN 1 AND 7500) | Số khách mặc định lưu kèm thực đơn cá nhân. |
| `source` | `VARCHAR(30)` | NOT NULL DEFAULT 'MANUAL' CHECK (source IN ('MANUAL', 'AI_RECOMMENDATION')) | Nguồn tạo thực đơn (MANUAL hoặc AI_RECOMMENDATION). |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.19: Cấu trúc bảng `customer_saved_menu_items` (nguồn `V24__phase8_booking_settings_saved_menus_and_seed.sql`)

Lưu danh sách món ăn và số phần/bàn trong thực đơn cá nhân của khách.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `saved_menu_id` | `BIGINT` | NOT NULL REFERENCES customer_saved_menus(id) ON DELETE CASCADE | Khóa ngoại liên kết tới thực đơn cá nhân của khách hàng. |
| `dish_id` | `BIGINT` | NOT NULL REFERENCES dishes(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới món ăn trong bảng dishes. |
| `quantity_per_table` | `INT` | NOT NULL DEFAULT 1 CHECK (quantity_per_table BETWEEN 1 AND 100) | Số lượng phần ăn quy định cho mỗi bàn tiệc. |
| `display_order` | `INT` | NOT NULL DEFAULT 0 | Thứ tự sắp xếp hiển thị trên giao diện. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_saved_menu_dish UNIQUE (saved_menu_id, dish_id).

### Nhóm 4. Đơn đặt tiệc, giữ chỗ kho và chiến dịch khuyến mãi

#### Bảng 3.10.20: Cấu trúc bảng `orders` (nguồn `V5__phase3_menu_orders_reservation.sql`)

Lưu đơn đặt tiệc, ảnh chụp tổng tiền, lịch phục vụ, vị trí bản đồ và trạng thái.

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
| `menu_name_snapshot` | `VARCHAR(200)` | NULL hợp lệ | Ảnh chụp tên thực đơn mẫu (nếu đặt theo mẫu). |
| `total_amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (total_amount >= 0) | Tổng thanh toán cuối cùng sau giảm giá (VNĐ). |
| `order_status` | `VARCHAR(30)` | NOT NULL DEFAULT 'PENDING_PAYMENT' CHECK (order_status IN ('PENDING_PAYMENT', 'PAID', 'PREPARING', 'COMPLETED', 'CANCELLED', 'EXPIRED')) | Tiến độ xử lý đơn (PENDING_PAYMENT..COMPLETED, CANCELLED, EXPIRED). |
| `payment_status` | `VARCHAR(30)` | NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PARTIALLY_PAID', 'PAID', 'REFUNDED')) | Trạng thái thanh toán của chứng từ. |
| `payment_expires_at` | `TIMESTAMPTZ` | NOT NULL | Mốc hết hạn giữ chỗ nguyên liệu tối đa 15 phút. |
| `idempotency_key` | `VARCHAR(100)` | UNIQUE | Khóa chống gửi trùng lặp từ phía client. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V7__order_location_guest_count.sql] ALTER: ADD COLUMN IF NOT EXISTS event_location VARCHAR(255); [V7__order_location_guest_count.sql] ALTER: ADD COLUMN IF NOT EXISTS guest_count INTEGER; [V8__order_payload_hash.sql] ALTER: ADD COLUMN IF NOT EXISTS payload_hash VARCHAR(64); [V8__order_payload_hash.sql] ALTER: ADD COLUMN IF NOT EXISTS is_custom_items BOOLEAN NOT NULL DEFAULT FALSE; [V9__payment_settlement.sql] ALTER: DROP CONSTRAINT IF EXISTS orders_payment_status_check; [V9__payment_settlement.sql] ALTER: ADD CONSTRAINT orders_payment_status_check CHECK (payment_status IN ('UNPAID','PARTIALLY_PAID','PAID','REFUNDED','PAYMENT_REVIEW')); [V13__order_map_coordinates.sql] ALTER: ADD COLUMN event_latitude NUMERIC(9,6), ADD COLUMN event_longitude NUMERIC(9,6), ADD CONSTRAINT orders_event_coordinates_check CHECK ( (event_latitude IS NULL AND event_longitude IS NULL) OR (event_latitude IS NOT NULL AND event_longitude IS NOT NULL AND event_latitude BETWEEN -90 AND 90 AND event_longitude BETWEEN -180 AND 180) ); [V20__phase7_reporting_and_expenses.sql] ALTER: ADD COLUMN IF NOT EXISTS paid_at TIMESTAMPTZ; [V22__order_event_contact_and_email_verification.sql] ALTER: ADD COLUMN IF NOT EXISTS contact_name VARCHAR(120), ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(25); [V23__create_vouchers_table.sql] ALTER: ADD COLUMN IF NOT EXISTS voucher_code VARCHAR(50) NULL; [V23__create_vouchers_table.sql] ALTER: ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(15, 2) NOT NULL DEFAULT 0 CHECK (discount_amount >= 0); [V23__create_vouchers_table.sql] ALTER: ADD COLUMN IF NOT EXISTS subtotal_amount NUMERIC(15, 2) NULL.

#### Bảng 3.10.21: Cấu trúc bảng `order_items` (nguồn `V5__phase3_menu_orders_reservation.sql`)

Lưu ảnh chụp tên món, đơn giá và số lượng của từng món tại thời điểm đặt đơn.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_order_dish UNIQUE (order_id, dish_id).

#### Bảng 3.10.22: Cấu trúc bảng `stock_reservations` (nguồn `V5__phase3_menu_orders_reservation.sql`)

Lưu phiếu giữ nguyên liệu tạm thời gắn 1-1 với mỗi đơn đặt tiệc.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL UNIQUE REFERENCES orders(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `status` | `VARCHAR(20)` | NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE', 'RELEASED', 'FULFILLED', 'EXPIRED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm tự động hết hiệu lực giữ kho. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `released_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm giải phóng hoặc tiêu hao giữ kho. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V9__payment_settlement.sql] ALTER: DROP CONSTRAINT IF EXISTS stock_reservations_status_check; [V9__payment_settlement.sql] ALTER: ADD CONSTRAINT stock_reservations_status_check CHECK (status IN ('ACTIVE','RELEASED','FULFILLED','EXPIRED','CONSUMED')).

#### Bảng 3.10.23: Cấu trúc bảng `stock_reservation_items` (nguồn `V5__phase3_menu_orders_reservation.sql`)

Lưu lượng nguyên liệu bị giữ chi tiết theo từng mặt hàng trong thời hạn chờ.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `reservation_id` | `BIGINT` | NOT NULL REFERENCES stock_reservations(id) ON DELETE CASCADE | Khóa ngoại liên kết tới phiếu giữ kho trong bảng stock_reservations. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `reserved_quantity` | `NUMERIC(12, 3)` | NOT NULL CHECK (reserved_quantity > 0) | Lượng nguyên liệu bị khóa giữ cho đơn. |
| `unit` | `VARCHAR(30)` | NOT NULL | Đơn vị tính của nguyên liệu (kg, lít, phần, quả...). |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_reservation_ingredient UNIQUE (reservation_id, ingredient_id).

#### Bảng 3.10.24: Cấu trúc bảng `order_status_histories` (nguồn `V5__phase3_menu_orders_reservation.sql`)

Lưu vết lịch sử chuyển đổi trạng thái đơn tiệc và người thực hiện.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `from_status` | `VARCHAR(30)` | NULL hợp lệ | Trạng thái trước khi chuyển. |
| `to_status` | `VARCHAR(30)` | NOT NULL | Trạng thái mới sau khi chuyển. |
| `changed_by` | `BIGINT` | REFERENCES users(id) | Tài khoản thực hiện chuyển trạng thái. |
| `changed_by_name` | `VARCHAR(120)` | NOT NULL DEFAULT 'SYSTEM' | Tên người thực hiện hoặc SYSTEM. |
| `reason` | `VARCHAR(500)` | NULL hợp lệ | Lý do thực hiện thao tác nghiệp vụ. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

#### Bảng 3.10.25: Cấu trúc bảng `vouchers` (nguồn `V23__create_vouchers_table.sql`)

Lưu cấu hình chiến dịch mã giảm giá theo tỷ lệ phần trăm hoặc số tiền cố định.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.26: Cấu trúc bảng `voucher_usages` (nguồn `V23__create_vouchers_table.sql`)

Lưu lịch sử sử dụng mã giảm giá gắn với từng đơn hàng và khách hàng.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `voucher_id` | `BIGINT` | NOT NULL REFERENCES vouchers(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới mã giảm giá đã áp dụng. |
| `user_id` | `BIGINT` | NULL REFERENCES users(id) ON DELETE SET NULL | Khóa ngoại liên kết tới tài khoản trong bảng users. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) ON DELETE CASCADE | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `discount_amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (discount_amount >= 0) | Số tiền giảm thực tế ghi nhận trên đơn hàng. |
| `used_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm ghi nhận lượt sử dụng. |

### Nhóm 5. Thanh toán SePay, tiêu hao nguyên liệu, hàng đợi email và AI

#### Bảng 3.10.27: Cấu trúc bảng `payment_transactions` (nguồn `V9__payment_settlement.sql`)

Lưu các phiên giao dịch thanh toán SePay và kết quả đối soát ngoại lệ.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `provider` | `VARCHAR(20)` | NOT NULL DEFAULT 'VNPAY' | Cổng thanh toán tích hợp (mặc định SEPAY từ V14). |
| `transaction_reference` | `VARCHAR(64)` | NOT NULL UNIQUE | Mã tham chiếu giao dịch nội bộ duy nhất. |
| `provider_transaction_no` | `VARCHAR(30)` | NULL hợp lệ | Mã giao dịch trả về từ cổng thanh toán. |
| `amount` | `NUMERIC(15,2)` | NOT NULL CHECK(amount>0) | Giá trị tiền tệ của giao dịch hoặc khoản mục (VNĐ). |
| `currency` | `VARCHAR(3)` | NOT NULL DEFAULT 'VND' | Đơn vị tiền tệ (VND). |
| `status` | `VARCHAR(30)` | NOT NULL CHECK(status IN ('PENDING','SUCCESS','FAILED','CANCELLED','EXPIRED','REVIEW_REQUIRED')) | Trạng thái hiện tại trong vòng đời nghiệp vụ. |
| `response_code` | `VARCHAR(2)` | NULL hợp lệ | Mã phản hồi cổng thanh toán (00 khi thành công). |
| `transaction_status` | `VARCHAR(2)` | NULL hợp lệ | Mã trạng thái giao dịch tại cổng (00 khi khớp). |
| `bank_code` | `VARCHAR(20)` | NULL hợp lệ | Mã ngân hàng hoặc phương thức thanh toán. |
| `pay_date` | `VARCHAR(14)` | NULL hợp lệ | Chuỗi thời gian thanh toán do cổng trả về. |
| `payment_url` | `TEXT` | NOT NULL | Đường dẫn hoặc biểu mẫu checkout gửi tới cổng. |
| `failure_reason` | `VARCHAR(500)` | NULL hợp lệ | Lý do thất bại hoặc ghi chú đối soát ngoại lệ. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm cập nhật bản ghi gần nhất. |
| `paid_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm xác nhận hoàn tất thanh toán. |
| `expires_at` | `TIMESTAMPTZ` | NOT NULL | Thời điểm hết hiệu lực phiên thanh toán. |
| `last_queried_at` | `TIMESTAMPTZ` | NULL hợp lệ | Lần gần nhất Admin truy vấn trạng thái từ cổng SePay. |
| `query_count` | `INTEGER` | NOT NULL DEFAULT 0 | Tổng số lượt truy vấn lại cổng thanh toán. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V11__payment_review_resolution.sql] ALTER: DROP CONSTRAINT payment_transactions_status_check; [V11__payment_review_resolution.sql] ALTER: ADD CONSTRAINT payment_transactions_status_check CHECK (status IN ('PENDING','SUCCESS','FAILED','CANCELLED','EXPIRED','REVIEW_REQUIRED','REVIEW_CLOSED')); [V14__sepay_checkout.sql] ALTER: ALTER COLUMN provider SET DEFAULT 'SEPAY'; [V14__sepay_checkout.sql] ALTER: ALTER COLUMN provider_transaction_no TYPE VARCHAR(100).

#### Bảng 3.10.28: Cấu trúc bảng `order_ingredient_consumptions` (nguồn `V9__payment_settlement.sql`)

Lưu lượng nguyên liệu thực tế trừ kho và đơn giá vốn tại lúc đơn PAID.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `order_id` | `BIGINT` | NOT NULL REFERENCES orders(id) | Khóa ngoại liên kết tới đơn tiệc trong bảng orders. |
| `ingredient_id` | `BIGINT` | NOT NULL REFERENCES ingredients(id) | Khóa ngoại liên kết tới nguyên liệu trong bảng ingredients. |
| `quantity_used` | `NUMERIC(12,3)` | NOT NULL CHECK(quantity_used>0) | Tổng lượng nguyên liệu đã tiêu hao cho đơn. |
| `unit_cost_snapshot` | `NUMERIC(18,4)` | NOT NULL CHECK(unit_cost_snapshot>=0) | Đơn giá vốn MWAC chụp lại tại lúc quyết toán. |
| `total_cost` | `NUMERIC(24,4)` | NOT NULL CHECK(total_cost>=0) | Thành tiền giá vốn tiêu hao của nguyên liệu trong đơn. |
| `recorded_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm chốt bản ghi tiêu hao. |

*Ràng buộc cấp bảng và bổ sung qua migration:* UNIQUE(order_id,ingredient_id).

#### Bảng 3.10.29: Cấu trúc bảng `payment_notification_logs` (nguồn `V9__payment_settlement.sql`)

Lưu nhật ký tiếp nhận IPN, truy vấn SePay và thao tác đối soát thủ công.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `transaction_reference` | `VARCHAR(64)` | NULL hợp lệ | Mã tham chiếu giao dịch liên quan. |
| `source` | `VARCHAR(20)` | NOT NULL | Nguồn ghi nhận log (IPN, QUERY, ADMIN_RESOLVE). |
| `result_code` | `VARCHAR(20)` | NOT NULL | Mã kết quả xử lý đối soát. |
| `detail` | `VARCHAR(500)` | NULL hợp lệ | Thông điệp mô tả kết quả xử lý. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

#### Bảng 3.10.30: Cấu trúc bảng `email_outbox` (nguồn `V10__email_outbox.sql`)

Lưu hàng đợi gửi email bất đồng bộ theo cơ chế Outbox.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `sent_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm gửi email thành công. |
| `next_attempt_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Mốc thời gian được phép thử gửi lại kế tiếp. |
| `lease_until` | `TIMESTAMPTZ` | NULL hợp lệ | Thời hạn khóa xử lý (5 phút) tránh hai worker gửi trùng. |
| `claim_token` | `VARCHAR(36)` | NULL hợp lệ | Mã nhận diện phiên xử lý giữ khóa bản ghi. |

*Ràng buộc cấp bảng và bổ sung qua migration:* UNIQUE(order_id,event_type).

#### Bảng 3.10.31: Cấu trúc bảng `ai_recommendation_usage` (nguồn `V15__ai_recommendation_usage.sql`)

Lưu nhật ký gọi mô hình Gemini AI, số token và thời gian phản hồi.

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
| `created_at` | `TIMESTAMP WITH TIME ZONE` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

### Nhóm 6. Nhân sự, chấm công, kỳ lương và chi phí vận hành

#### Bảng 3.10.32: Cấu trúc bảng `employees` (nguồn `V16__phase6_hr_payroll.sql`)

Lưu hồ sơ nhân sự vận hành và liên kết tùy chọn tới tài khoản đăng nhập.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.33: Cấu trúc bảng `attendances` (nguồn `V16__phase6_hr_payroll.sql`)

Lưu bảng chấm công hằng ngày theo từng nhân viên.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `employee_id` | `BIGINT` | NOT NULL REFERENCES employees(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới hồ sơ nhân viên trong bảng employees. |
| `work_date` | `DATE` | NOT NULL | Ngày chấm công. |
| `attendance_status` | `VARCHAR(20)` | NOT NULL CHECK (attendance_status IN ('PRESENT', 'HALF_DAY', 'ABSENT')) | Trạng thái công nhật (PRESENT, HALF_DAY, ABSENT). |
| `work_units` | `NUMERIC(3, 1)` | NOT NULL CHECK (work_units IN (0.0, 0.5, 1.0)) | Hệ số ngày công quy đổi (1.0, 0.5 hoặc 0.0). |
| `note` | `TEXT` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `VARCHAR(120)` | NULL hợp lệ | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_attendance_employee_date UNIQUE (employee_id, work_date).

#### Bảng 3.10.34: Cấu trúc bảng `payroll_periods` (nguồn `V16__phase6_hr_payroll.sql`)

Lưu kỳ tính lương hằng tháng và số công chuẩn.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_payroll_period_year_month UNIQUE (year, month).

#### Bảng 3.10.35: Cấu trúc bảng `payroll_adjustments` (nguồn `V16__phase6_hr_payroll.sql`)

Lưu các khoản phụ cấp hoặc khấu trừ phát sinh trong kỳ lương.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `employee_id` | `BIGINT` | NOT NULL REFERENCES employees(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới hồ sơ nhân viên trong bảng employees. |
| `payroll_period_id` | `BIGINT` | NOT NULL REFERENCES payroll_periods(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới kỳ tính lương. |
| `adjustment_type` | `VARCHAR(20)` | NOT NULL CHECK (adjustment_type IN ('ALLOWANCE', 'DEDUCTION')) | Loại điều chỉnh (ALLOWANCE cộng, DEDUCTION trừ). |
| `name` | `VARCHAR(150)` | NOT NULL | Tên hiển thị của đối tượng. |
| `amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (amount > 0) | Giá trị tiền tệ của giao dịch hoặc khoản mục (VNĐ). |
| `note` | `TEXT` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `VARCHAR(120)` | NULL hợp lệ | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V17__add_updated_by_to_payroll_adjustments.sql] ALTER: ADD COLUMN IF NOT EXISTS updated_by VARCHAR(120).

#### Bảng 3.10.36: Cấu trúc bảng `payrolls` (nguồn `V16__phase6_hr_payroll.sql`)

Lưu phiếu lương đã chốt snapshot cho từng nhân viên trong kỳ lương.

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
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

*Ràng buộc cấp bảng và bổ sung qua migration:* CONSTRAINT uq_payroll_employee_period UNIQUE (employee_id, payroll_period_id).

#### Bảng 3.10.37: Cấu trúc bảng `salary_payments` (nguồn `V16__phase6_hr_payroll.sql`)

Lưu chứng từ ghi nhận giải ngân thanh toán phiếu lương.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `payroll_id` | `BIGINT` | NOT NULL UNIQUE REFERENCES payrolls(id) ON DELETE RESTRICT | Khóa ngoại liên kết tới phiếu lương được chi trả. |
| `amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (amount >= 0) | Giá trị tiền tệ của giao dịch hoặc khoản mục (VNĐ). |
| `payment_date` | `DATE` | NOT NULL | Ngày thực hiện thanh toán. |
| `payment_method` | `VARCHAR(30)` | NOT NULL CHECK (payment_method IN ('CASH', 'BANK_TRANSFER')) | Hình thức thanh toán (CASH hoặc BANK_TRANSFER). |
| `note` | `TEXT` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `recorded_by` | `VARCHAR(120)` | NULL hợp lệ | Tài khoản ghi nhận giao dịch chi trả lương. |
| `recorded_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm ghi nhận thanh toán lương. |

#### Bảng 3.10.38: Cấu trúc bảng `payroll_adjustment_audits` (nguồn `V18__create_payroll_adjustment_audits.sql`)

Lưu vết kiểm toán mọi thao tác thêm, sửa, xóa điều chỉnh lương.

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
| `created_at` | `TIMESTAMP WITH TIME ZONE` | DEFAULT NOW() | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

*Ràng buộc cấp bảng và bổ sung qua migration:* [V19__widen_adjustment_audit_note.sql] ALTER: ALTER COLUMN note TYPE TEXT; [V19__widen_adjustment_audit_note.sql] ALTER: ADD COLUMN IF NOT EXISTS audit_detail TEXT.

#### Bảng 3.10.39: Cấu trúc bảng `operating_expenses` (nguồn `V20__phase7_reporting_and_expenses.sql`)

Lưu các khoản chi phí vận hành ngoài nguyên liệu và tiền lương.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `expense_code` | `VARCHAR(50)` | NOT NULL UNIQUE | Mã chứng từ chi phí vận hành. |
| `name` | `VARCHAR(200)` | NOT NULL | Tên hiển thị của đối tượng. |
| `category` | `VARCHAR(50)` | NOT NULL CHECK (category IN ('RENT', 'UTILITIES', 'MARKETING', 'CLEANING', 'OTHER')) | Nhóm chi phí (RENT, UTILITIES, MARKETING, CLEANING, OTHER). |
| `amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (amount > 0) | Giá trị tiền tệ của giao dịch hoặc khoản mục (VNĐ). |
| `incurred_date` | `DATE` | NOT NULL | Ngày phát sinh khoản chi phí. |
| `payment_status` | `VARCHAR(20)` | NOT NULL DEFAULT 'UNPAID' CHECK (payment_status IN ('UNPAID', 'PAID')) | Trạng thái thanh toán của chứng từ. |
| `paid_at` | `TIMESTAMPTZ` | NULL hợp lệ | Thời điểm thanh toán chi phí vận hành. |
| `note` | `VARCHAR(1000)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |
| `updated_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm cập nhật bản ghi gần nhất. |

#### Bảng 3.10.40: Cấu trúc bảng `supplier_payments` (nguồn `V20__phase7_reporting_and_expenses.sql`)

Lưu chứng từ thanh toán công nợ cho phiếu nhập hàng của nhà cung cấp.

| Trường | Kiểu dữ liệu | Ràng buộc | Ý nghĩa |
| :--- | :--- | :--- | :--- |
| `id` | `BIGSERIAL` | PRIMARY KEY | Khóa chính định danh tự tăng của bản ghi. |
| `stock_receipt_id` | `BIGINT` | NOT NULL REFERENCES stock_receipts(id) | Khóa ngoại liên kết tới phiếu nhập kho được chi trả. |
| `supplier_id` | `BIGINT` | NOT NULL REFERENCES suppliers(id) | Khóa ngoại liên kết tới nhà cung cấp trong bảng suppliers. |
| `amount` | `NUMERIC(15, 2)` | NOT NULL CHECK (amount > 0) | Giá trị tiền tệ của giao dịch hoặc khoản mục (VNĐ). |
| `payment_date` | `DATE` | NOT NULL | Ngày thực hiện thanh toán. |
| `payment_method` | `VARCHAR(30)` | NOT NULL DEFAULT 'BANK_TRANSFER' CHECK (payment_method IN ('CASH', 'BANK_TRANSFER')) | Hình thức thanh toán (CASH hoặc BANK_TRANSFER). |
| `note` | `VARCHAR(500)` | NULL hợp lệ | Ghi chú nghiệp vụ bổ sung. |
| `created_by` | `BIGINT` | REFERENCES users(id) | Khóa ngoại trỏ tới tài khoản người tạo. |
| `created_at` | `TIMESTAMPTZ` | NOT NULL DEFAULT CURRENT_TIMESTAMP | Thời điểm khởi tạo bản ghi (UTC/múi giờ hệ thống). |

---

## Phần 5. Bảng thiết kế API và Phụ lục C (theo mẫu `Bảng 3.28–3.30` và `Phụ lục C`)

### 5.1. Bảng 3.13B (Bổ sung theo `Bảng 3.28` tham khảo): Các bước xử lý yêu cầu đặt tiệc (`POST /api/v1/orders`)

| Bước | Nội dung xử lý trên máy chủ |
| :--- | :--- |
| 1. Kiểm tra định danh và chống gửi trùng | Xác định tài khoản khách hàng đang đăng nhập; đối chiếu mã băm nội dung đơn với khóa chống gửi trùng. Nếu trùng khóa và khớp nội dung thì trả lại đơn hàng đã tạo trước đó; nếu khác nội dung hoặc khác tài khoản thì từ chối yêu cầu. |
| 2. Kiểm tra quy mô, lịch và sức chứa | Kiểm tra số bàn (`1` đến `500`), số khách (`4` đến `15` khách mỗi bàn), thời gian tổ chức cách hiện tại tối thiểu theo cấu hình (mặc định `24` giờ), nằm trong khung giờ phục vụ và khóa kiểm tra giới hạn số đơn nhận theo ngày và theo ca. |
| 3. Xác thực thực đơn và tính tổng tiền | Tải thông tin món ăn đang mở bán kèm công thức nguyên liệu; tính lại đơn giá từng món từ bảng giá hiện hành trên máy chủ, đối chiếu với giá dự toán nếu có và kiểm tra điều kiện áp mã ưu đãi (đơn tối thiểu, tổng lượt và lượt mỗi tài khoản). |
| 4. Khóa giữ nguyên liệu đồng thời | Cộng gộp tổng nhu cầu từng nguyên liệu từ định mức khẩu phần; khóa xử lý các dòng nguyên liệu theo thứ tự nhất định để tránh tranh chấp, bảo đảm lượng tồn vật lý trừ phần đang giữ chỗ còn hiệu lực vẫn đủ đáp ứng đơn mới. |
| 5. Lưu đơn và giữ chỗ nguyên tử | Lưu đơn mới ở trạng thái Chờ thanh toán (Chưa thu tiền, giữ kho tối đa 15 phút), chụp chi tiết đơn giá từng món, tạo phiếu giữ nguyên liệu, ghi lượt dùng ưu đãi và dòng đầu tiên trong lịch sử trạng thái đơn. |
| 6. Phản hồi kết quả | Trả kết quả tạo đơn thành công kèm mã đơn hàng, tổng thanh toán, chi tiết món ăn, danh sách giữ nguyên liệu và mốc hết hạn thanh toán. |

### 5.2. Bảng 3.13C (Bổ sung theo `Bảng 3.29` tham khảo): Dữ liệu vào và kết quả các nhóm API nghiệp vụ

| Nhóm API nghiệp vụ | Dữ liệu đầu vào chính | Xử lý và kết quả trả về |
| :--- | :--- | :--- |
| Gợi ý thực đơn AI (`POST /api/v1/ai/menu/recommendations`) | Số bàn, số khách, ngân sách tối đa, khẩu vị ưu tiên và các từ khóa kiêng/dị ứng. | Lọc món mở bán tránh nguyên liệu dị ứng (kể cả không dấu), che thông tin cá nhân, gọi Gemini AI hoặc chuyển bộ phối dự phòng theo quy tắc khi cần; trả tối đa 3 thực đơn đã kiểm tra giá và tồn kho. |
| Thanh toán & IPN SePay (`POST /payments/sepay/create`, `/sepay/ipn`) | Mã đơn hàng (khi mở cổng) hoặc thông báo kết quả giao dịch kèm khóa xác thực từ SePay. | Tạo biểu mẫu thanh toán ký bảo mật gửi sang SePay Sandbox; khi nhận thông báo hợp lệ sẽ khóa đơn và nguyên liệu, trừ tồn vật lý, lưu giá vốn tiêu hao, chuyển đơn sang Đã thanh toán và hẹn gửi thư. |
| Hủy đơn chờ (`POST /orders/{id}/cancel`) | Mã đơn hàng và lý do hủy (tùy chọn). | Kiểm tra quyền chủ đơn hoặc Quản trị viên, đơn đang chờ thanh toán chưa quá hạn và không có phiên thanh toán đang chờ hiệu lực; chuyển đơn sang Đã hủy, hoàn giữ kho và lượt ưu đãi. |
| Xuất kho nhiều đợt (`POST /inventory/export-requests/*/batches`) | Mã phiếu xuất, danh sách nguyên liệu kèm số lượng từng đợt và người nhận bàn giao. | Kiểm tra lượng tồn vật lý đủ lượng xuất dưới khóa xử lý, trừ tồn kho, ghi nhận sổ biến động xuất và cập nhật số lượng lũy kế qua từng đợt. |
| Chốt kỳ lương (`POST /admin/payroll-periods/{id}/finalize`) | Mã kỳ lương và mã kiểm soát nhất quán lấy từ bản xem trước bảng lương. | Đối chiếu bảo đảm số công và phụ cấp/khấu trừ không bị sửa kể từ lúc xem trước, kiểm tra không có nhân viên thực lĩnh âm, sau đó lưu cố định bản chụp từng phiếu lương. |

### 5.3. Bảng 3.11B (Bổ sung đối chiếu `Bảng 3.30` tham khảo): Hệ thống mã phản hồi HTTP thống nhất

| Mã HTTP | Ý nghĩa trong BanquetHub | Tình huống phát sinh điển hình |
| :--- | :--- | :--- |
| `200 OK` | Đọc, cập nhật hoặc xử lý nghiệp vụ thành công | Lấy danh mục, xem dự toán thực đơn, hủy đơn hợp lệ, đối soát giao dịch, xuất tệp CSV báo cáo. |
| `201 Created` | Tạo mới tài nguyên thành công | Đăng ký tài khoản, tạo đơn đặt tiệc mới, tạo phiếu nhập kho, lập kỳ lương mới. |
| `400 Bad Request` | Lỗi dữ liệu đầu vào hoặc vi phạm quy tắc nghiệp vụ | Thiếu tồn kho khả dụng, đặt dưới 24 giờ, ngoài ca phục vụ, chuyển sai thứ tự trạng thái đơn, sửa kỳ lương đã chốt. |
| `401 Unauthorized` | Thiếu hoặc sai thông tin xác thực | Gọi chức năng cần đăng nhập khi chưa có phiên hợp lệ, phiên hết hạn hoặc thông báo IPN SePay sai khóa bảo mật. |
| `403 Forbidden` | Đã đăng nhập nhưng thiếu vai trò hoặc không phải chủ tài nguyên | Khách hàng gọi chức năng quản trị, nhân viên gọi mục thanh toán, khách xem hoặc hủy đơn của người khác. |
| `404 Not Found` | Không tìm thấy bản ghi theo mã định danh | Truy vấn đơn hàng, món ăn, phiếu nhập hoặc thực đơn cá nhân không tồn tại. |
| `409 Conflict` | Xung đột trạng thái hoặc dữ liệu duy nhất | Gửi trùng khóa chống lặp nhưng khác nội dung đơn, sai lệch số liệu xem trước khi chốt lương, hết suất đơn theo ca/ngày. |
| `429 Too Many Requests` | Vượt giới hạn tần suất gọi dịch vụ | Gọi gợi ý AI vượt hạn mức theo tài khoản hoặc truy vấn lại cổng SePay chưa đủ khoảng cách 30 giây. |

### 5.4. Phụ lục C (Bổ sung mới): Danh mục đầy đủ 199 ánh xạ API trên 38 Controller

#### Bảng C.1: API khu vực Quản trị viên, Nhân viên và Quản lý kho vận
| STT | Phương thức | Tuyến đường dẫn | Controller | Cơ chế kiểm soát truy cập |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/v1/admin/attendance` | `AdminAttendanceController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 2 | `GET` | `/api/v1/admin/attendance/summary` | `AdminAttendanceController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 3 | `PUT` | `/api/v1/admin/attendance/{employeeId}/{date}` | `AdminAttendanceController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 4 | `POST` | `/api/v1/admin/attendance/bulk` | `AdminAttendanceController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 5 | `GET` | `/api/v1/admin/catalog/categories` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 6 | `POST` | `/api/v1/admin/catalog/categories` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 7 | `GET` | `/api/v1/admin/catalog/ingredients` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 8 | `POST` | `/api/v1/admin/catalog/ingredients` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 9 | `PUT` | `/api/v1/admin/catalog/ingredients/{id}` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 10 | `GET` | `/api/v1/admin/catalog/dishes` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 11 | `GET` | `/api/v1/admin/catalog/dishes/{id}` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 12 | `POST` | `/api/v1/admin/catalog/dishes` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 13 | `PUT` | `/api/v1/admin/catalog/dishes/{id}` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 14 | `PATCH` | `/api/v1/admin/catalog/dishes/{id}/status` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 15 | `PUT` | `/api/v1/admin/catalog/dishes/{id}/recipe` | `AdminCatalogController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 16 | `GET` | `/api/v1/admin/employees` | `AdminEmployeeController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 17 | `GET` | `/api/v1/admin/employees/{id}` | `AdminEmployeeController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 18 | `POST` | `/api/v1/admin/employees` | `AdminEmployeeController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 19 | `PUT` | `/api/v1/admin/employees/{id}` | `AdminEmployeeController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 20 | `PATCH` | `/api/v1/admin/employees/{id}/status` | `AdminEmployeeController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 21 | `GET` | `/api/v1/employee/me` | `EmployeeSelfServiceController.java` | Nhân viên hoặc Quản trị viên |
| 22 | `GET` | `/api/v1/employee/me/attendance` | `EmployeeSelfServiceController.java` | Nhân viên hoặc Quản trị viên |
| 23 | `GET` | `/api/v1/employee/me/payrolls` | `EmployeeSelfServiceController.java` | Nhân viên hoặc Quản trị viên |
| 24 | `GET` | `/api/v1/employee/me/payrolls/{id}` | `EmployeeSelfServiceController.java` | Nhân viên hoặc Quản trị viên |
| 25 | `GET` | `/api/v1/admin/expenses` | `ExpenseController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 26 | `GET` | `/api/v1/admin/expenses/summary` | `ExpenseController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 27 | `GET` | `/api/v1/admin/expenses/categories` | `ExpenseController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 28 | `GET` | `/api/v1/admin/expenses/{id}` | `ExpenseController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 29 | `POST` | `/api/v1/admin/expenses` | `ExpenseController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 30 | `PUT` | `/api/v1/admin/expenses/{id}` | `ExpenseController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 31 | `PATCH` | `/api/v1/admin/expenses/{id}/pay` | `ExpenseController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 32 | `DELETE` | `/api/v1/admin/expenses/{id}` | `ExpenseController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 33 | `GET` | `/api/v1/admin/inventory/overview` | `AdminInventoryController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 34 | `GET` | `/api/v1/admin/inventory/ingredients` | `AdminInventoryController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 35 | `GET` | `/api/v1/admin/inventory/ingredients/{id}` | `AdminInventoryController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 36 | `DELETE` | `/api/v1/admin/inventory/ingredients/{id}` | `AdminInventoryController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 37 | `GET` | `/api/v1/admin/inventory/low-stock` | `AdminInventoryController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 38 | `POST` | `/api/v1/admin/inventory/adjustments` | `AdminInventoryController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 39 | `GET` | `/api/v1/admin/inventory/movements` | `AdminInventoryController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 40 | `GET` | `/api/v1/admin/stock-receipts` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 41 | `GET` | `/api/v1/admin/stock-receipts/{id}` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 42 | `POST` | `/api/v1/admin/stock-receipts` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 43 | `PUT` | `/api/v1/admin/stock-receipts/{id}` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 44 | `DELETE` | `/api/v1/admin/stock-receipts/{id}` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 45 | `POST` | `/api/v1/admin/stock-receipts/{id}/confirm` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 46 | `POST` | `/api/v1/admin/stock-receipts/{id}/cancel` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 47 | `POST` | `/api/v1/admin/stock-receipts/{id}/payments` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 48 | `GET` | `/api/v1/admin/stock-receipts/{id}/pdf` | `AdminStockReceiptController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 49 | `GET` | `/api/v1/inventory/export-requests/ingredients` | `StockExportRequestController.java` | Quản trị viên hoặc Nhân viên |
| 50 | `GET` | `/api/v1/inventory/export-requests` | `StockExportRequestController.java` | Đã đăng nhập hợp lệ |
| 51 | `GET` | `/api/v1/inventory/export-requests/{id}` | `StockExportRequestController.java` | Quản trị viên hoặc Nhân viên |
| 52 | `POST` | `/api/v1/inventory/export-requests` | `StockExportRequestController.java` | Đã đăng nhập hợp lệ |
| 53 | `POST` | `/api/v1/inventory/export-requests/{id}/confirm-receipt` | `StockExportRequestController.java` | Quản trị viên hoặc Nhân viên |
| 54 | `POST` | `/api/v1/admin/inventory/export-requests/{id}/batches` | `StockExportRequestController.java` | Quản trị viên (kiểm tra vai trò theo tuyến) |
| 55 | `POST` | `/api/v1/admin/inventory/export-requests/{id}/complete` | `StockExportRequestController.java` | Quản trị viên (kiểm tra vai trò theo tuyến) |
| 56 | `POST` | `/api/v1/admin/inventory/export-requests/{id}/reject` | `StockExportRequestController.java` | Quản trị viên (kiểm tra vai trò theo tuyến) |
| 57 | `GET` | `/api/v1/admin/menus` | `AdminMenuController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 58 | `GET` | `/api/v1/admin/menus/{id}` | `AdminMenuController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 59 | `POST` | `/api/v1/admin/menus` | `AdminMenuController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 60 | `PUT` | `/api/v1/admin/menus/{id}` | `AdminMenuController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 61 | `PATCH` | `/api/v1/admin/menus/{id}/status` | `AdminMenuController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 62 | `GET` | `/api/v1/admin/notifications` | `AdminNotificationController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 63 | `POST` | `/api/v1/admin/notifications/{id}/retry` | `AdminNotificationController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 64 | `GET` | `/api/v1/admin/booking-settings` | `AdminBookingSettingsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 65 | `PUT` | `/api/v1/admin/booking-settings` | `AdminBookingSettingsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 66 | `GET` | `/api/v1/admin/orders` | `AdminOrderController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 67 | `GET` | `/api/v1/admin/orders/{id}` | `AdminOrderController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 68 | `POST` | `/api/v1/admin/orders/{id}/cancel` | `AdminOrderController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 69 | `GET` | `/api/v1/admin/overview` | `AdminOverviewController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 70 | `GET` | `/api/v1/employee/orders` | `EmployeeOrderController.java` | Nhân viên hoặc Quản trị viên |
| 71 | `GET` | `/api/v1/employee/orders/{id}` | `EmployeeOrderController.java` | Nhân viên hoặc Quản trị viên |
| 72 | `PATCH` | `/api/v1/admin/orders/{id}/status` | `OrderFulfillmentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 73 | `PATCH` | `/api/v1/employee/orders/{id}/status` | `OrderFulfillmentController.java` | Nhân viên hoặc Quản trị viên |
| 74 | `POST` | `/api/v1/admin/payments/{id}/resolve` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến) |
| 75 | `GET` | `/api/v1/admin/payments` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến) |
| 76 | `GET` | `/api/v1/admin/payments/review` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến) |
| 77 | `GET` | `/api/v1/admin/payments/{id}` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến) |
| 78 | `POST` | `/api/v1/admin/payments/{id}/query` | `PaymentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến) |
| 79 | `GET` | `/api/v1/admin/payroll-adjustments` | `AdminPayrollAdjustmentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 80 | `POST` | `/api/v1/admin/payroll-adjustments` | `AdminPayrollAdjustmentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 81 | `PUT` | `/api/v1/admin/payroll-adjustments/{id}` | `AdminPayrollAdjustmentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 82 | `DELETE` | `/api/v1/admin/payroll-adjustments/{id}` | `AdminPayrollAdjustmentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 83 | `GET` | `/api/v1/admin/payrolls` | `AdminPayrollController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 84 | `GET` | `/api/v1/admin/payrolls/summary` | `AdminPayrollController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 85 | `GET` | `/api/v1/admin/payrolls/{id}` | `AdminPayrollController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 86 | `POST` | `/api/v1/admin/payrolls/{id}/mark-paid` | `AdminPayrollController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 87 | `GET` | `/api/v1/admin/payroll-periods` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 88 | `POST` | `/api/v1/admin/payroll-periods` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 89 | `GET` | `/api/v1/admin/payroll-periods/{id}` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 90 | `PUT` | `/api/v1/admin/payroll-periods/{id}` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 91 | `GET` | `/api/v1/admin/payroll-periods/{id}/preview` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 92 | `POST` | `/api/v1/admin/payroll-periods/{id}/finalize` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 93 | `POST` | `/api/v1/admin/payroll-periods/{id}/close` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 94 | `GET` | `/api/v1/admin/payroll-periods/{id}/adjustments` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 95 | `POST` | `/api/v1/admin/payroll-periods/{id}/adjustments` | `AdminPayrollPeriodController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 96 | `GET` | `/api/v1/admin/salary-payments` | `AdminSalaryPaymentController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 97 | `GET` | `/api/v1/admin/dashboard/overview` | `AdminDashboardController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 98 | `GET` | `/api/v1/admin/dashboard/revenue-trend` | `AdminDashboardController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 99 | `GET` | `/api/v1/admin/dashboard/revenue-chart` | `AdminDashboardController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 100 | `GET` | `/api/v1/admin/dashboard/order-status` | `AdminDashboardController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 101 | `GET` | `/api/v1/admin/dashboard/order-status-stats` | `AdminDashboardController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 102 | `GET` | `/api/v1/admin/dashboard/cost-breakdown` | `AdminDashboardController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 103 | `GET` | `/api/v1/admin/dashboard/cost-structure` | `AdminDashboardController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 104 | `GET` | `/api/v1/admin/dashboard/alerts` | `AdminDashboardController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 105 | `GET` | `/api/v1/admin/reports/revenue` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 106 | `GET` | `/api/v1/admin/reports/revenue/summary` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 107 | `GET` | `/api/v1/admin/reports/revenue/trend` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 108 | `GET` | `/api/v1/admin/reports/revenue/top-dishes` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 109 | `GET` | `/api/v1/admin/reports/revenue/orders` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 110 | `GET` | `/api/v1/admin/reports/revenue/paid-orders` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 111 | `GET` | `/api/v1/admin/reports/inventory` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 112 | `GET` | `/api/v1/admin/reports/inventory/overview` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 113 | `GET` | `/api/v1/admin/reports/inventory/valuation` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 114 | `GET` | `/api/v1/admin/reports/inventory/purchases` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 115 | `GET` | `/api/v1/admin/reports/inventory/supplier-purchases` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 116 | `GET` | `/api/v1/admin/reports/payroll` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 117 | `GET` | `/api/v1/admin/reports/payroll/overview` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 118 | `GET` | `/api/v1/admin/reports/payroll/trend` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 119 | `GET` | `/api/v1/admin/reports/payroll/monthly-trend` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 120 | `GET` | `/api/v1/admin/reports/profit` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 121 | `GET` | `/api/v1/admin/reports/profit/trend` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 122 | `GET` | `/api/v1/admin/reports/profit/monthly-trend` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 123 | `GET` | `/api/v1/admin/reports/cashflow` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 124 | `GET` | `/api/v1/admin/reports/cash-flow` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 125 | `GET` | `/api/v1/admin/reports/export` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 126 | `GET` | `/api/v1/admin/reports/export/{typePath}` | `AdminReportsController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 127 | `GET` | `/api/v1/admin/inventory/reservations` | `AdminReservationController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 128 | `GET` | `/api/v1/admin/inventory/availability` | `AdminReservationController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 129 | `GET` | `/api/v1/admin/inventory/reservations/availability` | `AdminReservationController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 130 | `GET` | `/api/v1/admin/suppliers` | `AdminSupplierController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 131 | `GET` | `/api/v1/admin/suppliers/{id}` | `AdminSupplierController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 132 | `GET` | `/api/v1/admin/suppliers/{id}/receipts` | `AdminSupplierController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 133 | `POST` | `/api/v1/admin/suppliers` | `AdminSupplierController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 134 | `PUT` | `/api/v1/admin/suppliers/{id}` | `AdminSupplierController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 135 | `PATCH` | `/api/v1/admin/suppliers/{id}/toggle-active` | `AdminSupplierController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 136 | `GET` | `/api/v1/admin/users` | `AdminUserController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 137 | `GET` | `/api/v1/admin/users/{id}` | `AdminUserController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 138 | `GET` | `/api/v1/admin/users/unlinked-employees` | `AdminUserController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 139 | `POST` | `/api/v1/admin/users` | `AdminUserController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 140 | `PUT` | `/api/v1/admin/users/{id}` | `AdminUserController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 141 | `PATCH` | `/api/v1/admin/users/{id}/status` | `AdminUserController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 142 | `POST` | `/api/v1/admin/users/{id}/reset-password` | `AdminUserController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 143 | `DELETE` | `/api/v1/admin/users/{id}` | `AdminUserController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 144 | `GET` | `/api/v1/admin/vouchers` | `AdminVoucherController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 145 | `GET` | `/api/v1/admin/vouchers/{id}` | `AdminVoucherController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 146 | `POST` | `/api/v1/admin/vouchers` | `AdminVoucherController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 147 | `PUT` | `/api/v1/admin/vouchers/{id}` | `AdminVoucherController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 148 | `PATCH` | `/api/v1/admin/vouchers/{id}/toggle-status` | `AdminVoucherController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |
| 149 | `DELETE` | `/api/v1/admin/vouchers/{id}` | `AdminVoucherController.java` | Quản trị viên (kiểm tra vai trò theo tuyến và lớp điều phối) |

#### Bảng C.2: API khu vực Công khai, Xác thực và Khách hàng

| STT | Phương thức | Tuyến đường dẫn | Controller | Cơ chế kiểm soát truy cập |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `GET` | `/api/v1/health` | `SystemHealthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 2 | `POST` | `/api/v1/uploads/images` | `MediaUploadController.java` | Đã đăng nhập hợp lệ |
| 3 | `POST` | `/api/v1/ai/chat` | `AiChatController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 4 | `POST` | `/api/v1/ai/menu/recommendations` | `AiMenuRecommendationController.java` | Đã đăng nhập + giới hạn lượt gọi theo tài khoản |
| 5 | `POST` | `/api/v1/auth/register` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 6 | `POST` | `/api/v1/auth/verify-email` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 7 | `POST` | `/api/v1/auth/resend-verification` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 8 | `POST` | `/api/v1/auth/login` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 9 | `POST` | `/api/v1/auth/customer/login` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 10 | `POST` | `/api/v1/auth/internal/login` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 11 | `POST` | `/api/v1/auth/forgot-password` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 12 | `POST` | `/api/v1/auth/reset-password` | `AuthController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 13 | `GET` | `/api/v1/auth/me` | `AuthController.java` | Đã đăng nhập hợp lệ |
| 14 | `GET` | `/api/v1/catalog/categories` | `PublicCatalogController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 15 | `GET` | `/api/v1/catalog/dishes` | `PublicCatalogController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 16 | `GET` | `/api/v1/catalog/dishes/{id}` | `PublicCatalogController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 17 | `GET` | `/api/v1/menus` | `MenuController.java` | Đã đăng nhập hợp lệ |
| 18 | `GET` | `/api/v1/menus/{id}` | `MenuController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 19 | `GET` | `/api/v1/menus/code/{code}` | `MenuController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 20 | `POST` | `/api/v1/orders` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 21 | `GET` | `/api/v1/orders/my` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 22 | `GET` | `/api/v1/orders/my-orders` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 23 | `GET` | `/api/v1/orders/{id}` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 24 | `GET` | `/api/v1/orders/code/{orderCode}` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 25 | `GET` | `/api/v1/orders/by-code/{orderCode}` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 26 | `POST` | `/api/v1/orders/{id}/cancel` | `OrderController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 27 | `POST` | `/api/v1/menus/preview` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 28 | `GET` | `/api/v1/menus/{id}/preview` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 29 | `POST` | `/api/v1/orders/preview` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 30 | `GET` | `/api/v1/orders/booking-availability` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 31 | `GET` | `/api/v1/orders/booking-settings` | `OrderPreviewController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 32 | `POST` | `/api/v1/payments/sepay/create` | `PaymentController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 33 | `POST` | `/api/v1/payments/orders/{id}/simulate-sandbox-pay` | `PaymentController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 34 | `POST` | `/api/v1/payments/sepay/ipn` | `PaymentController.java` | Công khai + Xác thực khóa bí mật IPN từ SePay |
| 35 | `GET` | `/api/v1/orders/{id}/payment-status` | `PaymentController.java` | Đã đăng nhập + kiểm tra chủ đơn hoặc Quản trị viên |
| 36 | `GET` | `/api/v1/payments/reference/{reference}` | `PaymentController.java` | Công khai để trang kết quả tự cập nhật; nếu đã đăng nhập chỉ cho chủ đơn hoặc Quản trị |
| 37 | `GET` | `/api/v1/customer/saved-menus` | `CustomerSavedMenuController.java` | Khách hàng (chỉ thao tác thực đơn của chính mình) |
| 38 | `GET` | `/api/v1/customer/saved-menus/{id}` | `CustomerSavedMenuController.java` | Khách hàng (chỉ thao tác thực đơn của chính mình) |
| 39 | `POST` | `/api/v1/customer/saved-menus` | `CustomerSavedMenuController.java` | Khách hàng (chỉ thao tác thực đơn của chính mình) |
| 40 | `PUT` | `/api/v1/customer/saved-menus/{id}` | `CustomerSavedMenuController.java` | Khách hàng (chỉ thao tác thực đơn của chính mình) |
| 41 | `DELETE` | `/api/v1/customer/saved-menus/{id}` | `CustomerSavedMenuController.java` | Khách hàng (chỉ thao tác thực đơn của chính mình) |
| 42 | `GET` | `/api/v1/users/profile` | `UserProfileController.java` | Đã đăng nhập hợp lệ |
| 43 | `GET` | `/api/v1/auth/profile` | `UserProfileController.java` | Đã đăng nhập hợp lệ |
| 44 | `PUT` | `/api/v1/users/profile` | `UserProfileController.java` | Đã đăng nhập hợp lệ |
| 45 | `PUT` | `/api/v1/auth/profile` | `UserProfileController.java` | Đã đăng nhập hợp lệ |
| 46 | `POST` | `/api/v1/users/change-password` | `UserProfileController.java` | Đã đăng nhập hợp lệ |
| 47 | `POST` | `/api/v1/auth/change-password` | `UserProfileController.java` | Đã đăng nhập hợp lệ |
| 48 | `GET` | `/api/v1/vouchers/available` | `VoucherController.java` | Công khai (cho phép truy cập không cần đăng nhập) |
| 49 | `GET` | `/api/v1/vouchers/my-usages` | `VoucherController.java` | Đã đăng nhập hợp lệ |
| 50 | `POST` | `/api/v1/vouchers/apply` | `VoucherController.java` | Công khai (cho phép truy cập không cần đăng nhập) |

---

## Phần 6. Khung bảng kiểm thử Chương 4, Phụ lục D và Bảng 5.1 Chương 5 (theo mẫu `Bảng 3.32–3.36` & `D.1–D.2`)

Nhằm tách bạch rõ phần kiểm thử tự động đã chạy ở máy chủ với phần thủ công và giao diện đáp ứng còn thiếu nhật ký thực thi, các bảng dưới giữ trung thực trạng thái `CHƯA KIỂM CHỨNG` cho đến khi có biên bản và ảnh chụp bổ sung tại `docs/test-evidence/`.

### 6.1. Bảng 4.3B (Bổ sung theo `Bảng 3.32` tham khảo): Tiêu chí đánh giá Đạt và Không đạt cho 14 kịch bản thủ công

| Mã ca và nội dung | Tiêu chí Đạt | Tiêu chí Không đạt |
| :--- | :--- | :--- |
| `TC-F01` / Danh mục và định mức món | Trả đúng nhóm món, giá món đang bán và bảng định lượng nguyên liệu; món chưa có công thức bị từ chối lưu hoặc không hiện trên danh mục đặt tiệc. | Món thiếu định lượng vẫn cho phép đặt hoặc tính sai tổng nhu cầu nguyên liệu. |
| `TC-F02` / Nhập kho và giá vốn bình quân | Lưu phiếu nháp cho phép sửa; xác nhận nhập cộng đúng tồn kho và cập nhật giá vốn bình quân gia quyền chính xác, đồng thời chặn sửa phiếu đã xác nhận. | Cộng sai tồn hoặc tính sai giá vốn bình quân; vẫn cho sửa dòng hàng sau khi đã xác nhận. |
| `TC-F03` / Dự toán và Đặt tiệc | Bước xem trước tính đúng mức giảm trần của mã ưu đãi, lưu tọa độ bản đồ, khóa giữ nguyên liệu 15 phút và chống gửi lặp khi đặt đơn. | Tiền dự toán lệch với đơn tạo thành công hoặc bước xem trước tự giữ kho nguyên liệu. |
| `TC-F04` / Tranh chấp tồn kho đồng thời | Khi hai yêu cầu đặt cùng lúc sát ngưỡng tồn khả dụng, chỉ một đơn giữ kho thành công và đơn còn lại nhận thông báo rõ nguyên liệu thiếu. | Cả hai đơn cùng tạo thành công gây âm tồn khả dụng. |
| `TC-F05` / Thanh toán IPN và xuất kho | Thông báo thanh toán hợp lệ trừ đúng tồn kho vật lý, ghi nhận sổ xuất kho, lưu giá vốn tiêu hao tại thời điểm trả tiền và chuyển giữ chỗ sang đã dùng. | Trừ kho hai lần khi cổng gửi lặp thông báo hoặc không chốt giá vốn tiêu hao. |
| `TC-F06` / Hết hạn giữ chỗ và IPN trễ | Sau 15 phút chưa trả tiền, tác vụ dọn tự động chuyển đơn sang Quá hạn, trả giữ kho và hoàn lượt mã ưu đãi; thông báo đến trễ lúc kho thiếu đi vào Cần đối soát. | Đơn quá hạn vẫn giữ kho nguyên liệu hoặc thông báo thiếu hàng vẫn ép trừ âm tồn vật lý. |
| `TC-F07` / Gợi ý thực đơn AI | Loại bỏ đúng món chứa thành phần dị ứng (kể cả không dấu); khi mô phỏng lỗi dịch vụ AI, hệ thống trả về phương án dự phòng theo quy tắc khớp ngân sách và tồn kho. | Đề xuất món có thành phần dị ứng hoặc sập API khi dịch vụ AI trả lỗi. |
| `TC-F08` / Chấm công và kỳ lương | Tính đúng lương theo ngày công/26 cộng phụ cấp trừ khấu trừ, chặn chốt khi dữ liệu khác lúc xem trước, khóa sửa công sau khi chốt và lưu vết kiểm toán thay đổi. | Tính sai tiền thực lĩnh hoặc vẫn sửa được công và phụ cấp sau khi chốt kỳ. |
| `TC-F09` / Báo cáo Lợi nhuận và Dòng tiền | Lợi nhuận tổng hợp giá vốn xuất kho cộng hao hụt kiểm kê, lương chốt và chi phí vận hành mà không cộng trùng giá trị hàng nhập tồn; Dòng tiền chỉ tính thực thu và thực chi. | Cộng cả tồn kho chưa xuất vào chi phí Lợi nhuận hoặc lệch tổng kỳ với từng tháng. |
| `SEC-01` / Chặn truy cập ẩn danh | Các chức năng yêu cầu tài khoản khi chưa đăng nhập phải từ chối truy cập với thông báo yêu cầu đăng nhập chuẩn. | Trả về dữ liệu thành công hoặc phát sinh lỗi hệ thống bất thường. |
| `SEC-02` / Cô lập quyền vai trò | Khách hàng bị chặn vào trang quản trị; nhân viên bị chặn vào thanh toán và nhập kho; tài khoản bị khóa không đăng nhập hoặc dùng lại phiên cũ được. | Tài khoản thao tác được chức năng ngoài vai trò hoặc tài khoản bị khóa vẫn truy cập tiếp được. |
| `SEC-03` / Chặn sửa chứng từ chốt | Từ chối sửa phiếu nhập đã xác nhận, từ chối kiểm kê giảm tồn thấp hơn phần đang giữ cho đơn chờ và chặn chuyển tiến độ tiệc nhảy cóc hoặc đi lùi. | Cho phép ghi đè dữ liệu đã chốt hoặc phá vỡ trình tự trạng thái đơn tiệc. |
| `SEC-04` / Bảo mật tích hợp AI & IPN | Thông báo IPN sai khóa bảo mật bị từ chối; email và số điện thoại được che trước khi gửi sang AI; vượt giới hạn số lần gọi bị chặn tạm thời. | Chấp nhận thông báo thanh toán giả mạo hoặc để lộ nguyên văn dữ liệu cá nhân sang AI. |
| `SEC-05` / Chống trùng lặp giao dịch | Gửi lại yêu cầu đặt đơn cùng khóa chống lặp trả lại đơn cũ; gửi lặp thông báo IPN cùng mã giao dịch không trừ tồn kho lần thứ hai. | Tạo thành hai đơn giống hệt hoặc trừ tồn kho nhiều lần cho một giao dịch. |

### 6.2. Bảng 4.4B (Bổ sung theo `Bảng 3.34` tham khảo): Kịch bản kiểm thử giao diện đa kích thước màn hình (`CHƯA KIỂM CHỨNG`)

| Mã ca và độ rộng | Tuyến trang và thao tác kiểm tra dự kiến | Kết quả thực tế | Trạng thái |
| :--- | :--- | :--- | :--- |
| `TC-UI01` (`320 px`) | Mở danh mục món ăn, thực đơn mẫu, tự phối thực đơn và biểu mẫu đăng nhập/đăng ký; kiểm tra không tràn ngang và nút bấm đủ chạm. | Chưa có biên bản chạy kiểm tra trên khung nhìn `320 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI02` (`375 px`) | Tự phối món trong Menu Builder, điều chỉnh số bàn, kiểm tra bảng dự toán nguyên liệu cuộn ngang gọn gàng. | Chưa có biên bản chạy kiểm tra trên khung nhìn `375 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI03` (`430 px`) | Thực hiện quy trình Checkout: chọn ca phục vụ, chọn điểm trên bản đồ địa điểm, áp mã giảm giá và gửi đơn trên màn hình di động cỡ lớn. | Chưa có biên bản chạy kiểm tra trên khung nhìn `430 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI04` (`768 px`) | Mở cổng nhân viên xem lịch tiệc, chuyển tiến độ chuẩn bị và mở màn hình yêu cầu xuất kho nhiều đợt. | Chưa có biên bản chạy kiểm tra trên khung nhìn `768 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI05` (`1024 px`) | Mở giao diện quản trị nhập kho và biểu mẫu lập/hủy phiếu nhập kho kèm tải ảnh minh chứng. | Chưa có biên bản chạy kiểm tra trên khung nhìn `1024 px`. | `CHƯA KIỂM CHỨNG` |
| `TC-UI06` (`1440 px`) | Mở bảng điều khiển kinh doanh, báo cáo Lợi nhuận và Dòng tiền; kiểm tra biểu đồ, bộ lọc ngày và chú giải. | Đã ghi nhận lỗi chú giải `'amount'` ở biểu đồ cơ cấu chi phí (`ISS-11`); chưa có biên bản đủ bộ 6 độ rộng. | `CHƯA KIỂM CHỨNG` |

### 6.3. Bảng 4.6 (Cập nhật số lượng ca và kết quả thực tế từ Surefire XML)

Quét trực tiếp thư mục kiểm thử Backend cho thấy mã nguồn hiện có **182** ca kiểm thử JUnit 5 trên **12** tệp (lệch `+1` so với con số `181` trong bản thảo cũ do `Phase9AuditFixesIntegrationTest` hiện có `5` ca). Kiểm tra thư mục báo cáo thực thi `backend/target/surefire-reports/` ghi nhận thực tế `6` lớp từ lượt chạy ngày `02/12/2026` đạt `111/111` ca (`0` lỗi), `1` lớp `BugFixesUnitTest` chạy ngày `05/12/2026` đạt `3/4` ca và gặp `1` lỗi do tệp `AuthService.java:30` đang sửa dở chuỗi múi giờ `"Asia/HA_NOI"`, còn `5` lớp (`67` ca) chưa có tệp XML kết quả trong thư mục báo cáo hiện tại.

| STT | Lớp kiểm thử JUnit 5 | Số ca mã nguồn | Kết quả ghi nhận thực tế (`target/surefire-reports/*.xml`) | Ghi chú đối chiếu |
| :--- | :--- | :--- | :--- | :--- |
| 1 | `BugFixesUnitTest.java` | 4 | `3` Đạt, `1` Lỗi (`05/12/2026`, `0,491 giây`) | Lỗi tại `forgotPasswordAndResetPasswordFlow` do sửa dở `AuthService.java:30` (`Asia/HA_NOI`). |
| 2 | `Phase1IntegrationTest.java` | 8 | Chưa có tệp XML kết quả trong `surefire-reports` | Đã đồng bộ OTP (`ISS-09`), cần chạy lại sau khi khôi phục múi giờ chuẩn. |
| 3 | `Phase2IntegrationTest.java` | 23 | `23` Đạt, `0` Lỗi (`02/12/2026`, `13,375 giây`) | Khớp bản thảo (`23`). |
| 4 | `Phase3IntegrationTest.java` | 34 | Chưa có tệp XML kết quả trong `surefire-reports` | Đã đồng bộ OTP (`ISS-09`), cần chạy lại sau khi khôi phục múi giờ chuẩn. |
| 5 | `Phase4IntegrationTest.java` | 16 | Chưa có tệp XML kết quả trong `surefire-reports` | Đã đồng bộ quyền truy cập (`ISS-10`), cần chạy lại để lưu XML. |
| 6 | `Phase5AiRecommendationTest.java` | 19 | `19` Đạt, `0` Lỗi (`02/12/2026`, `2,338 giây`) | Khớp bản thảo (`19`). |
| 7 | `Phase6HrPayrollIntegrationTest.java` | 46 | `46` Đạt, `0` Lỗi (`02/12/2026`, `6,652 giây`) | Khớp bản thảo (`46`). |
| 8 | `Phase7BusinessReportingIntegrationTest.java` | 10 | `10` Đạt, `0` Lỗi (`02/12/2026`, `0,950 giây`) | Khớp bản thảo (`10`). |
| 9 | `Phase8ExtensionIntegrationTest.java` | 4 | Chưa có tệp XML kết quả trong `surefire-reports` | Cần chạy lại để lưu XML. |
| 10 | `Phase9AuditFixesIntegrationTest.java` | 5 | Chưa có tệp XML kết quả trong `surefire-reports` | Bản thảo ghi `4`, mã nguồn hiện có `5` ca (`tc01`–`tc05`). |
| 11 | `SePaySignerTest.java` | 1 | `1` Đạt, `0` Lỗi (`02/12/2026`, `0,001 giây`) | Khớp bản thảo (`1`). |
| 12 | `UserManagementIntegrationTest.java` | 12 | `12` Đạt, `0` Lỗi (`02/12/2026`, `1,898 giây`) | Khớp bản thảo (`12`). |
| **Tổng** | **12 tệp kiểm thử Backend** | **182** | **114 Đạt (`111` ngày 02/12 + `3` ngày 05/12), 1 Lỗi (`Asia/HA_NOI`), 67 Chưa có XML mới** | Cần khôi phục `Asia/Ho_Chi_Minh` trong `AuthService.java:30` và chạy lại `mvn test`. |

### 6.4. Bảng 4.7B (Bổ sung theo `Bảng 3.35` tham khảo): Tổng hợp toàn hệ thống kiểm thử

| Nhóm kiểm thử | Tổng số ca | Đạt | Không đạt / Lỗi | Chưa kiểm chứng | Ghi chú phạm vi |
| :--- | :--- | :--- | :--- | :--- | :--- |
| Kiểm thử tự động Backend (JUnit 5 / MockMvc) | 182 | 114 (từ 7 tệp XML hiện có) | 1 (`BugFixesUnitTest` do `Asia/HA_NOI`) | 67 (5 tệp chưa có XML mới) | Cần chạy lại đủ 12 lớp sau khi khôi phục múi giờ chuẩn ở `AuthService.java`. |
| Kiểm tra biên dịch TypeScript & API công khai (`05/12/2026`) | 5 | 5 | 0 | 0 | `npx tsc --noEmit` thoát mã `0`; 4 API `/health`, `/catalog/categories`, `/catalog/dishes`, `/menus` trả HTTP `200`. |
| Kiểm thử thủ công chức năng (`TC-F01`–`TC-F09`) | 9 | 0 | 0 | 9 | Đã thiết kế kịch bản và tiêu chí Đạt/Không đạt; chưa có biên bản chạy tay. |
| Kiểm thử thủ công bảo mật (`SEC-01`–`SEC-05`) | 5 | 0 | 0 | 5 | Có kiểm tra trong JUnit nhưng chưa tách biên bản thực thi thủ công riêng. |
| Kiểm thử giao diện đa kích thước (`TC-UI01`–`TC-UI06`) | 6 | 0 | 0 | 6 | Cần chạy kiểm tra trên các khung nhìn `320 px` đến `1440 px`. |
| **Tổng hợp toàn bộ hạng mục** | **207** | **119** | **1** | **87** | Phản ánh trung thực kết quả đo được và phần còn thiếu bằng chứng thực thi. |

### 6.5. Phụ lục D (Bổ sung mới theo mẫu báo cáo tham khảo)

#### Bảng D.1: Bảng mẫu đối chiếu bản ghi CSDL trước và sau thao tác kiểm thử

| Ca đối chiếu | Ngữ cảnh và giá trị ban đầu | Thay đổi dữ liệu ghi nhận |
| :--- | :--- | :--- |
| `TC-F03` & `TC-F05` (Đặt tiệc, giữ kho và IPN SePay) | Nguyên liệu A có tồn vật lý `X`, tổng lượng đang giữ `R`. | Khi tạo đơn, đơn chuyển Chờ thanh toán, giữ thêm lượng `D` nên tồn khả dụng còn `X - (R + D)`. Khi nhận thông báo thanh toán hợp lệ, tồn vật lý giảm xuống `X - D`, giữ chỗ đóng sang đã tiêu hao, đồng thời lưu sổ xuất kho và đơn giá vốn của đơn. |
| `TC-F06` (Hết hạn 15 phút thu hồi giữ kho) | Đơn chờ thanh toán đã quá 15 phút, đang giữ lượng `D` và giữ 1 lượt mã ưu đãi. | Tác vụ định kỳ khóa đơn kiểm tra lại rồi đổi sang Quá hạn, đóng hiệu lực giữ kho trả lượng `D` về tồn khả dụng, đóng phiên thanh toán chờ và giảm lượt đã dùng của mã ưu đãi về trước khi đặt. |
| `TC-F02` & Hủy phiếu nhập `V25` | Lập phiếu nhập mới với số lượng `Q`, đơn giá nhập mới. | Xác nhận nhập cộng tồn kho thêm `Q`, cập nhật lại giá vốn bình quân gia quyền di động và ghi sổ nhập kho. Khi hủy phiếu đã xác nhận kèm ảnh minh chứng (nếu tồn kho vẫn còn tối thiểu `Q`), hệ thống trừ lại `Q` và ghi sổ hủy phiếu nhập. |
| `TC-F09` & `Bảng 4.7` (Đối chiếu dòng tiền 01/01–03/12/2026) | Kỳ mẫu gồm 6 đơn đã thanh toán từ dữ liệu kiểm tra ngày `03/12/2026`. | Tổng thu `116.970.000 đ`, tổng chi `114.834.616 đ`, dòng tiền thuần `2.135.384 đ` khớp giữa phản hồi API và màn hình báo cáo dòng tiền (`Hình 4.28`). |

#### Bảng D.2: Nhật ký các lượt kiểm thử đã ghi nhận và dự kiến

| Lượt kiểm thử | Phạm vi thực hiện | Môi trường | Kết quả ghi nhận |
| :--- | :--- | :--- | :--- |
| Lượt 1 (Nhật ký tích hợp commit `56d96ce`) | Bộ 12 lớp kiểm thử Backend JUnit 5 và đóng gói giao diện Frontend. | Java 21, Maven 3.9.16, PostgreSQL 17.10 (`V1–V25`), Node.js 24.19. | `181` ca JUnit trong bản thảo đạt `0` lỗi; đóng gói giao diện xử lý `2.959` mô-đun (`2.045,50 kB`, có cảnh báo kích thước gói). |
| Lượt 2 (`02/12/2026` & `03/12/2026`) | 6 lớp JUnit có XML tại `target/surefire-reports` và kiểm tra API dòng tiền kỳ `01/01–03/12/2026`. | Máy chủ cục bộ, dữ liệu mẫu `01/01–03/12/2026`. | `111/111` ca JUnit trong 6 XML (`Phase2`, `5`, `6`, `7`, `SePaySigner`, `UserManagement`) đạt `0` lỗi; dòng tiền thuần `2.135.384 đ` (`Hình 4.28`). |
| Lượt 3 (`05/12/2026`) | `BugFixesUnitTest`, kiểm tra kiểu `npx tsc --noEmit` và 4 API công khai qua HTTP cục bộ. | Docker PostgreSQL + Spring Boot `:8080` + Node.js. | `npx tsc --noEmit` thoát mã `0`; 4 API (`/health`, `/catalog/categories`, `/catalog/dishes`, `/menus`) trả HTTP `200`; `BugFixesUnitTest` đạt `3/4` và gặp `1` lỗi do `AuthService.java:30` đang sửa `"Asia/HA_NOI"`. |
| Lượt 4 `[DỰ KIẾN]` | Chạy lại đủ `182` ca JUnit sau khi sửa múi giờ chuẩn, kèm `TC-F01..09`, `SEC-01..05` và `TC-UI01..06` (`320..1440 px`). | PostgreSQL 17.10 + trình duyệt Microsoft Edge / Playwright. | `CHƯA THỰC HIỆN`: bổ sung biên bản và ảnh chụp minh chứng vào `docs/test-evidence/`. |

### 6.6. Bảng 5.1 (Cập nhật Chương 5 theo mẫu `Bảng 3.36` tham khảo): Tổng hợp kết quả thực hiện mục tiêu

| Mục tiêu | Kết quả đạt được | Bằng chứng đánh giá | Mức đáp ứng và giới hạn |
| :--- | :--- | :--- | :--- |
| Quản lý đặt tiệc và lịch phục vụ | Hoàn thiện chọn và tự phối thực đơn, lưu thực đơn cá nhân, kiểm tra giới hạn ngày/ca và tạo đơn kèm giữ chỗ nguyên liệu. | `Phase3IntegrationTest` (34 ca), `Phase8ExtensionIntegrationTest` (4 ca), `Hình 4.8`, `4.11`. | Đạt ở luồng tạo và hủy đơn trước thanh toán; còn thiếu cảnh báo khi nạp bản nháp có món bị ẩn (`ISS-04`) và chưa có luồng duyệt hủy đơn đã thanh toán (`ISS-18`). |
| Kiểm soát nguyên liệu và kho vận | Tính định mức khẩu phần, khóa giữ nguyên liệu tối đa 15 phút, tự thu hồi quá hạn, nhập kho bình quân gia quyền, hủy phiếu nhập có ảnh minh chứng và xuất kho nhiều đợt. | `Phase2IntegrationTest` (23 ca), `Phase9AuditFixesIntegrationTest` (5 ca hiện tại), `Hình 4.19`–`4.21`. | Đạt trên các kịch bản tích hợp; chưa có số đo tải khi nhiều người cùng đặt đồng thời ở lưu lượng cao. |
| Thanh toán trực tuyến và phục vụ | Tích hợp SePay Sandbox ký xác thực, xử lý thông báo IPN, đối soát giao dịch ngoại lệ, chuyển tiến độ phục vụ tuần tự và gửi thư thông báo bất đồng bộ. | `Phase4IntegrationTest` (16 ca), `SePaySignerTest`, `Hình 4.12`, `4.13`, `4.23`. | Đạt trên SePay Sandbox và dữ liệu giả lập; chưa chạy trên cổng thanh toán thương mại thật và máy chủ thư sản phẩm. |
| Hỗ trợ lựa chọn thực đơn bằng AI | Gợi ý thực đơn có kiểm tra lại đơn giá và tồn kho khả dụng, lọc dị ứng hỗ trợ không dấu và tự chuyển gợi ý theo quy tắc khi cần. | `Phase5AiRecommendationTest` (19 ca), `Hình 4.9`, `4.10`. | Đạt trên luồng gợi ý thực đơn; hộp thoại tư vấn (`ISS-08`) chưa đồng bộ kiểm tra tồn kho nguyên liệu chặt chẽ như luồng gợi ý thực đơn. |
| Quản trị nhân sự, lương và báo cáo | Hoàn thiện chấm công, phụ cấp/khấu trừ có nhật ký thay đổi, chốt kỳ lương theo bản xem trước, chi phí vận hành, báo cáo Lợi nhuận/Dòng tiền và xuất CSV tiếng Việt. | `Phase6` (46 ca), `Phase7` (10 ca), `UserManagement` (12 ca), `Bảng 4.7`, `Hình 4.24`–`4.28`. | Đạt độ khớp công thức số liệu trên kỳ mẫu; biểu đồ tròn trên trang tổng quan còn lỗi chú giải `'amount'` (`ISS-11`). |
| Đánh giá hệ thống và kiểm thử | Xây dựng bộ 12 lớp kiểm thử tự động Backend (`182` ca hiện tại) và bộ kịch bản đối chiếu nghiệp vụ. | `Bảng 4.5`–`4.7`, `Phụ lục D`. | Đạt ở phần Backend tự động; chưa có biên bản thực thi riêng cho kiểm thử giao diện đa độ rộng (`TC-UI01`–`06`), kiểm thử tải, độ bao phủ mã nguồn và tính năng hẹn lịch khóa tài khoản (`ISS-12`). |
