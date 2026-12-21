# BÁO CÁO ĐỒ ÁN TỐT NGHIỆP: XÂY DỰNG NỀN TẢNG ĐẶT TIỆC TÍCH HỢP QUẢN LÝ CƠ SỞ KINH DOANH (BANQUETHUB)

---

## TÓM TẮT

Trong hoạt động kinh doanh dịch vụ tổ chức tiệc, đặc biệt tại các cơ sở quy mô nhỏ và hộ kinh doanh, việc quản lý đơn hàng, khách hàng, thực đơn, nguyên liệu và thanh toán thường đòi hỏi sự phối hợp giữa nhiều công đoạn và nhiều người tham gia. Khi chưa có hệ thống quản lý tập trung, thông tin có thể được lưu trữ riêng lẻ qua sổ sách, bảng tính, điện thoại hoặc các ứng dụng nhắn tin. Khi khách thay đổi yêu cầu, việc cập nhật không đồng bộ có thể dẫn đến nhầm lẫn về thực đơn, số bàn, chi phí và lượng nguyên liệu cần chuẩn bị.

Xuất phát từ nhu cầu ứng dụng công nghệ thông tin vào quản lý hoạt động kinh doanh dịch vụ tiệc, đồ án xây dựng BanquetHub – nền tảng web hỗ trợ quản lý quy trình đặt tiệc và vận hành tại một cơ sở kinh doanh dịch vụ tiệc lưu động. Hệ thống lấy đơn tiệc làm trung tâm liên kết dữ liệu, cho phép khách hàng lựa chọn hoặc tự phối thực đơn, xem dự toán và gửi yêu cầu đặt tiệc. Trước khi ghi nhận đơn, hệ thống kiểm tra lịch phục vụ, giá và khả năng đáp ứng của nguyên liệu. Khi đơn được tạo thành công, thông tin đã chốt cùng lượng nguyên liệu cần giữ được ghi nhận để phục vụ các công đoạn tiếp theo.

Bên cạnh chức năng đặt tiệc, BanquetHub hỗ trợ quản lý kho, giao nhận nguyên liệu, tiến độ phục vụ, thanh toán, công lương và thu chi. Chức năng gợi ý thực đơn bằng trí tuệ nhân tạo hỗ trợ khách lựa chọn món theo ngân sách. Máy chủ kiểm tra lại giá và nhu cầu nguyên liệu của từng phương án.

Việc đánh giá được thực hiện trong môi trường cục bộ với dữ liệu mẫu, kết hợp kiểm thử tự động, kiểm tra tích hợp và thử nghiệm thanh toán qua SePay Sandbox. Kết quả ghi nhận 181 ca kiểm thử máy chủ đạt yêu cầu. Các kiểm tra tích hợp tập trung vào việc tạo đơn gắn với giữ nguyên liệu và cập nhật tiêu hao khi thanh toán được ghi nhận. Mức tiết kiệm thời gian, chi phí và mức giảm sai sót tại cơ sở cần được đánh giá khi đưa hệ thống vào sử dụng.

Từ khóa: Chuyển đổi số, quản lý dịch vụ tiệc, quản lý đơn hàng, quản lý kho, Spring Boot, React, PostgreSQL, trí tuệ nhân tạo.

---

## LỜI CAM ĐOAN

Tên tôi là: Trần Văn Khiên
Mã sinh viên: 22014013 | Lớp: K16 – CNTT1
Ngành: Công nghệ thông tin

Tôi đã thực hiện đồ án tốt nghiệp với đề tài: Xây dựng nền tảng đặt tiệc tích hợp quản lý cơ sở kinh doanh.

Tôi xin cam đoan đây là đề tài nghiên cứu của riêng tôi, được thực hiện dưới sự hướng dẫn của TS. Nguyễn Thế Anh.

Các nội dung nghiên cứu, kết quả trong đề tài này là trung thực và chưa được các tác giả khác công bố dưới bất kỳ hình thức nào. Nếu phát hiện có bất kỳ hình thức gian lận nào tôi xin hoàn toàn chịu trách nhiệm trước pháp luật.

---

## LỜI CẢM ƠN

Em xin cảm ơn TS. Nguyễn Thế Anh, giảng viên hướng dẫn đồ án BanquetHub. Khi bắt đầu, em tập trung nhiều vào các chức năng mà ứng dụng có thể cung cấp. Qua những lần trao đổi với thầy, em dần xác định được điều cần làm rõ trước tiên là thông tin của một đơn tiệc được chuyển từ khách hàng đến người chuẩn bị và người quản lý như thế nào. Cách đặt câu hỏi đó giúp em sắp xếp lại phạm vi đề tài và tập trung vào những bước cần thiết.

Em cũng biết ơn thầy vì đã hướng dẫn em nhìn lại cách đánh giá kết quả. Với đồ án này, một màn hình hiển thị đúng chỉ là điểm bắt đầu. Em còn phải xem dữ liệu đã được ghi ra sao và có thể dùng căn cứ nào để trình bày kết quả. Em sẽ tiếp tục vận dụng cách làm đó khi thực hiện những dự án sau.

Em xin cảm ơn các thầy cô Trường Công nghệ thông tin, Đại học Phenikaa. Khi thiết kế và hiện thực BanquetHub, em có dịp vận dụng những kiến thức đã học về cơ sở dữ liệu, phát triển phần mềm và kiểm thử vào cùng một bài toán. Qua quá trình đó, em hiểu rõ hơn vì sao một quyết định trong thiết kế có thể ảnh hưởng đến cả cách người dùng thao tác và cách hệ thống lưu giữ thông tin.

Em trân trọng thời gian quý thầy cô trong Hội đồng dành cho báo cáo. Em mong nhận được góp ý về cách phân tích bài toán, cách đánh giá kết quả và những phần BanquetHub còn cần hoàn thiện.

---

## CHƯƠNG 1. TỔNG QUAN ĐỀ TÀI

### 1.1. Đặt vấn đề

Tại các cơ sở tiệc lưu động quy mô nhỏ, dữ liệu của một đơn tiệc thường bị tách rời: nhân viên chốt thực đơn qua tin nhắn, lịch phục vụ ghi sổ tay, còn kho nguyên liệu và bảng thu chi theo dõi trên các tệp bảng tính rời rạc. Cách làm này gây ra ba rủi ro trực tiếp trong vận hành: nhận đơn trùng ca hoặc vượt lượng nguyên liệu hiện có; chênh lệch đơn giá khi thực đơn thay đổi sát ngày đãi tiệc; và sai lệch lãi lỗ cuối tháng do giá nhập thực phẩm tươi sống biến động liên tục. Theo báo cáo thị trường kinh doanh ẩm thực Việt Nam năm 2025 do iPOS.vn và Nestlé Professional công bố, giá nguyên vật liệu đầu vào tăng cao tạo áp lực trực tiếp lên biên lợi nhuận của các cơ sở ăn uống [1].

Đề tài xây dựng nền tảng web BanquetHub phục vụ đặt tiệc và quản lý vận hành cho một cơ sở tiệc lưu động trên một cơ sở dữ liệu tập trung. Hệ thống kết nối các nghiệp vụ chính từ phía khách hàng như đăng ký, đăng nhập, tự phối thực đơn, gợi ý AI, đặt tiệc giữ chỗ, thanh toán trực tuyến và hủy đơn hoàn tiền. Ở phía nội bộ, phần mềm hỗ trợ quản lý nhập xuất kho, báo hỏng nguyên liệu, điều phối bếp và lập báo cáo tài chính.

### 1.2. Khảo sát các giải pháp hiện có

Để xác định các chức năng cần thiết, đề tài khảo sát cách quản lý thủ công và ba nền tảng thực tế dựa trên tài liệu công khai của Flyfood [2], PasGo [3] và MISA CukCuk [4]:

- Quản lý thủ công qua sổ sách và bảng tính không tốn chi phí ban đầu nhưng thiếu liên kết giữa thực đơn, lịch nhận tiệc và tồn kho khả dụng.
- Website đặt tiệc trọn gói trực tuyến như Flyfood [2] cho phép khách xem mâm tiệc định sẵn theo số bàn và đặt giao tận nơi. Tuy nhiên, khách không thể tự đổi từng món lẻ kèm kiểm tra tồn khả dụng tại thời điểm đặt, và hệ thống không tích hợp quản lý kho nội bộ.
- Nền tảng đặt chỗ nhà hàng trung gian như PasGo [3] xử lý tốt việc nhận ngày giờ, số khách và giữ bàn kèm ưu đãi, nhưng không lưu định mức nguyên liệu theo món, không tính dự toán tiệc nhiều bàn và không hạch toán giá vốn.
- Phần mềm POS nhà hàng kết hợp Order Online như MISA CukCuk [4] hỗ trợ đặt món trước, chuyển phiếu bếp và trừ kho theo định mức BOM. Dù vậy, sản phẩm này tối ưu cho mô hình phục vụ bàn xoay vòng tại quán, chưa thiết kế riêng bước giữ nguyên liệu tạm chờ thanh toán hay duyệt hủy đơn đã trả tiền theo tình trạng sơ chế của bếp.

Bảng 1.1 đối chiếu ưu nhược điểm của từng phương án hiện có.

*Bảng 1.1: So sánh ưu nhược điểm các giải pháp hiện có*

*(Bảng 1.1 được chèn tự động từ hệ thống bảng chuẩn)*

### 1.3. Mục tiêu nghiên cứu

#### 1.3.1. Mục tiêu tổng quát

Xây dựng ứng dụng web BanquetHub kết nối trực tiếp quá trình khách hàng chọn thực đơn, đặt tiệc, thanh toán với công tác kiểm soát kho nguyên liệu, chế biến bếp và tổng hợp báo cáo tài chính của một cơ sở tiệc lưu động.

#### 1.3.2. Mục tiêu cụ thể

1. Về phía khách hàng: xây dựng luồng đăng ký xác thực OTP, đăng nhập, tra cứu món ăn kèm định lượng nguyên liệu, tự phối thực đơn xem dự toán, gợi ý thực đơn AI có kiểm chứng giá và tồn kho, đặt tiệc ghim bản đồ, thanh toán qua SePay Sandbox, theo dõi tiến độ và gửi yêu cầu hủy đơn.
2. Về phía kho và vận hành bếp: kiểm soát giới hạn số đơn theo ngày/ca; khóa giữ nguyên liệu tạm thời khi tạo đơn và tự giải phóng khi quá hạn thanh toán; cập nhật giá vốn bình quân gia quyền di động khi nhập kho; hỗ trợ xuất kho nhiều đợt và báo hỏng nguyên liệu có ảnh minh chứng.
3. Về phía quản trị và kiểm thử: phân quyền ba vai trò kết hợp kiểm tra quyền sở hữu dữ liệu; quản lý chấm công, chốt bảng lương và tách bạch báo cáo Lợi nhuận với Dòng tiền; kiểm chứng các luồng lõi bằng kiểm thử tự động và cấu hình triển khai lên Vercel và Railway.

### 1.4. Đối tượng và phạm vi nghiên cứu

#### 1.4.1. Đối tượng nghiên cứu

Hệ thống phục vụ bốn nhóm người dùng chính:

- Khách vãng lai: xem danh mục món ăn, định mức nguyên liệu và phối thử dự toán.
- Khách hàng có tài khoản: lưu thực đơn cá nhân, nhận gợi ý AI, đặt tiệc, thanh toán trực tuyến và gửi yêu cầu hủy đơn.
- Nhân viên vận hành: cập nhật tiến độ bếp, lập phiếu xuất kho, báo hỏng nguyên liệu và xem công lương cá nhân.
- Quản trị viên: quản trị danh mục, kho vận, đơn tiệc, đối soát thanh toán, duyệt hủy hoàn tiền, nhân sự và báo cáo tài chính.

#### 1.4.2. Phạm vi chức năng và giới hạn

Phần mềm cài đặt hoàn chỉnh các nghiệp vụ đặt tiệc, thanh toán, hủy hoàn tiền, quản lý kho, công lương và báo cáo cho một cơ sở kinh doanh duy nhất, chưa mở rộng sang mô hình chuỗi nhiều chi nhánh hay nhiều kho vật lý. Về hạ tầng, mã nguồn cấu hình tách giao diện React triển khai trên Vercel với máy chủ Spring Boot và PostgreSQL trên Railway. Toàn bộ kiểm thử tự động và đối chiếu báo cáo tài chính được thực thi trên môi trường cục bộ; thanh toán trực tuyến sử dụng cổng SePay Sandbox giả lập [5], còn hoàn tiền hủy đơn ghi nhận qua mã chứng từ do quản trị viên xác nhận.

### 1.5. Phương pháp thực hiện

1. Khảo sát nghiệp vụ và chuẩn kỹ thuật: nghiên cứu công thức định mức BOM, giá vốn bình quân gia quyền IAS 2 [6], khóa dòng giao dịch trên PostgreSQL [7, 8], tích hợp cổng SePay [9, 10] và Gemini Structured Outputs [11].
2. Phân tích thiết kế: xác định yêu cầu chức năng, phi chức năng, quy tắc nghiệp vụ, sơ đồ use case, biểu đồ lớp, biểu đồ tuần tự, lược đồ thực thể liên kết và thiết kế REST API.
3. Cài đặt và kiểm thử: phát triển máy chủ Spring Boot, giao diện React kết hợp TypeScript, chạy kiểm thử tích hợp trên PostgreSQL thật, kiểm thử giao diện và đối chiếu số liệu API với báo cáo tài chính.

### 1.6. Giải pháp đề xuất

BanquetHub lấy hồ sơ đơn tiệc làm trung tâm liên kết giữa khách hàng, bếp, kho và quản trị. Bốn cơ chế kỹ thuật chính được tóm lược tại Bảng 1.2:

- Lưu cố định tên món, đơn giá bán vào chi tiết đơn ngay lúc đặt và gắn khóa chống gửi lặp để tránh tạo trùng đơn khi mạng chậm.
- Tách tồn vật lý với tồn khả dụng bằng phiếu giữ chỗ tạm chờ thanh toán; tính giá vốn bình quân gia quyền khi xác nhận phiếu nhập và neo giá vốn tại thời điểm thanh toán hoặc duyệt báo hỏng.
- Tách tiến độ bếp khỏi trạng thái tiền; chỉ trừ kho khi nhận IPN hợp lệ; khóa chuyển bước bếp khi có yêu cầu hủy đơn chờ duyệt để quyết định hoàn kho hay giữ chi phí.
- Hậu kiểm mọi gợi ý thực đơn AI bằng giá bán và tồn khả dụng thực tế tại máy chủ; tách báo cáo Lợi nhuận theo phát sinh với báo cáo Dòng tiền theo thực thu, thực chi.

*Bảng 1.2: Vấn đề nghiệp vụ và giải pháp kỹ thuật trong BanquetHub*

*(Bảng 1.2 được chèn tự động từ hệ thống bảng chuẩn)*

### 1.7. Bố cục báo cáo

Báo cáo gồm bốn chương nội dung chính, phần kết luận, tài liệu tham khảo và ba phụ lục:

- Chương 1 trình bày đặt vấn đề, khảo sát các giải pháp hiện có, mục tiêu, phạm vi và giải pháp đề xuất.
- Chương 2 trình bày cơ sở lý thuyết về tính toán kho, kiến trúc phần mềm, giao dịch dữ liệu, bảo mật và lý do lựa chọn công nghệ.
- Chương 3 trình bày thiết kế kiến trúc, phân tích yêu cầu, phân tích use case, thiết kế cơ sở dữ liệu, API và bố cục giao diện.
- Chương 4 trình bày môi trường triển khai, kết quả xây dựng giao diện các luồng chính và kết quả kiểm thử.
- Phần Kết luận tổng hợp kết quả đạt được, hạn chế và hướng phát triển. Ba phụ lục gồm hướng dẫn cài đặt – triển khai, nhật ký kiểm thử và các sơ đồ quy trình bổ sung.

---

## CHƯƠNG 2. CƠ SỞ LÝ THUYẾT

### 2.1. Nghiệp vụ đặt tiệc, tồn kho và giá vốn

#### 2.1.1. Định mức nguyên liệu và tồn khả dụng

Mỗi món ăn có bảng định mức nguyên liệu cho một phần ăn. Khi khách đặt nhiều món dùng chung một nguyên liệu $m$, tổng nhu cầu được cộng gộp theo công thức (2.1):

$$\text{Nhu cầu}(m) = \sum_{d \in \text{Thực đơn}} \left(\text{Số bàn} \times \text{Số phần mỗi bàn}_d \times \text{Định mức}_{d,m}\right)$$

Ví dụ, món Gà hấp lá chanh cần 0,4 kg gà/phần và Súp gà ngô non cần 0,2 kg gà/phần, mỗi món 1 phần/bàn; khi khách đặt 12 bàn, tổng nhu cầu thịt gà là 12 × (0,4 + 0,2) = 7,2 kg. Để tránh nhận đơn vượt hàng khi đang có đơn khác chờ thanh toán, hệ thống tính lượng tồn khả dụng theo công thức (2.2):

$$\text{Tồn khả dụng} = \max\left(0,\ \text{Tồn vật lý} - \sum \text{Lượng đang giữ còn hiệu lực}\right)$$

Ở bước xem dự toán, máy chủ chỉ đọc tồn khả dụng để cảnh báo thiếu hàng. Khi khách xác nhận đặt tiệc, máy chủ tạo phiếu giữ chỗ có hạn tối đa 15 phút; tồn vật lý chưa trừ nhưng tồn khả dụng giảm tương ứng, và tự giải phóng nếu quá hạn chưa thanh toán.

#### 2.1.2. Giá vốn bình quân và báo cáo tài chính

Theo chuẩn mực kế toán IAS 2 [6], đơn giá tồn kho bình quân gia quyền di động được tính lại mỗi khi xác nhận phiếu nhập kho theo công thức (2.3):

$$\text{Đơn giá bình quân mới} = \frac{\text{Tồn cũ} \times \text{Đơn giá bình quân cũ} + \text{Lượng nhập} \times \text{Đơn giá nhập}}{\text{Tồn cũ} + \text{Lượng nhập}}$$

Ví dụ, kho còn 10 kg thịt gà giá 60.000 đồng/kg, nhập thêm 10 kg giá 80.000 đồng/kg thì giá bình quân mới là 70.000 đồng/kg. Khi đơn 12 bàn thanh toán thành công và trừ 7,2 kg gà, máy chủ lưu 70.000 đồng/kg vào cột `unit_cost_snapshot`, chốt giá vốn 504.000 đồng. Nếu đơn này sau đó được duyệt hủy kèm hoàn kho, máy chủ cộng trả 7,2 kg theo đúng `unit_cost_snapshot` 70.000 đồng/kg và đánh dấu `restocked = TRUE` để không hoàn lặp.

Ở tầng báo cáo, hệ thống tách riêng hai góc nhìn tài chính. Báo cáo Lợi nhuận tính theo kỳ phát sinh, lấy doanh thu đơn đã thanh toán trừ đi giá vốn tiêu hao, hao hụt báo hỏng đã duyệt, lương đã chốt và chi phí phát sinh. Ngược lại, Báo cáo Dòng tiền chỉ cộng khoản thực thu từ khách trừ tiền thực chi cho nhà cung cấp, lương đã giải ngân, chi phí đã trả và tiền đã hoàn cho khách hủy đơn.

### 2.2. Kiến trúc phần mềm và truy xuất dữ liệu

#### 2.2.1. Kiến trúc REST và giao tiếp HTTP

Ứng dụng tách riêng giao diện người dùng và máy chủ cung cấp API, trao đổi dữ liệu định dạng JSON qua giao thức HTTP theo phong cách kiến trúc REST [12]. Cách tách này giúp giao diện web phát triển và triển khai độc lập với phần xử lý nghiệp vụ phía máy chủ, đồng thời sẵn sàng mở rộng thêm ứng dụng di động trên cùng một bộ API mà không phải viết lại luật nghiệp vụ.

#### 2.2.2. Kiến trúc đơn khối mô-đun và phân lớp

Thay vì chia nhỏ thành nhiều dịch vụ phân tán gây phức tạp khâu đồng bộ giao dịch, máy chủ tổ chức theo mô hình đơn khối mô-đun: mã nguồn chia rõ theo từng phân hệ nghiệp vụ nhưng vận hành chung một tiến trình. Nhờ đó, hệ thống vừa dễ bảo trì, dễ bổ sung chức năng mới, vừa giữ trọn các bước ghi đơn tiệc, khóa tồn kho và cập nhật thanh toán trong cùng một giao dịch cơ sở dữ liệu nhất quán. Bên trong mỗi phân hệ chia ba tầng rõ trách nhiệm gồm tầng tiếp nhận yêu cầu, tầng xử lý nghiệp vụ và tầng truy xuất dữ liệu.

#### 2.2.3. Truy xuất dữ liệu và quản lý lược đồ

Hệ thống kết hợp công cụ ánh xạ đối tượng quan hệ Spring Data JPA [13] cho các thao tác thêm, sửa, xóa nghiệp vụ hằng ngày với câu truy vấn SQL tham số hóa cho các màn hình báo cáo tổng hợp nhiều bảng để tăng tốc độ truy vấn và tránh tải dư dữ liệu. Toàn bộ cấu trúc bảng được quản lý phiên bản tuần tự bằng Flyway, giúp môi trường phát triển, kiểm thử và triển khai luôn đồng bộ cấu trúc dữ liệu.

### 2.3. Giao dịch dữ liệu, bảo mật và AI

#### 2.3.1. Giao dịch và kiểm soát đồng thời

Mọi thao tác ghi cập nhật nhiều bảng đều đặt trong giao dịch cơ sở dữ liệu thỏa mãn tính chất ACID [7]. Khi nhiều khách hàng cùng đặt tiệc vào một nguyên liệu còn ít, cơ chế khóa cấp dòng độc quyền của PostgreSQL [8] kết hợp sắp xếp thứ tự khóa nguyên liệu tăng dần giúp ngăn tình trạng hai đơn cùng nhìn thấy số tồn cũ gây trừ âm kho và loại trừ hiện tượng khóa chéo.

#### 2.3.2. Xử lý yêu cầu gửi lặp

Vì phương thức tạo mới qua HTTP không tự đảm bảo tính lũy đẳng [14], thao tác tạo đơn áp dụng cơ chế chống gửi lặp kết hợp khóa đồng bộ trong bộ nhớ và ràng buộc khóa duy nhất tại cơ sở dữ liệu. Nếu mạng chậm khiến khách bấm đặt nhiều lần với cùng nội dung, hệ thống trả lại đúng đơn đã tạo; nếu tái sử dụng mã gửi lặp cho nội dung khác, hệ thống từ chối để bảo vệ dữ liệu.

#### 2.3.3. Xác thực và phân quyền truy cập

Mật khẩu được mã hóa một chiều bằng thuật toán BCrypt có muối ngẫu nhiên theo khuyến nghị OWASP [15], kèm xác thực mã OTP qua email khi đăng ký và khôi phục mật khẩu. Sau khi đăng nhập hợp lệ, máy chủ cấp mã thông báo JWT theo chuẩn RFC 7519 [16] mang danh tính và vai trò. Hệ thống phân quyền theo vai trò RBAC [17] ở hai lớp: chặn truy cập theo nhánh chức năng của từng cổng và kiểm tra quyền sở hữu trên từng bản ghi để ngăn việc đổi mã định danh xem dữ liệu của người khác.

#### 2.3.4. Bảo mật thanh toán và kiểm chứng đầu ra AI

Mọi khóa kết nối dịch vụ ngoài đều lưu riêng ở biến môi trường phía máy chủ. Trạng thái thanh toán của đơn tiệc chỉ được cập nhật sau khi máy chủ xác minh chữ ký và khóa bảo mật trên thông báo kết quả gửi trực tiếp từ cổng thanh toán [9, 10]. Với chức năng gợi ý thực đơn AI, hệ thống lọc bỏ món chứa thành phần dị ứng, che thông tin liên hệ cá nhân, yêu cầu mô hình trả về cấu trúc JSON cố định [11] rồi tự tính lại tổng tiền và kiểm tra tồn kho khả dụng tại máy chủ; khi dịch vụ ngoài gặp lỗi, bộ phối dự phòng theo quy tắc sẽ tự động chạy thay thế.

### 2.4. Các công nghệ sử dụng

Các công nghệ sử dụng trong hệ thống cùng lý do lựa chọn được tổng hợp tại Bảng 2.1.

*(Chèn `Bảng 2.2`)*

#### 2.4.1. Công nghệ giao diện

Đề tài chọn React kết hợp TypeScript, Tailwind CSS và Vite cho tầng giao diện và triển khai bản dựng tĩnh trên Vercel. Ưu điểm lớn nhất là khả năng tái sử dụng thành phần giao diện cao, dễ bảo trì khi số lượng màn hình nghiệp vụ tăng lên, kiểm tra sớm lỗi sai kiểu dữ liệu ngay lúc biên dịch và phản hồi mượt trên các màn hình tương tác liên tục như tự phối thực đơn, chọn bản đồ hay chấm công ma trận. Triển khai tĩnh trên Vercel giúp phân phối tài nguyên nhanh qua mạng CDN, cấu hình điều hướng ứng dụng đơn trang thuận tiện [18] và giảm công sức vận hành máy chủ giao diện riêng.

#### 2.4.2. Công nghệ máy chủ

Đề tài chọn Java và Spring Boot đóng gói bằng Docker để triển khai trên Railway. Lựa chọn này mang lại cấu trúc mã nguồn rõ ràng, dễ mở rộng cho các bài toán nhiều luật nghiệp vụ, hỗ trợ tốt quản lý giao dịch cơ sở dữ liệu, chạy tác vụ định kỳ tự động và xây dựng bộ kiểm thử tích hợp tin cậy. Nền tảng Railway cho phép dựng ứng dụng trực tiếp từ mã nguồn, tự động cấp tên miền bảo mật HTTPS để nhận thông báo thanh toán từ cổng ngoài và hỗ trợ ổ đĩa bền vững lưu giữ ảnh chứng từ qua các lần cập nhật [19].

#### 2.4.3. Cơ sở dữ liệu và lưu trữ

Đề tài chọn PostgreSQL kết hợp Flyway vì độ tin cậy cao trong xử lý dữ liệu tài chính và tồn kho. PostgreSQL hỗ trợ tính toán số thập phân chính xác cho tiền tệ và giá vốn, xử lý tốt tranh chấp ghi đồng thời và cho phép thiết lập ràng buộc duy nhất có điều kiện ngay ở tầng bảng để bảo vệ dữ liệu lâu dài. Flyway giúp mọi thay đổi cấu trúc cơ sở dữ liệu đều có lịch sử rõ ràng và dễ tái lập trên mọi môi trường.

#### 2.4.4. Bảo mật và xác thực

Đề tài chọn Spring Security kết hợp mã thông báo JWT và thuật toán băm BCrypt. Cơ chế xác thực không lưu phiên phía máy chủ giúp hệ thống gọn nhẹ, dễ mở rộng và hoạt động ổn định trong mô hình tách tên miền giữa giao diện Vercel và máy chủ Railway mà không bị phụ thuộc chính sách cookie trình duyệt.

#### 2.4.5. Dịch vụ tích hợp bên ngoài

Đề tài chọn SePay Sandbox cho thanh toán trực tuyến [5, 9, 10] vì cung cấp đầy đủ quy trình tạo giao dịch, thông báo kết quả tự động và công cụ đối soát phù hợp để kiểm chứng bài toán thực tế mà không cần tài khoản ngân hàng thương mại. Với tư vấn thực đơn, Google Gemini API [11] kết hợp bộ phối dự phòng tại máy chủ vừa nâng cao tính linh hoạt khi gợi ý theo ngân sách, vừa giữ chức năng hoạt động ổn định khi dịch vụ ngoài gián đoạn. Phần bản đồ dùng OpenLayers kết hợp Mapbox cùng hai nguồn dự phòng mở Photon và OpenFreeMap để tránh phụ thuộc một nhà cung cấp.

#### 2.4.6. Công cụ hỗ trợ và kiểm thử

Đề tài chọn OpenPDF để xuất chứng từ hợp đồng và phiếu nhập có bảng biểu tiếng Việt, xuất báo cáo CSV tương thích tốt với Excel, Recharts vẽ biểu đồ trực quan cho khu vực quản trị, cùng JUnit và Vitest để tự động hóa kiểm thử hồi quy trước mỗi lần phát hành bản dựng mới.

---

## CHƯƠNG 3. PHÂN TÍCH VÀ THIẾT KẾ HỆ THỐNG

### 3.1. Thiết kế kiến trúc hệ thống

#### 3.1.1. Kiến trúc tổng thể và trách nhiệm các thành phần

Hệ thống BanquetHub tổ chức thành ba thành phần chính gồm giao diện đơn trang React, máy chủ API Spring Boot theo mô hình đơn khối mô-đun và cơ sở dữ liệu quan hệ PostgreSQL 17 gồm 41 bảng kèm vùng lưu tệp `/uploads/**` (Hình 3.1). Giao diện cung cấp màn hình cho ba nhóm người dùng gồm khách hàng, nhân viên vận hành và quản trị viên. Khi người dùng thao tác, trình duyệt gửi yêu cầu REST JSON qua HTTPS về máy chủ và hiển thị kết quả trả về.

*(Chèn `Hình 3.1`)*

Ở phía máy chủ, mọi yêu cầu đi qua bộ lọc `SecurityConfig` và `JwtAuthenticationFilter` để kiểm tra nguồn gốc CORS, xác minh chữ ký mã JWT và nạp trạng thái hoạt động mới nhất của tài khoản. Tiếp theo, tầng Controller kiểm tra định dạng dữ liệu đầu vào rồi chuyển sang tầng Service để xử lý quy tắc nghiệp vụ và quản lý giao dịch cơ sở dữ liệu. Tầng truy xuất dữ liệu dùng Spring Data JPA cho các thao tác cập nhật thực thể và `JdbcTemplate` cho truy vấn tổng hợp báo cáo trên PostgreSQL 17. Với các kết nối ngoài, trình duyệt chỉ gọi trực tiếp dịch vụ bản đồ Mapbox/Photon/OpenFreeMap và chuyển hướng sang biểu mẫu thanh toán SePay; còn xác thực thông báo IPN, truy vấn đối soát SePay, gọi Google Gemini API và gửi thư từ bảng hàng đợi `email_outbox` qua SMTP đều do máy chủ Spring Boot thực hiện để giữ khóa bảo mật phía máy chủ. Trách nhiệm cụ thể của các thành phần xử lý cốt lõi được trình bày tại Bảng 3.1.

*(Chèn `Bảng 3.1C`)*

#### 3.1.2. Mô hình triển khai cục bộ và đám mây

Ở môi trường phát triển cục bộ thể hiện tại khung trên Hình 3.2, cơ sở dữ liệu PostgreSQL 17 chạy trong container Docker ở cổng 5433, máy chủ Spring Boot chạy ở cổng 8080 và máy chủ phát triển Vite chạy ở cổng 5173 với cấu hình proxy chuyển tiếp `/api`, `/uploads` về cổng 8080 để trình duyệt làm việc trên cùng một nguồn gốc địa chỉ.

*(Chèn `Hình 3.4`)*

Khi đưa lên môi trường đám mây thể hiện tại khung dưới Hình 3.2, giao diện React biên dịch thành bộ tệp tĩnh `dist/` phân phối qua Vercel kèm biến `VITE_API_BASE_URL` và quy tắc rewrite SPA về `index.html`. Máy chủ Spring Boot được dựng tự động từ `backend/Dockerfile` trên Railway, lắng nghe cổng động `$PORT`, kết nối nội bộ với Railway PostgreSQL 17, cung cấp điểm cuối kiểm tra sức khỏe `/actuator/health` và ánh xạ thư mục `/app/uploads` sang Railway Volume để không mất ảnh minh chứng sau mỗi lần cập nhật bản dựng. Tên miền HTTPS cố định của Railway tiếp nhận trực tiếp webhook IPN từ cổng SePay Sandbox. Bốn quyết định kiến trúc cùng các giới hạn cần kiểm soát khi mở rộng quy mô được tổng hợp tại Bảng 3.2.

*(Chèn `Bảng 3.2`)*

### 3.2. Phạm vi và tác nhân hệ thống

Ranh giới trao đổi thông tin giữa BanquetHub với bốn nhóm người dùng trực tiếp và bốn hệ thống bên ngoài được xác định trên Hình 3.3 và liệt kê phạm vi tương tác cụ thể tại Bảng 3.3. Khách vãng lai chưa đăng nhập chỉ thao tác trên các tuyến công khai gồm xem món, định mức, phối thử dự toán, đăng ký và đăng nhập; các thao tác ghi dữ liệu đơn tiệc, thanh toán, hủy đơn, điều phối kho bếp và quản trị tài chính đều bắt buộc xác thực đúng vai trò và kiểm tra quyền sở hữu bản ghi.

*(Chèn `Hình 3.6` và `Bảng 3.4`)*

### 3.3. Phân tích yêu cầu hệ thống

#### 3.3.1. Yêu cầu chức năng

Các yêu cầu chức năng được nhóm theo mục tiêu sử dụng từ phía khách hàng đến kho bếp và quản trị. Mức ưu tiên Cao dành cho các chức năng hình thành giao dịch đặt tiệc, thanh toán, kiểm soát tồn kho và bảo vệ dữ liệu; mức Trung bình dành cho các chức năng hỗ trợ trải nghiệm và báo cáo quản trị (Bảng 3.4).

*(Chèn `Bảng 3.5`)*

#### 3.3.2. Yêu cầu phi chức năng

Các tiêu chí ở Bảng 3.5 là yêu cầu thiết kế và tiêu chí kiểm chứng của hệ thống, không dùng thay cho kết quả đo tải thương mại trên hạ tầng nhiều người dùng.

*(Chèn `Bảng 3.6`)*

#### 3.3.3. Các quy tắc ràng buộc nghiệp vụ

Để dữ liệu đơn tiệc, tồn kho và tài chính không rơi vào trạng thái mâu thuẫn khi người dùng thao tác sai trình tự hoặc gửi yêu cầu trực tiếp vào API, tầng dịch vụ và cơ sở dữ liệu duy trì 12 quy tắc nghiệp vụ cốt lõi tại Bảng 3.6.

*(Chèn `Bảng 3.6B`)*

### 3.4. Phân tích use case

#### 3.4.1. Sơ đồ use case tổng quát

Sơ đồ use case tổng quát (Hình 3.4) xác định ranh giới hệ thống BanquetHub cùng bốn nhóm chức năng chính gồm Tài khoản, Đặt tiệc, Thực hiện tiệc và Quản trị, gắn với bốn nhóm tác nhân người dùng.

*(Chèn `Hình 3.7`)*

Trên Hình 3.4, phạm vi tương tác của từng nhóm tác nhân được phân tách cụ thể:

- Khách vãng lai xem món ăn, xem thực đơn mẫu, phối thử thực đơn, trao đổi qua Chatbot và thực hiện đăng ký hoặc đăng nhập.
- Khách hàng kế thừa toàn bộ quyền của khách vãng lai, đồng thời quản lý hồ sơ, đặt tiệc trực tuyến, áp dụng voucher, thanh toán trực tuyến, theo dõi đơn tiệc và gửi yêu cầu hủy đơn.
- Nhân viên làm việc ở nhóm Thực hiện tiệc để xử lý tiến độ đơn tiệc đã thu tiền, lập yêu cầu xuất kho và tra cứu chấm công, phiếu lương cá nhân.
- Quản trị viên phụ trách nhóm Quản trị gồm quản trị người dùng, thông báo, món ăn và thực đơn, voucher, kho nguyên liệu, đơn tiệc, nhân sự, chấm công, bảng lương, chi phí và báo cáo tài chính.

Danh sách thống kê các use case chính đối chiếu với mã yêu cầu chức năng tương ứng được trình bày tại Bảng 3.7.

*(Chèn `Bảng 3.7GF`)*

#### 3.4.2. Sơ đồ use case của khách hàng

Sơ đồ use case khu vực khách hàng (Hình 3.5) chi tiết hóa các luồng tương tác của khách vãng lai và khách hàng đã đăng nhập. Trong sơ đồ, đăng ký tài khoản bắt buộc gắn bước xác thực OTP qua email, còn đặt tiệc trực tuyến bắt buộc kèm kiểm tra lịch phục vụ, mã ưu đãi và giữ chỗ nguyên liệu. Các thao tác tự phối thực đơn, lưu thực đơn cá nhân, gọi gợi ý AI, hủy đơn chờ thanh toán hay gửi yêu cầu hủy hoàn tiền là các nhánh mở rộng tùy nhu cầu của khách.

*(Chèn `Hình 3.8`)*

#### 3.4.3. Sơ đồ use case của nhân viên và quản trị viên

Ở cổng nội bộ, sơ đồ use case của nhân viên (Hình 3.6) giới hạn phạm vi thao tác trên các đơn đã thanh toán để cập nhật tiến độ phục vụ tuần tự, lập yêu cầu xuất kho kèm xác nhận lượng thực nhận, lập phiếu báo hỏng có ảnh minh chứng và tự tra cứu công, phiếu lương. Sơ đồ use case của quản trị viên (Hình 3.7) bao quát ba mảng điều hành: quản trị danh mục món và cấu hình nhận tiệc; quản trị kho, đơn tiệc, đối soát thanh toán và duyệt hủy hoàn tiền; cùng quản trị nhân sự, bảng lương và báo cáo tài chính.

*(Chèn `Hình 3.9`, `Hình 3.10`)*

#### 3.4.4. Đặc tả use case nhóm Tài khoản

##### 3.4.4.1. Đăng ký và xác thực tài khoản

Use case này bảo đảm chỉ tài khoản đã xác minh địa chỉ email qua mã OTP còn hiệu lực mới được kích hoạt và tham gia đặt tiệc, đồng thời mã hóa mật khẩu một chiều bằng BCrypt ngay tại máy chủ.

*(Chèn `Bảng 3.8.1`)*

##### 3.4.4.2. Đăng nhập và quản lý hồ sơ

Use case này phân tách cổng đăng nhập khách hàng với cổng nội bộ, kiểm tra trạng thái hoạt động của tài khoản trước khi cấp mã phiên JWT và chỉ cho phép cập nhật thông tin trên đúng hồ sơ đang đăng nhập.

*(Chèn `Bảng 3.8.2`)*

#### 3.4.5. Đặc tả use case nhóm Đặt tiệc

##### 3.4.5.1. Tạo thực đơn và gợi ý thực đơn AI

Khi khách tự phối món hoặc đổi số bàn (Hình 3.8), giao diện gửi danh sách món lên máy chủ để tính dự toán và đối chiếu tồn khả dụng mà chưa khóa kho. Khi khách yêu cầu gợi ý thực đơn theo ngân sách (Hình 3.9), máy chủ lọc bỏ món dị ứng, che thông tin cá nhân rồi gọi dịch vụ AI trả JSON và kiểm tra lại đơn giá, tồn kho; nếu dịch vụ ngoài lỗi, bộ phối dự phòng theo quy tắc sẽ tự động chạy thay thế.

*(Chèn `Bảng 3.8.4`, `Bảng 3.8.5`, `Hình 3.S1`, `Hình 3.S2`)*

##### 3.4.5.2. Đặt tiệc trực tuyến và giữ chỗ nguyên liệu

Khi khách xác nhận đặt tiệc, máy chủ kiểm tra chống gửi lặp, lịch phục vụ, sức chứa ngày/ca, mã ưu đãi và khóa dòng nguyên liệu theo thứ tự mã tăng dần để lưu đơn tiệc kèm bản chụp đơn giá món và phiếu giữ chỗ tạm trong cùng một giao dịch. Cấu trúc lớp dữ liệu đơn tiệc được biểu diễn tại Hình 3.10 và trình tự xử lý chi tiết tại Hình 3.11.

*(Chèn `Bảng 3.8.8`, `Hình 3.13`, `Hình 3.S3`)*

##### 3.4.5.3. Thanh toán trực tuyến

Luồng thanh toán trực tuyến tách rời bước chuyển hướng trình duyệt với bước xác thực thông báo kết quả IPN gửi trực tiếp từ cổng SePay. Máy chủ chỉ chuyển đơn sang Đã thanh toán và trừ tồn kho vật lý sau khi xác minh khóa bảo mật và khớp số tiền; nếu IPN đến trễ sau khi giữ chỗ hết hạn mà kho không đủ, đơn chuyển sang trạng thái Cần đối soát. Biểu đồ lớp thanh toán, biểu đồ tuần tự IPN và sơ đồ trạng thái vòng đời đơn được trình bày từ Hình 3.12 đến Hình 3.14.

*(Chèn `Bảng 3.8.9`, `Hình 3.14`, `Hình 3.S4`, `Hình 3.21`)*

##### 3.4.5.4. Hủy đơn và hoàn tiền

Với đơn chờ thanh toán, hệ thống hủy ngay và giải phóng phiếu giữ chỗ. Với đơn đã thanh toán hoặc đang chuẩn bị, yêu cầu hủy sẽ khóa tạm nút chuyển bước bên cổng nhân viên và đóng các phiếu xuất kho đang mở; quản trị viên quyết định hoàn nguyên liệu về kho theo giá vốn đã chụp hoặc giữ làm chi phí hao hụt trước khi xác nhận hoàn tiền (Hình 3.15).

*(Chèn `Bảng 3.8.23`, `Hình 3.S5`)*

#### 3.4.6. Đặc tả use case nhóm Thực hiện tiệc và Quản trị

##### 3.4.6.1. Xử lý đơn tiệc và yêu cầu xuất kho

Nhân viên tiếp nhận các đơn đã thu tiền, chuyển tiến độ phục vụ tuần tự từ Đã thanh toán sang Đang chuẩn bị và Hoàn thành khi đơn không ở trạng thái chờ duyệt hủy, đồng thời lập phiếu yêu cầu xuất kho theo nhu cầu thực tế của bếp và xác nhận số lượng thực nhận khi thủ kho bàn giao.

*(Chèn `Bảng 3.8.12`)*

##### 3.4.6.2. Quản lý kho, nhập kho và báo hỏng nguyên liệu

Ở phân hệ kho (Hình 3.16), phiếu nhập lưu nháp trước khi quản trị viên xác nhận để cộng tồn vật lý và tính lại giá vốn bình quân gia quyền theo công thức (2.3) (Hình 3.17). Với nguyên liệu hư hỏng (Hình 3.18), nhân viên chụp ảnh minh chứng gửi phiếu chờ duyệt; khi quản trị viên phê duyệt, máy chủ kiểm tra tồn vật lý sau khi trừ không thấp hơn tổng lượng đang giữ chỗ và chốt giá vốn hao hụt tại thời điểm duyệt.

*(Chèn `Bảng 3.8.17`, `Bảng 3.8.24`, `Hình 3.12`, `Hình 3.S6`, `Hình 3.S7`)*

### 3.5. Thiết kế cơ sở dữ liệu

#### 3.5.1. Lược đồ thực thể liên kết

Cơ sở dữ liệu quan hệ PostgreSQL được biểu diễn tổng quan trên Hình 3.19. Trong lược đồ, mọi khóa chính dùng kiểu tự tăng `BIGSERIAL`, các quan hệ phụ thuộc tài chính áp dụng `ON DELETE RESTRICT` để bảo toàn lịch sử đơn tiệc và phiếu kho, còn các bảng dòng chi tiết áp dụng `ON DELETE CASCADE` theo phiếu cha.

Toàn bộ 41 bảng dữ liệu xoay quanh bốn thực thể trung tâm là `users`, `ingredients`, `orders` và `payroll_periods`. Các bảng danh mục như `dishes`, `recipe_items`, `menus` và `vouchers` cung cấp dữ liệu tham chiếu cho quá trình đặt tiệc, nhưng khi khách chốt đơn, máy chủ sao chép cố định tên món, đơn giá bán vào `order_items` và lưu đơn giá vốn tại thời điểm trừ kho vào `order_ingredient_consumptions` để các đợt điều chỉnh giá về sau không làm lệch sổ sách cũ. Mọi biến động tồn kho từ nhập hàng, tiêu hao đơn tiệc, xuất bếp, hoàn kho hay báo hỏng đều ghi nối tiếp thành bản ghi mới trong `stock_movements` thay vì ghi đè trực tiếp số dư. Với các thực thể chịu tranh chấp đồng thời như giữ chỗ kho, giao dịch thanh toán và yêu cầu hủy đơn, lược đồ đặt sẵn ràng buộc `UNIQUE` và chỉ mục duy nhất có điều kiện tại tầng cơ sở dữ liệu nhằm chặn trùng lặp ngay cả khi nhiều yêu cầu đi tới máy chủ cùng lúc.

*(Chèn `Hình 3.37`)*

Để theo dõi rõ các khóa ngoại và ràng buộc theo từng luồng nghiệp vụ chính, lược đồ tổng quan được tách thành ba nhóm ERD trọng tâm:

- Nhóm kho nguyên liệu, nhà cung cấp và nhập kho (Hình 3.20): liên kết `suppliers`, `stock_receipts`, `stock_receipt_items` và `supplier_payments` với bảng trung tâm `ingredients`, đồng thời nối sang `stock_adjustments` và sổ biến động bất biến `stock_movements`.
- Nhóm thực đơn, đặt tiệc và giữ chỗ kho (Hình 3.21): liên kết danh mục `dishes`, `recipe_items`, `menus` với `orders`, `order_items`, `vouchers`, `voucher_usages` và `stock_reservations`.
- Nhóm thanh toán, hủy đơn và tiêu hao nguyên liệu (Hình 3.22): nối `orders` sang `payment_transactions`, `payment_notification_logs`, `order_ingredient_consumptions`, `order_cancellation_requests` và hàng đợi `email_outbox`.

*(Chèn `Hình 3.39`, `Hình 3.40`, `Hình 3.41`)*

#### 3.5.2. Ràng buộc, chỉ mục và từ điển dữ liệu

Các cột ràng buộc trọng tâm gồm `CHECK`, `UNIQUE`, chỉ mục duy nhất có điều kiện và cột chụp giá được tóm lược tại Bảng 3.8. Tiếp theo là đặc tả chi tiết 4 bảng dữ liệu cốt lõi nhất của hệ thống gồm: `ingredients`, `orders`, `payment_transactions` và `order_cancellation_requests`.

*(Chèn `Bảng 3.10`)*

*(Chèn `Bảng 3.10.4`, `Bảng 3.10.20`, `Bảng 3.10.27`, `Bảng 3.10.41`)*

### 3.6. Thiết kế API

#### 3.6.1. Quy ước phản hồi và mã trạng thái

Tầng REST API phân tách rõ bảy mã trạng thái HTTP (Bảng 3.9): `201 Created` cho thao tác tạo bản ghi mới; `400 Bad Request` cho dữ liệu biểu mẫu sai hoặc vi phạm hạn đặt trước 24 giờ; `401`/`403` cho lỗi xác thực và phân quyền; `409 Conflict` cho xung đột đồng thời như thiếu tồn khả dụng, trùng `idempotency_key` khác nội dung, lệch `previewHash` chốt lương hay đơn đã có yêu cầu hủy mở; và `429 Too Many Requests` khi vượt giới hạn 10 luồng gọi Gemini đồng thời.

*(Chèn `Bảng 3.11`)*

#### 3.6.2. Các điểm cuối giao dịch trọng tâm và phân quyền

Toàn bộ 214 ánh xạ API trên 40 Controller đặt dưới tiền tố `/api/v1`. Bảng 3.10 đặc tả các điểm cuối giao dịch cốt lõi nhất, còn Bảng 3.11 quy định ma trận phân quyền truy cập giữa bốn nhóm người dùng và các dịch vụ ngoài.

*(Chèn `Bảng 3.13` và `Bảng 3.14`)*

### 3.7. Thiết kế giao diện

Tệp `AppRouter.tsx` chia giao diện thành ba vùng bảo vệ theo vai trò thông qua `PublicLayout`, cổng đăng nhập nội bộ `/internal/login` và `AdminLayout` bọc trong `ProtectedRoute` (Hình 3.23). Mọi biểu mẫu đều giữ nguyên dữ liệu người dùng vừa nhập khi gặp lỗi `400`, khóa nút gửi khi đang tải API để tránh nhấp đúp và tự chuyển về đúng trang đăng nhập khi mã JWT hết hạn `401`.

*(Chèn `Hình 3.44`)*

Trước khi hiện thực chi tiết, bố cục hai màn hình có mật độ thao tác cao nhất được phác thảo rõ các vùng chức năng. Trên màn hình tự phối thực đơn và xác nhận đặt tiệc (Hình 3.24), thanh điều hướng phía trên giữ gọn năm mục chính gồm Trang chủ, Món tiệc, Thực đơn mẫu, Tự phối thực đơn và Tài khoản; cột trái dùng để lọc nhóm món, vùng giữa hiển thị thẻ món, cột phải ghim cố định bảng tóm tắt số bàn cùng tổng tạm tính, còn góc dưới bên phải đặt một nút tròn nhỏ mở hộp thoại Chatbot AI để khách hỏi tư vấn mà không làm rối thanh menu. Trên màn hình quản trị kho (Hình 3.25), thanh điều hướng dọc nằm bên trái, hàng đầu đặt bốn thẻ chỉ số tổng hợp tồn kho và giá vốn, phía dưới là bảng nguyên liệu kèm thao tác xem sổ biến động, kiểm kê và duyệt báo hỏng.

*(Chèn `Hình 3.45`, `Hình 3.46`)*

---

## CHƯƠNG 4. KẾT QUẢ TRIỂN KHAI VÀ KIỂM THỬ HỆ THỐNG

### 4.1. Môi trường triển khai

Các lượt kiểm thử tự động và đối chiếu số liệu được thực hiện trên môi trường cục bộ, đồng thời cấu hình sẵn quy trình triển khai đám mây tách giao diện React SPA trên Vercel với máy chủ container và PostgreSQL 17 trên Railway (Bảng 4.1).

*(Chèn `Bảng 4.1`)*

### 4.2. Kết quả xây dựng giao diện và nghiệp vụ

#### 4.2.1. Đăng ký, đăng nhập và quản lý tài khoản

Luồng xác thực tách riêng trang đăng nhập khách hàng kèm khôi phục mật khẩu hai bước qua OTP email (Hình 4.1) và trang đăng ký mới có thanh kiểm tra độ mạnh mật khẩu theo thời gian thực trước khi gửi mã OTP kích hoạt (Hình 4.2). Sau khi đăng nhập, khách hàng quản lý hồ sơ và lịch sử đơn tiệc thuộc chính tài khoản của mình.

*(Chèn `Hình 4.2`, `Hình 4.3`)*

#### 4.2.2. Tự phối thực đơn, gợi ý AI, đặt tiệc và hủy đơn

Khách hàng phối món trên màn hình Menu Builder (Hình 4.3) để đổi số bàn, xem tổng tạm tính và nhận cảnh báo ngay khi nguyên liệu vượt tồn khả dụng, hoặc dùng trợ lý AI gợi ý thực đơn theo ngân sách kèm bộ lọc dị ứng đã được máy chủ hậu kiểm giá và tồn kho (Hình 4.4).

*(Chèn `Hình 4.8`, `Hình 4.9`)*

Tại bước xác nhận đặt tiệc (Hình 4.5), khách điền thông tin liên hệ, chọn ngày ca hợp lệ, ghim tọa độ trên bản đồ OpenLayers và áp mã giảm giá. Sau khi máy chủ khóa giữ nguyên liệu 15 phút, màn hình hiển thị đồng hồ đếm ngược và chuyển sang cổng SePay Sandbox để thanh toán (Hình 4.6). Khi IPN xác nhận thành công, đơn chuyển trạng thái đã thanh toán trên trang chi tiết đơn kèm thanh tiến độ bốn bước và nút gửi yêu cầu hủy hoàn tiền khi đơn chưa hoàn thành (Hình 4.7).

*(Chèn `Hình 4.11`, `Hình 4.12`, `Hình 4.5`)*

#### 4.2.3. Điều phối bếp và quản lý kho, đơn tiệc, báo cáo

Trên cổng nội bộ, nhân viên vận hành xem lịch các đơn đã thanh toán, chuyển tiến độ phục vụ tuần tự, lập phiếu xuất kho nhiều đợt và gửi phiếu báo hỏng có ảnh chụp minh chứng (Hình 4.8). Ở khu vực quản trị kho, hệ thống hiển thị tổng quan tồn kho theo giá vốn bình quân cùng lịch sử biến động nhập xuất (Hình 4.9) và bảng đối chiếu tách riêng tồn vật lý, lượng đang giữ chỗ 15 phút với tồn khả dụng (Hình 4.10).

*(Chèn `Hình 4.13`, `Hình 4.19`, `Hình 4.21`)*

Quản trị viên theo dõi danh sách đơn tiệc, duyệt yêu cầu hủy hoàn tiền (Hình 4.11) và xem báo cáo Lợi nhuận tách biệt với báo cáo Dòng tiền (Hình 4.12). Trên bộ dữ liệu mẫu kỳ `01/01–03/12/2026`, báo cáo Lợi nhuận ghi nhận doanh thu `30.560.000` đồng, giá vốn `8.040.356` đồng, quỹ lương đã chốt `46.506.222` đồng và chi phí phát sinh `5.830.000` đồng, cho lợi nhuận ước tính `-29.816.578` đồng; trong khi báo cáo Dòng tiền chỉ cộng khoản thực chi nên dòng tiền thuần đạt dương `2.135.384` đồng, phản ánh rõ công nợ lương và chi phí chưa giải ngân.

*(Chèn `Hình 4.22`, `Hình 4.27`)*

### 4.3. Kiểm thử và đánh giá kết quả

Quá trình kiểm thử BanquetHub được thực hiện theo ba lượt chính trên môi trường cục bộ: Lượt 1 chạy toàn bộ 17 tệp kiểm thử tích hợp máy chủ gồm 207 ca bằng JUnit 5 và MockMvc trực tiếp trên cơ sở dữ liệu PostgreSQL 17; Lượt 2 chạy 6 tệp kiểm thử thành phần giao diện gồm 36 ca bằng Vitest, React Testing Library kèm kiểm tra biên dịch tĩnh TypeScript và đóng gói Vite; Lượt 3 gửi trực tiếp 10 yêu cầu HTTP vào cổng 8080 để đối chiếu phản hồi JSON với màn hình báo cáo Lợi nhuận và Dòng tiền trên dữ liệu mẫu kỳ `01/01–03/12/2026`. Phụ lục B ghi chi tiết phạm vi, môi trường và kết quả từng lượt.

Trước mỗi ca kiểm thử, hệ thống xác định rõ dữ liệu đầu vào, các bước thao tác và điều kiện kết quả mong đợi. Sau khi thực thi, kết quả thực tế về mã trạng thái HTTP, nội dung phản hồi và bản ghi lưu trong PostgreSQL được đối chiếu trực tiếp với từng tiêu chí. Môi trường và công cụ sử dụng cho từng lớp kiểm thử được liệt kê tại Bảng 4.2.

*(Chèn `Bảng 4.2`)*

#### 4.3.1. Tiêu chí đánh giá đạt và không đạt

Một ca kiểm thử được đánh giá Đạt khi đáp ứng toàn bộ điều kiện ở cột Đạt của Bảng 4.3. Nếu có ít nhất một điều kiện sai, ca được đánh giá Không đạt và ghi rõ giá trị lệch. Nếu ca chưa được thực thi trên trình duyệt thật, ca được ghi Chưa kiểm chứng kèm phạm vi đã thiết kế.

Đối với các ca dữ liệu không hợp lệ như sai mật khẩu, thiếu ảnh báo hỏng, gửi trùng khóa khác nội dung hay truy cập chéo vai trò, việc máy chủ từ chối đúng mã lỗi kèm giữ nguyên dữ liệu gốc là kết quả Đạt. Với ca đặt tiệc hoặc hủy đơn, nếu tổng tiền hiển thị đúng nhưng số tồn vật lý, lượng giữ chỗ hoặc giá vốn bình quân lưu trong cơ sở dữ liệu sai khác thì cả ca vẫn bị đánh giá Không đạt.

*(Chèn `Bảng 4.2B`)*

#### 4.3.2. Kiểm thử chức năng và bảo mật

Dữ liệu thử nghiệm ở Lượt 1 gồm tài khoản của ba vai trò khách hàng, nhân viên và quản trị viên; nguyên liệu thịt gà tồn 10 kg đơn giá bình quân 60.000 đồng/kg, sau đó xác nhận phiếu nhập thêm 10 kg giá 80.000 đồng/kg để cập nhật thành 20 kg giá bình quân 70.000 đồng/kg; đơn tiệc 12 bàn tiêu hao 7,2 kg gà tương ứng 504.000 đồng; và đơn 10 bàn tạm tính 24.500.000 đồng áp mã giảm 10% trần 1.500.000 đồng còn 23.000.000 đồng. Bảng 4.4 trình bày chi tiết dữ liệu, các bước thao tác và kết quả thực tế của 12 ca kiểm thử đại diện cho các luồng cốt lõi từ đăng ký, đặt tiệc, tranh chấp kho, thanh toán SePay IPN, hủy đơn hoàn tiền đến báo hỏng và chốt lương.

*(Chèn `Bảng 4.3BVQ`)*

Toàn bộ 17 tệp kiểm thử tích hợp JUnit 5 trên PostgreSQL 17 gồm 207 ca đều đạt yêu cầu với 0 lỗi, 0 bỏ qua trong 15,641 giây; các ca hồi quy về hủy đơn hoàn tiền và báo hỏng có ảnh xác nhận hệ thống chặn hoàn tồn hai lần, không cho bếp chuyển bước khi đơn đang chờ duyệt hủy và không cho phép tồn vật lý giảm thấp hơn lượng đang giữ chỗ.

#### 4.3.3. Kiểm thử giao diện và đóng gói triển khai

Ở Lượt 2, bộ 6 tệp kiểm thử giao diện Vitest thực thi 36/36 ca đạt yêu cầu trong 41,45 giây, bao phủ điều hướng phân quyền theo vai trò, thông báo lỗi biểu mẫu, khôi phục nháp tự phối thực đơn, đặt tiệc, yêu cầu hủy đơn và báo hỏng kho. Quá trình biên dịch tĩnh `tsc -b` và đóng gói `vite build` hoàn tất sạch 2.960 mô-đun ra thư mục `dist/` sẵn sàng triển khai lên Vercel, đồng thời rút gọn gói JavaScript khởi đầu từ 2.045,50 kB xuống 503,95 kB, còn 147,58 kB sau nén gzip.

Trong quá trình chạy Lượt 2 và đối chiếu API, ba lỗi thực tế đã được phát hiện và khắc phục dứt điểm trong mã nguồn: khôi phục cảnh báo khi món ăn lưu trong nháp `sessionStorage` vừa bị quản trị ẩn tại `MenuBuilderPage.tsx`; đọc đúng trường nhãn nhóm chi phí trên biểu đồ vành khuyên tại `AdminDashboardPage.tsx`; và đồng bộ tham số loại báo cáo `cash-flow` trên nút xuất CSV tại `AdminCashFlowReportPage.tsx`. Đối với 6 ca kiểm tra hiển thị đáp ứng ở sáu độ rộng khung nhìn từ `320 px` đến `1440 px` và 16 ca chạy tay chức năng, bảo mật trên trình duyệt thật, đề tài đã thiết kế đủ bước kiểm tra nhưng chưa lập biên bản thực thi nên được xếp vào nhóm Chưa kiểm chứng.

#### 4.3.4. Tổng hợp kết quả kiểm thử và đối chiếu API

Bảng 4.5 tổng hợp kết quả thực thi của 254 hạng mục kiểm thử tự động và đối chiếu trực tiếp trên bốn nhóm, đạt 254/254 ca không có lỗi; bộ 22 kịch bản chạy tay trên trình duyệt được giữ riêng cho lượt nghiệm thu thực tế trên bản triển khai công khai.

*(Chèn `Bảng 4.4SUM`)*

Ở Lượt 3, 10 yêu cầu HTTP gửi trực tiếp vào cổng 8080 trên bộ dữ liệu mẫu kỳ `01/01–03/12/2026` (Bảng 4.6) xác nhận phản hồi JSON của API báo cáo Lợi nhuận ở mức `-29.816.578` đồng và API báo cáo Dòng tiền ở mức `2.135.384` đồng trùng khớp từng đồng với số liệu hiển thị trên màn hình quản trị.

*(Chèn `Bảng 4.7`)*

---

## KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN

### Kết quả đạt được

Đồ án đã hoàn thiện nền tảng web BanquetHub đáp ứng yêu cầu đặt tiệc lưu động và quản lý vận hành tại một cơ sở. Với khách hàng, hệ thống hỗ trợ tra cứu món ăn kèm định lượng, tự phối thực đơn xem chi phí tạm tính, nhận gợi ý theo ngân sách, đặt tiệc chọn vị trí bản đồ, thanh toán trực tuyến và theo dõi tiến độ hoặc gửi yêu cầu hủy đơn. Với chủ cơ sở và nhân viên, hệ thống thống nhất quy trình kiểm soát lịch nhận tiệc, giữ chỗ nguyên liệu, quản lý nhập xuất – báo hỏng kho, điều phối bếp, tính lương và theo dõi tách bạch Lợi nhuận với Dòng tiền thực tế.

### Hạn chế của hệ thống

1. Hệ thống mới phục vụ mô hình một cơ sở với một kho nguyên liệu duy nhất, chưa hỗ trợ nhiều chi nhánh hoặc điều chuyển hàng giữa các kho.
2. Thanh toán trực tuyến mới chạy trên môi trường thử nghiệm và chưa tự động phát lệnh hoàn tiền qua ngân hàng; quản trị viên vẫn xác nhận chứng từ hoàn tiền thủ công.
3. Phần mềm mới quản lý nguyên liệu thực phẩm, chưa theo dõi thiết bị, dụng cụ phục vụ tiệc như bàn ghế, phông rạp, chén bát, âm thanh theo từng đơn và chưa kết nối phần mềm kế toán, hóa đơn điện tử hay kê khai thuế.

### Hướng phát triển

1. Bổ sung phân hệ quản lý thiết bị, dụng cụ và tài sản cơ sở kinh doanh để theo dõi cho mượn, bàn giao – thu hồi và hư hỏng gắn với từng đơn tiệc.
2. Kết nối cổng thanh toán thương mại kèm hoàn tiền tự động, tích hợp phần mềm kế toán, hóa đơn điện tử và kê khai thuế để khép gọn quy trình tài chính.
3. Mở rộng mô hình nhiều cơ sở, nhiều kho; bổ sung đánh giá sau tiệc của khách hàng và ứng dụng di động cho đội ngũ bếp, giao nhận hiện trường.

---

## TÀI LIỆU THAM KHẢO

[1] iPOS.vn và Nestlé Professional, "Thông cáo công bố Báo cáo thị trường kinh doanh ẩm thực tại Việt Nam năm 2025," 09/04/2026. [Trực tuyến]. Địa chỉ: https://ipos.vn/thong-cao-bao-chi-ipos-vn-va-nestle-professional-cong-bo-bao-cao-thi-truong-kinh-doanh-am-thuc-tai-viet-nam-nam-2025/ [Truy cập ngày 29/12/2026].

[2] Flyfood, "Đặt Tiệc Liên Hoan Gia Đình Cuối Tuần TPHCM: Đổi Gió Tại Gia, Chẳng Lo Dọn Rửa." [Trực tuyến]. Địa chỉ: https://flyfood.com.vn/dat-tiec-lien-hoan-gia-dinh-cuoi-tuan-tphcm-doi-gio-tai-gia-chang-lo-don-rua/ [Truy cập ngày 29/12/2026].

[3] PasGo, "Hướng dẫn cách đặt chỗ trên nền tảng PasGo." [Trực tuyến]. Địa chỉ: https://pasgo.vn/huong-dan/dat-cho-website/huong-dan-cach-dat-cho-tren-nen-tang-pasgo-23 [Truy cập ngày 29/12/2026].

[4] MISA CukCuk, "Hướng dẫn đặt chỗ, đặt món qua trang Order Online." [Trực tuyến]. Địa chỉ: https://helpv2.cukcuk.vn/vi/kb/huong-dan-dat-cho-dat-mon-qua-trang-order-online [Truy cập ngày 29/12/2026].

[5] SePay, "Sandbox Cổng thanh toán SePay." [Trực tuyến]. Địa chỉ: https://developer.sepay.vn/vi/cong-thanh-toan/sandbox [Truy cập ngày 29/12/2026].

[6] IFRS Foundation, "IAS 2 Inventories." [Trực tuyến]. Địa chỉ: https://www.ifrs.org/content/dam/ifrs/publications/pdf-standards/english/2021/issued/part-a/ias-2-inventories.pdf#page=8 [Truy cập ngày 29/12/2026].

[7] PostgreSQL Global Development Group, "PostgreSQL 17 Documentation: 3.4. Transactions." [Trực tuyến]. Địa chỉ: https://www.postgresql.org/docs/17/tutorial-transactions.html [Truy cập ngày 29/12/2026].

[8] PostgreSQL Global Development Group, "PostgreSQL 17 Documentation: 13.3. Explicit Locking." [Trực tuyến]. Địa chỉ: https://www.postgresql.org/docs/17/explicit-locking.html [Truy cập ngày 29/12/2026].

[9] SePay, "Luồng thanh toán Cổng Thanh Toán SePay." [Trực tuyến]. Địa chỉ: https://developer.sepay.vn/vi/cong-thanh-toan/luong-thanh-toan [Truy cập ngày 29/12/2026].

[10] SePay, "IPN xác nhận thanh toán Cổng Thanh Toán SePay." [Trực tuyến]. Địa chỉ: https://developer.sepay.vn/vi/cong-thanh-toan/IPN [Truy cập ngày 29/12/2026].

[11] Google AI for Developers, "Structured outputs, Gemini API." [Trực tuyến]. Địa chỉ: https://ai.google.dev/gemini-api/docs/structured-output [Truy cập ngày 29/12/2026].

[12] R. T. Fielding, "*Architectural Styles and the Design of Network-based Software Architectures*," Ph.D. dissertation, University of California, Irvine, 2000. [Trực tuyến]. Địa chỉ: https://ics.uci.edu/~fielding/pubs/dissertation/rest_arch_style.htm [Truy cập ngày 29/12/2026].

[13] Spring, "Spring Data JPA Reference: JPA." [Trực tuyến]. Địa chỉ: https://docs.spring.io/spring-data/jpa/reference/jpa.html [Truy cập ngày 29/12/2026].

[14] R. Fielding, M. Nottingham, and J. Reschke, "HTTP Semantics," RFC 9110, IETF, Jun. 2022. [Trực tuyến]. Địa chỉ: https://datatracker.ietf.org/doc/html/rfc9110#section-9.2.2 [Truy cập ngày 29/12/2026].

[15] OWASP Foundation, "Password Storage Cheat Sheet." [Trực tuyến]. Địa chỉ: https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html [Truy cập ngày 29/12/2026].

[16] M. Jones, J. Bradley, and N. Sakimura, "JSON Web Token (JWT)," RFC 7519, IETF, May 2015. [Trực tuyến]. Địa chỉ: https://datatracker.ietf.org/doc/html/rfc7519 [Truy cập ngày 29/12/2026].

[17] National Institute of Standards and Technology, "Role Based Access Control." [Trực tuyến]. Địa chỉ: https://csrc.nist.gov/projects/role-based-access-control [Truy cập ngày 29/12/2026].

[18] Vercel, "Rewrites on Vercel." [Trực tuyến]. Địa chỉ: https://vercel.com/docs/routing/rewrites [Truy cập ngày 29/12/2026].

[19] Railway, "Using Volumes." [Trực tuyến]. Địa chỉ: https://docs.railway.com/volumes [Truy cập ngày 29/12/2026].

---

## PHỤ LỤC A. HƯỚNG DẪN CÀI ĐẶT, TRIỂN KHAI VÀ TRÌNH DIỄN

### A.1. Cài đặt và chạy môi trường cục bộ

Cài đặt JDK 21, Maven 3.9+, Node.js 20+ và Docker Desktop. Chạy PostgreSQL 17 ở cổng 5433 tại `infra` bằng lệnh `docker compose up -d`, khởi chạy Spring Boot tại `backend` bằng `mvn spring-boot:run` ở cổng 8080 và chạy React tại `frontend` bằng `npm ci`, `npm run dev` ở cổng 5173. Chạy kiểm thử tự động bằng `mvn test` và `npm test`.

### A.2. Triển khai trên môi trường đám mây

1. Railway: tạo dịch vụ PostgreSQL 17 và Backend từ `backend/Dockerfile`, cấu hình biến kết nối DB, `APP_JWT_SECRET`, SePay Sandbox, `GEMINI_API_KEY`, SMTP, bật healthcheck `/actuator/health` và gắn Volume tại `/app/uploads`.
2. Vercel: trỏ vào `frontend` với lệnh `npm run build` ra thư mục `dist`, đặt `VITE_API_BASE_URL` tới miền HTTPS của Railway và cấu hình rewrite SPA về `/index.html`.
3. Cập nhật miền Vercel vào `APP_CORS_ALLOWED_ORIGINS`, `APP_WEBSITE_URL` trên Railway và khai báo webhook `/api/v1/payments/sepay/ipn` trên SePay Sandbox.

### A.3. Kịch bản trình diễn chính

Đăng nhập khách hàng, phối thực đơn 6 bàn trên Menu Builder, đặt tiệc có mã ưu đãi và đối chiếu giữ chỗ 15 phút bên kho quản trị. Thanh toán qua SePay Sandbox để kiểm chứng IPN chuyển đơn sang đã thanh toán và trừ tồn vật lý. Chuyển đơn sang đang chuẩn bị bên cổng nhân viên, gửi yêu cầu hủy từ phía khách để xác nhận khóa bếp, rồi duyệt hủy hoàn kho và xác nhận hoàn tiền phía quản trị.

### A.4. Kịch bản kiểm tra từ chối lỗi

Thử đặt vượt tồn khả dụng, gửi trùng `idempotencyKey` khác nội dung trả mã `409`, dùng tài khoản khách gọi `/admin` hoặc đơn người khác trả mã `403`, báo hỏng thiếu ảnh trả mã `400` và chốt lương với `previewHash` cũ trả mã `409`.

---

## PHỤ LỤC ĐÍNH KÈM
