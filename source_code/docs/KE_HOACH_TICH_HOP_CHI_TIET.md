# Kế hoạch tích hợp chi tiết từng Issue, Bộ bài test và Luồng nghiệp vụ Mới

Mục đích của tài liệu này là thống nhất lộ trình triển khai, ràng buộc kiểm soát, hợp đồng ngoại lệ và kịch bản kiểm thử cho toàn bộ `21` Issue Nhóm B trong [ISSUES.md](file:///c:/DATN---Book-catering-services/source_code/docs/ISSUES.md), kết nối trực tiếp với [TIEU_CHUAN_KIEM_THU.md](file:///c:/DATN---Book-catering-services/source_code/docs/TIEU_CHUAN_KIEM_THU.md). Tài liệu giải quyết các xung đột đánh số Flyway (`V26` đến `V31`), khóa chết chéo giữa các dịch vụ (`LK-01` đến `LK-06`), sai lệch nghiệp vụ ở trạng thái `APPROVED_REFUND_PENDING` hoặc xuất kho nhiều đợt, đồng bộ đặc tả với bốn nguyên tắc miền `R2`, và bố trí Pha 7 (`V31` - `ISS-29`) tích hợp sau cùng. Mọi mục cho các pha chưa triển khai ở thời điểm lập bảng đều ở trạng thái **kế hoạch đề xuất trước khi lập trình**.

---

## 0. Nguyên tắc vận hành cố định (`R2`) và Mốc nền kiểm chứng (`AS-IS`)

### 0.1. Bốn nguyên tắc vận hành cố định của hệ thống (`R2`)

Mục đích của phần này là khóa chặt các quy tắc nghiệp vụ bất biến trước khi đi vào thiết kế từng pha để loại bỏ các điểm mâu thuẫn từng xuất hiện trong bản kế hoạch cũ (`min_lead_time_hours = 0` và công khai số đơn tối đa theo ngày).

1. **Ba vai trò duy nhất trong toàn hệ thống:** Hệ thống chỉ có `Khách hàng` (`ROLE_USER`), `Nhân viên` (`ROLE_EMPLOYEE`, gọi chung cho nhân sự vận hành cập nhật tiến độ đơn `PAID -> PREPARING -> COMPLETED`, lập yêu cầu xuất kho và gửi phiếu báo hỏng) và `Quản trị viên` (`ROLE_ADMIN`). Không tạo vai trò bếp hoặc kho riêng. Đồng thời thu hẹp quyền tại [MediaUploadController.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/common/controller/MediaUploadController.java#L40) từ `@PreAuthorize("isAuthenticated()")` sang `@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")` để `ROLE_USER` không gọi được API tải ảnh nghiệp vụ.
2. **Thanh toán `100%` một lần duy nhất trong hạn `15` phút qua SePay:** Quy tắc thanh toán một giao dịch duy nhất tại [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L342-L346) và [PaymentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payments/service/PaymentService.java#L165) được giữ nguyên trên toàn bộ `20` Issue. Do thời gian đặt trước tối thiểu luôn `>= 24` giờ, nhánh co cửa sổ thanh toán ngắn hơn `15` phút (`OrderService.java:343-345`) không thể xảy ra, vì vậy `TC-STD-41` được chuyển mục đích sang kiểm tra chặn đơn `< 24` giờ trước bước tính hạn thanh toán `15` phút.
3. **Thời gian đặt tiệc trước tối thiểu luôn `>= 24` giờ:** Quản trị viên có thể tăng ngưỡng đặt trước lên `X` giờ/ngày (`24 <= minLeadTimeHours <= 720`), nhưng hệ thống từ chối mọi cấu hình tắt kiểm tra (`leadTimeEnabled = false`) hoặc hạ ngưỡng xuống dưới `24` giờ (`X = 0` hay `X = 6` bị loại bỏ hoàn toàn). Quy định này phải được khóa đồng thời ở CSDL (`CHECK (min_lead_time_hours BETWEEN 24 AND 720)`), DTO [UpdateBookingSettingsRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/UpdateBookingSettingsRequest.java#L49-L52) (`@Min(24) @Max(720)`), [BookingSettingsService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/BookingSettingsService.java#L225-L241) (sàn `>= 24`) và [AdminBookingSettingsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminBookingSettingsPage.tsx#L365-L368) (`min={24}`). Cấu hình mới `maxAdvanceBookingDays` là tùy chọn (`NULL` hoặc `1..365` ngày) với điều kiện `maxAdvanceBookingDays * 24 >= minLeadTimeHours`, kèm cảnh báo Admin UI nếu `maxAdvanceBookingDays == ceil(minLeadTimeHours / 24)` khi `serviceEndTime < 23:59`. Cơ chế dự phòng `24` giờ ở [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L186-L191) khi `bookingSettingsService == null` được giữ lại để bảo toàn constructor `9` tham số trong [BugFixesUnitTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/BugFixesUnitTest.java#L93-L127).
4. **Ẩn hạn mức số đơn tối đa theo ngày/ca khỏi giao diện khách hàng và endpoint công khai:** Quản trị viên cấu hình và theo dõi số liệu công suất ngày/ca qua `/api/v1/admin/booking-settings` và endpoint mới `GET /api/v1/admin/booking-settings/availability?date=YYYY-MM-DD`. Ở chiều công khai:
   - `GET /api/v1/orders/booking-settings` ([OrderPreviewController.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/controller/OrderPreviewController.java#L74-L78)) trả về `PublicBookingSettingsDto` (loại bỏ `dailyLimitEnabled`, `maxOrdersPerDay`, `slotLimitEnabled`, `maxOrdersPerSlot`, `countedStatuses`, `updatedBy`, `updatedAt`; chỉ giữ `serviceHoursEnabled`, `serviceStartTime`, `serviceEndTime`, `serviceSlots`, `minLeadTimeHours`, `maxAdvanceBookingDays`).
   - `GET /api/v1/orders/booking-availability` (`OrderPreviewController.java:65-72`) trả về `PublicBookingAvailabilityResponse` (chỉ gồm `date`, `dateFull`, `serviceHoursEnabled`, `serviceStartTime`, `serviceEndTime`, `minLeadTimeHours`, `maxAdvanceBookingDays`, và `slots[]` chứa `startTime`, `endTime`, `enabled`, `full`, thông báo phi số như `"Đang mở nhận đặt"`, `"Khung giờ này đã kín lịch"`).
   - Ngoại lệ ở `BookingSettingsService` bỏ chuỗi `(%d/%d đơn)` và bỏ tên ca `Morning/Afternoon/Dinner` khi báo kín ngày hoặc kín khung giờ; `ChatbotService`, [HomePage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/HomePage.tsx), [MenusPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenusPage.tsx), [MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx) và [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx) không hiển thị số đơn tối đa hoặc số suất còn lại. Trên `CheckoutPage.tsx`, bỏ hoàn toàn 3 thẻ ca thừa `Morning / Afternoon / Dinner` (`lines 901-960`) và bỏ các điều kiện `availability.dailyLimitEnabled` / `availability.slotLimitEnabled`, thay bằng bộ chọn mốc giờ bước `30` phút (tự động ẩn các mốc giờ thuộc khung giờ đã kín, tạm ngưng hoặc `< minLeadTimeHours` >= 24h) kèm 1 dòng thông báo trước các khoảng giờ không khả dụng ngay khi khách chọn ngày.

### 0.2. Dữ liệu hiện trạng đã xác minh (`AS-IS`, 2026-12-07)

Phần này tách riêng dữ liệu thực đo của hệ thống tại mốc hiện tại khỏi phần thiết kế đề xuất ở các mục sau.

- **Bộ kiểm thử Backend (`JUnit 5`):** Kho mã nguồn có `12` tệp kiểm thử (`12` lớp, `182` phương thức `@Test`, `0` `@ParameterizedTest`, `0` `@RepeatedTest`, `0` `@Disabled`). Khi chạy `.\mvnw.cmd test` tại `backend/` với `JAVA_HOME=C:\Users\Lenovo\.jdks\openjdk-25.0.1` trên PostgreSQL `17.11` (`localhost:5433/banquet_hub`), kết quả đạt `182/182` (`0` failed, `0` error, `0` skipped; sinh đủ `12` tệp `TEST-*.xml` trong `backend/target/surefire-reports/`). Lưu ý môi trường: shell mặc định không có `mvn` trong `PATH` và `JAVA_HOME` mặc định (JDK `17`) không nạp được bytecode Java `21` (`class file version 65.0`).
- **Biên dịch Frontend (`npm run build`):** Lệnh `tsc -b && vite build` thoát mã `0` (`dist/assets/index-BKYqddoW.js` có kích thước `2,044.23 kB`, gzip `494.30 kB`, phát `1` cảnh báo Rollup chunk `> 500 kB`). Frontend hiện có `0` bài test tự động.
- **Trạng thái `git status --short`:** Working tree có `3` tệp sửa chưa commit gồm [AuthService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/auth/service/AuthService.java#L30) (đã khôi phục `ZoneId.of("Asia/Ho_Chi_Minh")` cùng diff định dạng email HTML), [LoginPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/LoginPage.tsx) và [InternalLoginPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/InternalLoginPage.tsx) (tạm ẩn khối nút điền nhanh tài khoản mẫu), cùng thư mục `docs/` chưa theo dõi trên Git.

---

## 1. Thứ tự tích hợp tổng thể theo phụ thuộc kỹ thuật (`8` Pha / `V26`..`V31`)

Mục đích của thứ tự `8` Pha dưới đây là loại bỏ xung đột đánh số Flyway giữa các pha, giữ cho các tệp dùng chung nhiều Issue ([StockReceiptService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/inventory/service/StockReceiptService.java), [ChatbotService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/ChatbotService.java), [ProfitReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ProfitReportService.java), [DishFormModal.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/features/admin/DishFormModal.tsx)) chỉ phải chỉnh sửa theo đúng trình tự phụ thuộc, và đặt `ISS-29` ở Pha 7 sau cùng sau khi toàn bộ quy trình kho tuần (`V28`) và kiểm soát giá vốn món (`V29`) đã hoàn tất.

| Pha | Migration Flyway | Nhóm Issue / Hạ tầng chung | Phạm vi thay đổi chính | Điều kiện đóng pha |
|---|---|---|---|---|
| **Pha 0** | Không DDL (`V25`) | `ISS-25`, `ISS-09`, `ISS-10` | Hoàn tác `git diff` 3 tệp (`AuthService.java`, `LoginPage.tsx`, `InternalLoginPage.tsx`) về commit `d06bbf4` (`Q1/6`); khóa mốc `182/182` Surefire XML và `npm run build` mã `0`; xác minh `ISS-09`, `ISS-10` | `TC-STD-00` đạt đủ `12/12` tệp XML mới, `vite build` thoát mã `0` |
| **Pha 1** | Không DDL (`V25`) | `ISS-01`, `ISS-02`, `ISS-03`, `ISS-04`, `ISS-10`, `ISS-11` + Hạ tầng chung | Ẩn công suất ngày trên `/orders/booking-settings` & `/orders/booking-availability`, mở `/admin/booking-settings/availability`; sửa `CheckoutPage.tsx` bỏ 3 ô `Morning/Afternoon/Dinner` thay bằng chọn giờ bước `30` phút ẩn giờ kín (`R2`), tách `minLeadTimeHours`, fallback lỗi; thu gọn payload ẩn danh `GET /api/v1/payments/reference/{ref}` (`Q5/6`); cập nhật `Phase8ExtensionIntegrationTest:194`; sửa lỗi biên `ISS-03`, banner `HIDDEN` & `guestCount` `ISS-04`, `<Legend>` & `React.lazy` `ISS-11`; cấu hình `application.yml` (`5MB`/`6MB`), `MediaUploadController` (`ADMIN`/`EMPLOYEE`), `reportService.ts` (`Blob` error), `apiClient.ts` (`401`), `stockExportService.ts` (`PENDING`/`IN_PROGRESS`) | `TC-STD-01`..`03`, `06`..`08`, `45` đạt; `npm run build` giảm dung lượng chunk chính |
| **Pha 2** | `V26__order_cancellation_requests.sql` | `ISS-17`, `ISS-18`, `ISS-19` | Thêm cột hủy trên `orders`, bảng `order_cancellation_requests` + partial unique index, `email_outbox.cancellation_request_id` + 2 partial unique index, `'ORDER_CANCELLATION'` trên `stock_movements`, `order_ingredient_consumptions.restocked`, `'CANCELLED'` trên `stock_export_requests`; hỏi `SePayQueryService.probeOrderStatus` khi hủy chưa trả tiền; duyệt hoàn tiền `RESTOCK_INGREDIENTS`/`ABSORB_COST`, khóa tiến độ `OrderFulfillmentService`, giữ `PaymentStatus.REFUNDED` ở `PaymentService`, `ReservationExpiryScheduler` tách transaction từng đơn, `CashFlowReportService` + giao diện 3 cổng `ISS-19` | `TC-STD-15`..`20`, `24`, `37`, `42`, `47` đạt; `Phase4IntegrationTest:172-188` đồng bộ |
| **Pha 3** | `V27__inventory_spoilage_evidence.sql` | `ISS-21` | Mở rộng `stock_adjustments` (`adjustment_category`, `evidence_image_url`, `unit_cost_snapshot`, `approval_status`, cột người duyệt); tách báo hỏng `SPOILAGE` (`PENDING -> APPROVED/REJECTED`) và giữ tương thích ngược `MANUAL_CORRECTION` cho Admin; giao diện upload và duyệt ảnh | `TC-STD-21`, `24`, `38`, `48` đạt; `Phase2` và `Phase3` xanh |
| **Pha 4** | `V28__weekly_virtual_stock_allocation.sql` | `ISS-22` | Thêm `ingredients.weekly_supply_capacity`, `stock_reservations.event_week_start`/`event_week_end` + `WEEKLY_COMMITTED`, `stock_receipts.planned_receipt_date`; giữ chỗ tuần hiện tại vs tuần tương lai (`NULL` ưu tiên nhận đơn khách theo `Q3/6`), công thức `GREATEST(0, reserved - oic)`, cho phép `adjustStock` dương, quy tắc giao tuần Chủ nhật `23:55` -> Thứ Hai `00:05`, hợp nhất xuất kho `StockExportRequestService` (`LK-03`), cảnh báo thiếu hụt & **lập lịch nhập kho hàng tuần** (`DRAFT`) trên `AdminReservationsPage` | `TC-STD-22`..`24`, `43`, `49` đạt; tách ca tuần này/tuần sau ở `Phase3` & `Phase4` |
| **Pha 5** | `V29__booking_horizon_and_dish_price_histories.sql` | `ISS-27`, `ISS-28` (Phần 1 & Phần 2), `ISS-08`, đồng bộ `ISS-05` | Khóa `CHECK (min_lead_time_hours BETWEEN 24 AND 720)` và `max_advance_booking_days`; tạo `dish_price_histories`; đồng bộ 1 lượt `StockReceiptService` (`LK-05`, hoàn `avg_unit_cost`, `currentWeekReserved`, chặn hủy theo `Q4/6` Phương án A + nút nhân bản phiếu đã hủy sang nháp), `ChatbotService` (bỏ tên ca `Morning/Dinner`, đồng bộ `ISS-08`+`27`+`18`+`22`), và khối báo cáo (`ProfitReportService`, `DashboardService` tách `paidRevenue` vs `eventRevenue` theo `Q6/6`, `InventoryReportService`, `RevenueReportService`) | `TC-STD-04`, `05`, `09`..`14`, `25`..`30`, `33`..`36`, `39`, `41`, `44`, `50` đạt |
| **Pha 6** | `V30__user_lock_schedules.sql` | `ISS-12`, `ISS-06`, `ISS-07` | Thêm cột khóa trên `users` và bảng `user_lock_schedules` (hỗ trợ `UNLOCK_ONLY`), sửa `!user.isActive()` trong `AuthService.verifyEmail`/`resendVerification`, `UserLockScheduleScheduler`, UI `AdminUsersPage`; bổ sung Vitest, Playwright E2E (`375/768/1440 px`), test tải `Semaphore(10)` & 20 luồng, đồng bộ số liệu; thêm `vercel.json`, `render.yaml` và externalize URL trong `SePayConfig` | `TC-STD-31`, `32`, `40`, `46`, `51`, `52` đạt |
| **Pha 7 (Sau cùng)** | `V31__table_size_scaling_and_pricing.sql` | `ISS-29` | Quy đổi mốc chuẩn gốc về **bàn `6` người (`100%`)**, thêm chọn **bàn `10` người/bàn** co giãn định lượng theo `%`; thêm `table10_portion_increase_percent` và `table10_price_increase_percent` trên `catering_booking_settings`, `dishes.price_table_10` (tùy chọn ghi đè), snapshot loại bàn/hệ số trên `orders` và `customer_saved_menus`; sửa `AdminBookingSettingsPage`, `DishFormModal` (chỉnh cả giá bàn 6 và bàn 10), `OrderPreviewService`, `OrderService`, `MenuCandidateService`, `MenuBuilderPage`, `CheckoutPage`, `DishDetailPage`, `MenuDetailPage`, `AiMenuPage` | `TC-STD-53`..`56` đạt và toàn bộ bộ test nền + Pha 1..6 xanh |

---

## 2. Kế hoạch chi tiết, Ma trận kiểm soát và Bộ bài test cho `21` Issue Nhóm B

Phần này trình bày đầy đủ cả `6` Issue đã kiểm chứng ở trạng thái `DONE`/`PARTIAL` (`ISS-01`, `ISS-02`, `ISS-03`, `ISS-05`, `ISS-09`, `ISS-10`) lẫn `15` Issue còn lại (từ Pha 0 đến Pha 7 tích hợp sau cùng), kèm phần Hạ tầng chung ở Pha 1.

### 2.1. Pha 0: Nền tảng xác thực, múi giờ và hồi quy gốc (`ISS-25`, `ISS-09`, `ISS-10`)

#### `ISS-25`: Khôi phục múi giờ `Asia/Ho_Chi_Minh` và Khóa mốc kiểm thử nền
- **Hiện trạng (`AS-IS`) và Thay đổi (`TO-BE`):** [AuthService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/auth/service/AuthService.java#L30) trong working tree đã có `ZoneId.of("Asia/Ho_Chi_Minh")`, còn [LoginPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/LoginPage.tsx) và [InternalLoginPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/InternalLoginPage.tsx) đang ẩn các nút điền nhanh tài khoản mẫu. Theo quyết định `Q1/6` (`Q4`), toàn bộ 3 tệp này sẽ được hoàn tác sạch về commit `d06bbf4` (đã có `Asia/Ho_Chi_Minh` và giữ nguyên nút demo) trước khi tách nhánh `feat/group-b-integration`, bảo đảm `@AfterEach` ở [Phase3IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase3IntegrationTest.java#L95-L103) và [Phase8ExtensionIntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase8ExtensionIntegrationTest.java#L57-L69) khôi phục sạch hàng `id = 1` của `catering_booking_settings`, và xuất đủ `12/12` tệp Surefire XML mới.
- **Validation & Exception:** Không phát sinh `ZoneRulesException` / `ExceptionInInitializerError`; giữ chuẩn `401 INVALID_CREDENTIALS`, `403 PORTAL_ACCESS_DENIED`, `404 NOT_FOUND`, `409 CONFLICT` tại [GlobalExceptionHandler.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/common/exception/GlobalExceptionHandler.java).
- **Tác động bài toán cũ:** Phục hồi luồng đăng ký, OTP, quên mật khẩu và đặt lại mật khẩu trên `AuthService`; sửa nguyên nhân làm trượt `BugFixesUnitTest.forgotPasswordAndResetPasswordFlow` (`1/4` lỗi ở lần chạy cũ).
- **Bài test (`TC-STD-00`):** Chạy `BugFixesUnitTest`, chạy toàn bộ `12` lớp JUnit (`182/182` `@Test`) bằng `.\mvnw.cmd test` với JDK 25 trên PostgreSQL `5433`, kiểm tra mốc thời gian OTP `+15m` theo `+07:00`, chạy `npm run build` thoát mã `0` và kiểm giao diện `/login`, `/internal/login` trên `375/768/1440 px`.

#### `ISS-09`: Đồng bộ luồng xác thực email OTP (`V22`) cho `Phase1` & `Phase3` (`DONE` kèm lưu ý liên kết `ISS-12`)
- **Hiện trạng (`AS-IS`) và Thay đổi (`TO-BE`):** Kiểm chứng tại [Phase1IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase1IntegrationTest.java#L106-L128) và [Phase3IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase3IntegrationTest.java#L169-L200) xác nhận luồng OTP đã đồng bộ và chạy xanh (`8/8` và `34/34`). Hai điểm cần hoàn thiện khi tích hợp tiếp: (1) bổ sung kiểm tra `!user.isActive()` trong `AuthService.verifyEmail` và `resendVerification` (thực hiện ở Pha 6 cùng `ISS-12` để tài khoản bị khóa không thể kích hoạt OTP); (2) tách dần phụ thuộc vào 3 biến `static` trong `Phase3IntegrationTest.java:105-107` khi cập nhật các ca tuần tiệc ở `V28`.
- **Validation & Exception:** `409 CONFLICT` khi đăng ký email đã xác thực, `401 INVALID_CREDENTIALS` khi OTP sai hoặc quá `15` phút, `400 BUSINESS_RULE_VIOLATION` khi gửi lại OTP cho tài khoản đã xác thực, `404 NOT_FOUND` khi email không tồn tại.
- **Tác động bài toán cũ:** Đảm bảo chuỗi test `tc16`..`tc24` của `Phase3` nhận JWT hợp lệ từ User B sau khi xác thực OTP.
- **Bài test (`TC-STD-00`, `TC-STD-52`):** Kiểm chứng `Phase1IntegrationTest` (`8/8`), `Phase3IntegrationTest` (`34/34`), mốc hết hạn OTP `14:59` vs `15:01`, và luồng `!user.isActive()` trên `verifyEmail`/`resendVerification` ở Pha 6.

#### `ISS-10`: Thống nhất chính sách truy cập `GET /api/v1/payments/reference/{reference}` (`DONE`)
- **Hiện trạng (`AS-IS`) và Thay đổi (`TO-BE`):** Kiểm chứng tại [SecurityConfig.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/common/config/SecurityConfig.java#L91), [PaymentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payments/service/PaymentService.java#L357-L364) và [Phase4IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase4IntegrationTest.java#L215-L225): endpoint mở ẩn danh (`userId == null`) phục vụ polling tại [PaymentResultPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/PaymentResultPage.tsx#L68), còn khi đã đăng nhập (`userId != null && !admin`) thì `requireOwner` chặn `403 FORBIDDEN` đối với `ROLE_USER` khác chủ đơn và `ROLE_EMPLOYEE`. Theo quyết định `Q5/6`, ở Pha 1 bổ sung thu gọn payload cho nhánh `userId == null`: chỉ trả `orderId`, `orderStatus`, `paymentStatus`, `checkoutConfigured` và giao dịch khớp `reference`, còn `reservation = null` và `statusHistories = []`.
- **Validation & Exception:** `reference` không khớp giao dịch nào trả `404 NOT_FOUND`; user khác hoặc `ROLE_EMPLOYEE` có JWT trả `403 FORBIDDEN`; chủ đơn, `ROLE_ADMIN` hoặc ẩn danh nhận `200 OK`.
- **Tác động bài toán cũ:** Giữ nguyên hành vi `Phase4IntegrationTest.ownershipAndRoleChecksProtectPayments`; khi `ISS-18` triển khai, `PaymentResultPage` phải hiển thị được trạng thái `CANCELLED`/`REFUNDED`.
- **Bài test (`TC-STD-00`, `TC-STD-52`):** Xác thực lại `Phase4IntegrationTest` (`16/16`), kiểm thử `PaymentResultPage` ở `375/768/1440 px` cho cả 2 nhánh còn JWT và mất JWT.

---

### 2.2. Pha 1: Hạ tầng lỗi chung, Tuân thủ `R2` công khai và Sửa lỗi Frontend (`ISS-01`, `ISS-02`, `ISS-03`, `ISS-04`, `ISS-11`)

#### Hạ tầng dùng chung (Không DDL)
- **Thay đổi:**
  - Cấu hình `spring.servlet.multipart.max-file-size: 5MB` và `max-request-size: 6MB` trong [application.yml](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/resources/application.yml) để tệp từ `1MB` đến `5MB` không bị Spring chặn trước khi vào controller, còn tệp `> 5MB` kích hoạt đồng nhất `MaxUploadSizeExceededException` (`413 FILE_TOO_LARGE`).
  - Sửa `MediaUploadController.java:40` từ `@PreAuthorize("isAuthenticated()")` sang `@PreAuthorize("hasAnyAuthority('ROLE_ADMIN', 'ROLE_EMPLOYEE')")`.
  - Cập nhật [reportService.ts](file:///c:/DATN---Book-catering-services/source_code/frontend/src/services/reportService.ts#L151-L154) và [apiClient.ts](file:///c:/DATN---Book-catering-services/source_code/frontend/src/services/apiClient.ts#L14-L80): giải mã `Blob` có `type === 'application/json'` khi API xuất CSV trả lỗi `400`/`403` để `extractErrorMessage` hiển thị đúng câu tiếng Việt từ server; bổ sung response interceptor cho `401 UNAUTHORIZED` bỏ qua các đường dẫn `/auth/**` để không nuốt lỗi `401 INVALID_CREDENTIALS` khi đăng nhập sai.
  - Sửa lệch Enum trạng thái phiếu xuất kho từ `REQUESTED`/`PARTIALLY_ISSUED` sang `PENDING`/`IN_PROGRESS` trên [stockExportService.ts](file:///c:/DATN---Book-catering-services/source_code/frontend/src/services/stockExportService.ts#L4-L11), [AdminStockExportsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminStockExportsPage.tsx#L28-L39,L703) và [EmployeeStockExportsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/employee/EmployeeStockExportsPage.tsx#L25-L33) để khôi phục nút *"Xuất đợt"*, *"Chốt hoàn tất"*, *"Từ chối"*.

#### `ISS-01` & `ISS-02`: Ẩn công suất ngày/ca theo `R2`, Sửa lỗi biên ca phục vụ và Dự phòng `CheckoutPage`
- **Hiện trạng (`AS-IS`) và Thay đổi (`TO-BE`):** Hai Issue này đã có nền `V24` (`PARTIAL`), nhưng đang vi phạm `R2` do lộ `maxOrdersPerDay`, `dailyBookedCount`, `dailyRemainingCount`, `maxOrdersPerSlot`, `bookedCount`, `remainingCount` trên 2 endpoint công khai, trên [BookingSettingsService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/BookingSettingsService.java#L196-L198,L280-L303) và trên `CheckoutPage.tsx:181-199,843-949`. Đồng thời, `CheckoutPage.tsx` đang ẩn quy định đặt trước tối thiểu khi `serviceHoursEnabled = false` (`line 893-897`), xóa trắng dữ liệu nếu `/booking-availability` trả `500` (`line 264-265`), và kiểm tra sai mã ca `'EVENING'` (`line 919`); `BookingSettingsService` cho phép lọt ca khi `serviceHoursEnabled = false && slotLimitEnabled = true` (`G-01`) và có độ lệch biên `endTime` nếu `serviceEndTime` đổi mà ca cuối chưa khớp.
- **Thay đổi mục tiêu:**
  - *Backend:* Tách `PublicBookingSettingsDto` cho `GET /api/v1/orders/booking-settings` và `PublicBookingAvailabilityResponse` cho `GET /api/v1/orders/booking-availability` (loại bỏ mọi số đếm và cờ `dailyLimitEnabled`/`slotLimitEnabled`, chỉ trả `dateFull` và `slots[].full` boolean cùng thông báo phi số không nhắc tên ca `Morning/Dinner`). Bổ sung `GET /api/v1/admin/booking-settings/availability?date=YYYY-MM-DD` (`ROLE_ADMIN`) trả đầy đủ `BookingAvailabilityResponse` phục vụ Quản trị viên. Bỏ `(%d/%d đơn)` khỏi thông báo `BusinessValidationException`. Tại `BookingSettingsService.updateSettings`, nếu `slotLimitEnabled = true` bắt buộc `serviceSlots` không rỗng với ít nhất `1` khung giờ bật (`enabled = true`), và nếu `serviceHoursEnabled = true` thì các khung giờ bật phải phủ kín khoảng `[serviceStartTime, serviceEndTime]`; khi `serviceHoursEnabled = false && slotLimitEnabled = true`, từ chối `eventTime` nằm ngoài các khung giờ bật bằng `BusinessValidationException` phi số.
  - *Frontend:* `CheckoutPage.tsx` giữ state `publicSettings` độc lập với `availability` (giữ thông báo đặt trước và khung giờ khi `/booking-availability` lỗi `500`, tách hiển thị `minLeadTimeHours` khỏi `serviceHoursEnabled`), **xóa bỏ hoàn toàn 3 ô chọn ca `Morning / Afternoon / Dinner` (`lines 901-960`)**, thay ô `<input type="time">` bằng bộ chọn mốc giờ bước `30` phút (ẩn các giờ thuộc khung giờ kín, tạm ngưng hoặc `< now + minLeadTimeHours`) kèm 1 dòng thông báo trước các khung giờ không khả dụng khi chọn ngày. Xóa toàn bộ badge/text chứa số đơn tối đa hoặc số suất còn lại. Đồng bộ giá trị mặc định khởi tạo ở `AdminBookingSettingsPage.tsx:35` về `15` đơn và `['PENDING_PAYMENT', 'PAID', 'PREPARING']`.
- **Validation & Exception:** `maxOrdersPerDay`, `maxOrdersPerSlot` trong `[1..500]`; `maxOrdersPerSlot <= maxOrdersPerDay` khi cả hai bật; `countedStatuses` chỉ nhận tập hợp `PENDING_PAYMENT, PAID, PREPARING, COMPLETED`; `serviceStartTime < serviceEndTime`; mã ca không trùng; sai DTO trả `400 VALIDATION_ERROR`, vi phạm logic trả `400 BUSINESS_RULE_VIOLATION`, tranh chấp khóa singleton `id = 1` trả `409 CONCURRENT_MODIFICATION`, non-Admin trả `403 FORBIDDEN`.
- **Tác động bài toán cũ:** Cập nhật `Phase8ExtensionIntegrationTest.java:194` (thay khẳng định `dailyRemainingCount == 2` bằng kiểm tra `dateFull == false` và trường số lượng bị ẩn khỏi JSON công khai). Giữ nguyên `Phase3IntegrationTest` (`@BeforeEach`/`@AfterEach` tắt/bật giới hạn ngày & giờ) và `Phase4IntegrationTest`.
- **Bài test (`TC-STD-01` viết lại, `TC-STD-02`, `TC-STD-03`, `TC-STD-06`, `TC-STD-07`, `TC-STD-34`):** Kiểm tra 2 endpoint công khai không chứa trường số công suất, Admin `/admin/booking-settings/availability` trả đủ số liệu, `serviceHoursEnabled = false && slotLimitEnabled = true` chặn giờ ngoài ca, `CheckoutPage` giữ dữ liệu nền khi `500`, `2` luồng tranh suất cuối chỉ `1` đơn thành công, kiểm UI `375/768/1440 px`.

#### `ISS-03`: Thực đơn đã lưu theo tài khoản khách hàng (`DONE` kèm sửa `2` lỗi biên)
- **Hiện trạng (`AS-IS`) và Thay đổi (`TO-BE`):** Bảng `customer_saved_menus` và [CustomerSavedMenuService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/savedmenus/service/CustomerSavedMenuService.java#L31-L240) đã hoàn chỉnh cho CRUD và cách ly chủ sở hữu, nhưng tồn tại `3` lỗi biên (`G-02`): (1) [MySavedMenusPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MySavedMenusPage.tsx#L68-L78) gửi cả món `HIDDEN` khi sửa tên/ghi chú, làm `PUT /api/v1/customer/saved-menus/{id}` từ chối; (2) `validateTableAndGuest` chạy trước khi gán mặc định `tableCount = 5` / `guestCount = tableCount * 10`, dẫn đến bỏ qua kiểm tra tỷ lệ `4..15` khách/bàn nếu gửi thiếu một trong hai trường; (3) `MenuBuilderPage.tsx:246` ghi cứng `tableCount * 10` thay vì giữ `guestCount` đang chọn. Cần sửa `CustomerSavedMenuService` để gán giá trị mặc định/cũ trước khi chạy `validateTableAndGuest`, bổ sung xử lý cho phép cập nhật metadata thực đơn khi còn món `HIDDEN` cũ (hoặc lọc bỏ món `HIDDEN` kèm thông báo trên `MySavedMenusPage`), và giữ `guestCount` hợp lệ trong `MenuBuilderPage.tsx:246`.
- **Validation & Exception:** `name` `2..150` ký tự, `note <= 500`, `defaultTableCount` `1..500`, `defaultGuestCount` `1..7500` và `4 * tables <= guests <= 15 * tables`, `source` thuộc `MANUAL | AI_RECOMMENDATION`, không trùng `dishId`. Sai quyền hoặc khác chủ đơn trả `403 FORBIDDEN`, không tồn tại trả `404 NOT_FOUND`.
- **Tác động bài toán cũ:** Cách ly hoàn toàn khỏi bảng `menus` mẫu công khai và giữ bất biến `order_items` của đơn cũ; giữ nguyên `Phase8ExtensionIntegrationTest.java:329-389`.
- **Bài test (`TC-STD-45`, `TC-STD-06`):** Kiểm tra CRUD đầy đủ, `403` cho `ROLE_USER` khác/`ROLE_EMPLOYEE`/`ROLE_ADMIN`, đổi tên thực đơn đang chứa món `HIDDEN`, payload `null` một phần bị chặn tỷ lệ, lưu giữ đúng `guestCount` từ `MenuBuilderPage` và hiển thị `/my-menus` ở `375/768/1440 px`.

#### `ISS-04`: Cảnh báo món `HIDDEN` và bảo toàn `guestCount` ở `MenuBuilderPage` (`PARTIAL`)
- **Hiện trạng (`AS-IS`) và Thay đổi (`TO-BE`):** [OrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/OrderDetailPage.tsx#L125-L139) đã chuyển sang khóa `banquethub_builder_draft` và truyền `guestCount`, nhưng `MenuBuilderPage.tsx:176-188` vẫn lọc im lặng món `HIDDEN`, `handleReorder` chưa lưu `dishName` dự phòng, `CatalogPage.tsx:132` và `DishDetailPage.tsx:52` chưa ghi `guestCount` vào bản nháp (làm lệch khi `tableCount = 2` mà mặc định `guestCount = 60`), và `CheckoutPage` nhận bản nháp trực tiếp có món `HIDDEN` chỉ khóa đặt mà chưa hướng dẫn loại bỏ. Cần bổ sung `dishName` vào `handleReorder`, tính `guestCount = tableCount * 10` khi khởi tạo bản nháp từ `CatalogPage`/`DishDetailPage`, đồng bộ lại `guestCount` trong `MenuBuilderPage` nếu `tableCount` đổi vượt biên `4..15`, bọc `try/catch` khi `JSON.parse`, và hiển thị banner nêu tên/số món ngừng phục vụ.
- **Validation & Exception:** JSON hỏng trong `sessionStorage` được khôi phục an toàn về giỏ trống; nếu món `HIDDEN` lọt tới `POST /api/v1/orders` thì `OrderService` trả `400 BUSINESS_RULE_VIOLATION`.
- **Tác động bài toán cũ:** Cải thiện luồng `OrderDetailPage -> MenuBuilderPage -> CheckoutPage` và giỏ nhanh từ `CatalogPage`/`DishDetailPage`/`AiMenuPage`/`ChatbotWidget`, không làm gãy test Backend.
- **Bài test (`TC-STD-08`):** Tái tạo đơn còn đủ món `ACTIVE`, tái tạo đơn có `1` món hoặc toàn bộ món `HIDDEN`, kiểm tra `CatalogPage` (`2` bàn -> `20` khách), kiểm tra chuỗi JSON lỗi không gây trắng màn hình, và bọc dòng banner ở `375 px`.

#### `ISS-11`: Nhãn tiếng Việt biểu đồ tròn và tách chunk tại `AdminDashboardPage` (`OPEN`)
- **Hiện trạng (`AS-IS`) và Thay đổi (`TO-BE`):** Backend `CostBreakdownDto` đã trả tên tiếng Việt đúng, nhưng [AdminDashboardPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminDashboardPage.tsx#L515-L562) dùng `<Legend>` của Recharts v3 khiến chú giải lặp chữ `"amount"`, đồng thời [AppRouter.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/routes/AppRouter.tsx#L1-L75) import tĩnh toàn bộ hơn `40` trang làm `index-BKYqddoW.js` lên `2,044.23 kB`. Cần sửa `<Legend>` đọc đúng `entry?.payload?.name` (hoặc giữ khối chú giải chi tiết bên dưới kèm `Tooltip` tiếng Việt) và xử lý trạng thái mảng chi phí bằng `0`; chuyển các trang Admin/Employee và trang ít dùng sang `React.lazy(...)` bọc trong `<Suspense>` + `ErrorBoundary` tại `AppRouter.tsx`; cấu hình `manualChunks` trong [vite.config.ts](file:///c:/DATN---Book-catering-services/source_code/frontend/vite.config.ts) cho `recharts`, `ol`, `react-router-dom`.
- **Validation & Exception:** `costStructure` toàn `0` hiển thị thông báo rỗng không lỗi SVG; lỗi API `/cost-structure` hiện qua `extractErrorMessage`; non-Admin nhận `403 FORBIDDEN`.
- **Tác động bài toán cũ:** Không thay đổi cấu trúc JSON API Dashboard; giữ xanh `Phase7BusinessReportingIntegrationTest:439-446`.
- **Bài test (`TC-STD-08`, `TC-STD-52`):** Kiểm tra `3` nhãn tiếng Việt trên biểu đồ tròn, trường hợp `1` khoản `> 0` và `3` khoản `= 0`, `npm run build` thoát mã `0` với chunk chính giảm dưới `500 kB`, kiểm điều hướng lazy route trên `375/768/1440 px`.

---

### 2.3. Pha 2 (`V26`): Hủy đơn trước thanh toán và Yêu cầu hủy / Hoàn tiền đơn đã trả tiền `100%` (`ISS-17`, `ISS-18`, `ISS-19`)

#### Thay đổi CSDL (`V26__order_cancellation_requests.sql`)
- Bổ sung trên `orders`: `cancellation_reason VARCHAR(500)`, `cancelled_at TIMESTAMPTZ`, `cancelled_by BIGINT REFERENCES users(id)`.
- Tạo bảng `order_cancellation_requests` với `source IN ('CUSTOMER', 'ADMIN')`, `status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING', 'REFUNDED', 'REJECTED')`, `stock_resolution IN ('NONE', 'RESTOCK_INGREDIENTS', 'ABSORB_COST')`, `refund_amount NUMERIC(15,2) >= 0`, `refund_method IN ('BANK_TRANSFER', 'CASH', 'SEPAY_MANUAL')`, `refund_request_id VARCHAR(64) UNIQUE`, `refund_reference`, `refund_requested_at`, `refunded_at`, và partial unique index `uq_open_cancellation_request_per_order ON order_cancellation_requests(order_id) WHERE status IN ('PENDING_REVIEW', 'APPROVED_REFUND_PENDING')`.
- Mở rộng `stock_movements.reference_type` thêm `'ORDER_CANCELLATION'`.
- Bổ sung cột `order_ingredient_consumptions.restocked BOOLEAN NOT NULL DEFAULT FALSE` để giữ vết kiểm toán khi `RESTOCK_INGREDIENTS` hoàn trả tồn kho mà không xóa mất dữ liệu lịch sử.
- Mở rộng ràng buộc `stock_export_requests.status` thêm giá trị `'CANCELLED'` để đóng dứt điểm các phiếu xuất kho đang `IN_PROGRESS` khi đơn bị hủy.
- Mở rộng `email_outbox`: thêm `cancellation_request_id BIGINT NULL REFERENCES order_cancellation_requests(id) ON DELETE SET NULL`, thêm loại `'ORDER_CANCELLED'`, `'CANCELLATION_REJECTED'`, `'REFUND_CONFIRMED'`, và thay `UNIQUE(order_id, event_type)` bằng `2` partial unique index (gắn `order_id, event_type` khi `cancellation_request_id IS NULL`, và gắn `cancellation_request_id, event_type` khi `cancellation_request_id IS NOT NULL`).

#### `ISS-17`: Hủy đơn `PENDING_PAYMENT` có đối soát `SePayQueryService`
- **Thay đổi Backend & Frontend:**
  - Cập nhật [OrderService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderService.java#L473-L570) và [SePayQueryService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payments/service/SePayQueryService.java#L33-L68): tách hàm nội bộ `probeOrderStatus(reference)` không chịu cooldown `30` giây của nút tra cứu thủ công, thực hiện HTTP call **ngoài** khóa bi quan DB. Chỉ khi SePay trả `200` chưa có giao dịch `CAPTURED`+`APPROVED` hoặc `404` xác định chưa khởi tạo hóa đơn trên cổng thì mới được tiếp tục hủy; mọi lỗi `401`, `429`, `5xx`, hoặc `IOException`/timeout đều xử lý an toàn (fail-safe) chặn hủy bằng `BusinessValidationException` (`G-04`). Nếu SePay báo đã thu `CAPTURED`+`APPROVED`, khóa lại `Order` -> `PaymentTransaction` -> quyết toán sang `PAID` rồi báo đơn đã thanh toán.
  - Bổ sung kiểm tra `payments.existsByOrderIdAndStatus(id, "REVIEW_REQUIRED")` trong `cancelOrder` (bên cạnh `order.paymentStatus == PAYMENT_REVIEW`). Nếu chưa thu tiền: đóng `payment_transactions` thành `CANCELLED`, chuyển `orders` sang `CANCELLED` (lưu `cancellation_reason`, `cancelled_at`, `cancelled_by`), nhả giữ chỗ kho, gọi `VoucherService.rollbackVoucherUsage(order)`, mở lại suất ngày và xếp email `ORDER_CANCELLED` vào [EmailOutboxService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/notifications/service/EmailOutboxService.java#L34-L41) (cho phép `ORDER_CANCELLED` trên đơn `UNPAID` nhưng giữ nguyên chặn `PAYMENT_CONFIRMED`/`ORDER_PREPARING`/`ORDER_COMPLETED` nếu chưa `PAID`).
  - Giao diện [OrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/OrderDetailPage.tsx#L171-L185) và [AdminOrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminOrderDetailPage.tsx#L53-L61) bỏ khóa nút hủy theo `hasOpenAttempt` và `!currentPayment`.
- **Validation & Exception:** Giữ nguyên `CancelOrderRequest.reason` chỉ dùng `@Size(max = 500)` (không đặt `@NotBlank` trên DTO để tương thích các test gửi body rỗng `G-05`, Service dùng lý do mặc định khi rỗng còn UI bắt buộc nhập). Giữ nguyên `OrderService` ném `400 BUSINESS_RULE_VIOLATION` khi `ROLE_EMPLOYEE` gọi `cancelOrder` (`Phase3IntegrationTest.java:1008`), và giữ cả overload constructor `9` tham số và `10` tham số để không gãy `BugFixesUnitTest`. Quá `15` phút thì commit `EXPIRED` rồi trả `400`; `IOException`/`401`/`429`/`5xx` SePay trả `400`; trùng khóa IPN trả `409 CONCURRENT_MODIFICATION`.
- **Tác động bài toán cũ:** Cập nhật `Phase4IntegrationTest.openPaymentPreventsCancellationUntilAttemptExpires` (`lines 172-188`) sang `2` nhánh mock `SePayQueryService` (chưa thu -> hủy được; đã thu -> quyết toán `PAID` và từ chối hủy). Dọn sạch `email_outbox` trong `@AfterEach` của `Phase3`/`Phase4`/`Phase8`.
- **Bài test (`TC-STD-15`, `TC-STD-16`, `TC-STD-47`):** Hủy khi SePay báo chưa thu, chặn hủy và tự quyết toán khi đã thu, fail-safe khi SePay timeout/`401`/`429`/`5xx`, tranh chấp đồng thời hủy với IPN, body rỗng và quá hạn `15` phút.

#### `ISS-18` & `ISS-19`: Yêu cầu hủy, Hoàn tiền `100%` một lần, Khóa tiến độ và Giao diện 3 cổng
- **Thay đổi Backend:**
  - Triển khai `7` endpoint theo [BAO_CAO_YEU_CAU_SUA_CODE_CHUC_NANG_HUY_DON.md](file:///c:/DATN---Book-catering-services/source_code/docs/report/BAO_CAO_YEU_CAU_SUA_CODE_CHUC_NANG_HUY_DON.md#L82-L90): `POST /orders/{id}/cancellation-requests`, `GET /orders/{id}/cancellation-requests`, `GET /admin/cancellation-requests`, `POST /admin/cancellation-requests/{reqId}/approve`, `POST /admin/cancellation-requests/{reqId}/reject`, `POST /admin/cancellation-requests/{reqId}/mark-refunded`, `POST /admin/orders/{id}/cancel-and-refund`.
  - Cập nhật `OrderService.getOrderById` và `getOrderByCode` (`lines 429-432, 452-455`) cho phép `ROLE_EMPLOYEE` đọc đơn có `paymentStatus` là `PAID`, `REFUNDED` hoặc đơn đã thanh toán chuyển sang `PAYMENT_REVIEW` (tránh khóa nhân viên xem đơn đang xử lý hoặc đã hoàn tiền).
  - Cập nhật [OrderFulfillmentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderFulfillmentService.java#L18-L33) khóa chuyển bước `PAID -> PREPARING -> COMPLETED` nếu tồn tại yêu cầu hủy `PENDING_REVIEW` hoặc `APPROVED_REFUND_PENDING`.
  - Trong duyệt hoàn tiền (`OrderCancellationService`): luôn khóa `orders(orderId)` **trước** `order_cancellation_requests(reqId)` (`LK-02`); đóng mọi phiếu xuất kho `PENDING -> REJECTED` và `IN_PROGRESS -> CANCELLED` cho **cả hai** nhánh `RESTOCK_INGREDIENTS` và `ABSORB_COST`; với `RESTOCK_INGREDIENTS`, gọi `voucherService.rollbackVoucherUsage(order)` **trước** khi khóa `ingredients` tăng dần theo ID (`LK-04`), chỉ cộng trả kho lượng thực tế có trong `order_ingredient_consumptions` (theo công thức bình quân gia quyền `(oldStock * oldAvg + restockQty * unitCostSnapshot) / (oldStock + restockQty)` và đặt `restocked = TRUE`, ghi `StockMovement(ADJUSTMENT, ORDER_CANCELLATION)` `G-06`), còn đơn chưa xuất kho chỉ nhả `stock_reservations` sang `RELEASED` mà không cộng `current_stock`.
  - Cập nhật `PaymentService` (`applyVoid` `line 208`, `flagReview` `line 224`, `resolveReview CLOSE_MANUALLY` `line 260`) không bao giờ ghi đè `PaymentStatus.REFUNDED` (hoặc đơn `CANCELLED` đang `APPROVED_REFUND_PENDING`) bằng `PAYMENT_REVIEW` hay `UNPAID`; khi `CLOSE_MANUALLY`, khôi phục `REFUNDED` nếu có yêu cầu hoàn tiền đã `REFUNDED`, ngược lại `PAID` nếu còn giao dịch `SUCCESS` khác, ngược lại `UNPAID`.
  - Cập nhật [ReservationExpiryScheduler.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reservations/service/ReservationExpiryScheduler.java#L45-L87) (`LK-01`): bỏ `@Transactional` bọc cả vòng lặp `for`, chạy mỗi đơn hết hạn trong một `TransactionTemplate` riêng và cập nhật `payment_transactions` trước `stock_reservations` và `vouchers` (thứ tự `2 -> 4 -> 6 -> 8`).
  - Cập nhật [CashFlowReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/CashFlowReportService.java#L36-L79) và [ReportExportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ReportExportService.java#L130-L148) bổ sung khoản chi hoàn tiền `refundedToCustomers` từ `order_cancellation_requests WHERE status = 'REFUNDED'` theo `refunded_at`.
- **Thay đổi Frontend (`ISS-19`):** Cập nhật `types.ts`, `orderService.ts`, `OrderDetailPage.tsx`, [OrderProgress.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/components/OrderProgress.tsx#L75-L175) (vô hiệu hóa nút tiến độ khi có yêu cầu hủy mở, sửa câu mô tả mặc định khi `CANCELLED`), [EmployeeOrdersPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/employee/EmployeeOrdersPage.tsx), [EmployeeOrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/employee/EmployeeOrderDetailPage.tsx), [AdminOrdersPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminOrdersPage.tsx), `AdminOrderDetailPage.tsx`, [AdminPaymentsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminPaymentsPage.tsx) (tab/lọc `REFUNDED`) và [AdminCashFlowReportPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminCashFlowReportPage.tsx) (dòng chi thứ 4).
- **Validation & Exception:** `reason` `5..500` ký tự không rỗng; `decisionNote` bắt buộc khi `reject`; `0 <= refundAmount <= order.totalAmount`; `BANK_TRANSFER` bắt buộc `refundReference` khi `refundNow = true && refundAmount > 0`; `ROLE_EMPLOYEE` hoặc khách khác gọi `/cancellation-requests` trả `403 FORBIDDEN`; gửi trùng yêu cầu mở hoặc 2 Admin duyệt cùng lúc trả `409`.
- **Tác động bài toán cũ:** Mở rộng kiểm tra khóa tiến độ trên `OrderFulfillmentService` (`Phase4`) và bổ sung `refundedToCustomers` vào `CashFlowReportResponse` (`Phase7`) với tính tương thích ngược các trường cũ.
- **Bài test (`TC-STD-17`..`20`, `24`, `26`, `37`, `42`, `47`):** Gửi yêu cầu hủy đồng thời (`409`), khóa tiến độ của `ROLE_EMPLOYEE`, từ chối `2` lần liên tiếp không lỗi `email_outbox` (`TC-STD-42`), duyệt `RESTOCK_INGREDIENTS` (cả đã xuất một phần và `WEEKLY_COMMITTED`) vs `ABSORB_COST`, quy trình 2 bước `APPROVED_REFUND_PENDING -> mark-refunded`, IPN trễ hoặc `TRANSACTION_VOID` không xóa `REFUNDED`, kiểm giao diện 3 cổng ở `375/768/1440 px`.

---

### 2.4. Pha 3 (`V27`): Báo hỏng nguyên liệu kèm ảnh minh chứng (`ISS-21`)

- **Thay đổi DB (`V27__inventory_spoilage_evidence.sql`):** Thêm trên `stock_adjustments`: `adjustment_category VARCHAR(30) NOT NULL DEFAULT 'MANUAL_CORRECTION' CHECK (IN ('MANUAL_CORRECTION', 'SPOILAGE', 'RECEIPT_CANCEL_LOSS'))`, `evidence_image_url VARCHAR(500) NULL`, `unit_cost_snapshot NUMERIC(18,4) NULL`, `approval_status VARCHAR(20) NOT NULL DEFAULT 'APPROVED' CHECK (IN ('PENDING', 'APPROVED', 'REJECTED'))`, `reviewed_by`, `reviewed_by_name`, `reviewed_at`, `review_note`, cùng ràng buộc `SPOILAGE` bắt buộc có `evidence_image_url` và `quantity_change < 0`. Backfill `unit_cost_snapshot` cho dữ liệu cũ từ `stock_movements`/`ingredients`.
- **Thay đổi Backend & Frontend:** [InventoryService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/inventory/service/InventoryService.java#L168-L249) tách `2` nhánh: `SPOILAGE` (của `ROLE_EMPLOYEE` qua `/api/v1/employee/inventory/spoilage-reports` hoặc `ROLE_ADMIN`) lưu `PENDING` không trừ `current_stock` và chưa gán `unit_cost_snapshot`; khi Admin duyệt `APPROVED` mới khóa bi quan, kiểm tra `newStock >= 0` và `newStock >= currentWeekReserved` (chỉ kiểm tra sàn giữ chỗ khi `change < 0`), trừ tồn, chụp cứng `unit_cost_snapshot = avgUnitCost` và ghi `StockMovement`. Nhánh `MANUAL_CORRECTION` giữ tương thích ngược cho `ROLE_ADMIN` (mặc định khi `adjustmentCategory == null` ở payload cũ) và cũng chụp `unit_cost_snapshot`. Bổ sung giao diện tải ảnh, lập báo hỏng cho Nhân viên và hàng chờ duyệt có xem ảnh trên [AdminIngredientsInventoryPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminIngredientsInventoryPage.tsx#L645-L750).
- **Validation & Exception:** `SPOILAGE` bắt buộc `evidenceImageUrl` và `quantityChange <= -0.001`; `reject` bắt buộc `reviewNote`; tệp sai MIME trả `400`, vượt `5MB` trả `413 FILE_TOO_LARGE`; duyệt trùng phiếu không phải `PENDING` hoặc tụt dưới giữ chỗ trả `400`; `ROLE_USER` gọi upload/báo hỏng hoặc `ROLE_EMPLOYEE` gọi `approve`/`reject`/`MANUAL_CORRECTION` trả `403 FORBIDDEN`; 2 Admin duyệt cùng lúc trả `400`/`409`.
- **Tác động bài toán cũ:** Giữ xanh `Phase2IntegrationTest` (`TC-14`, `TC-15`, `testWeightedAverageCostWhenOldCostZero`) và `Phase3IntegrationTest.tc25`.
- **Bài test (`TC-STD-21`, `24`, `38`, `48`):** Gửi `PENDING` chưa trừ kho/P&L -> duyệt `APPROVED` chụp `unit_cost_snapshot` trước khi nhập giá mới, từ chối `REJECTED` kèm lý do, biên `-0.001` vs `-0.0004`, 2 Admin duyệt đồng thời, `ROLE_USER` `403` và file `> 5MB` `413` trên `MediaUploadController`, kiểm UI `375/768/1440 px`.

---

### 2.5. Pha 4 (`V28`): Tách kho vật lý với giữ chỗ tuần tiệc và lượng hàng ảo (`ISS-22`)

- **Thay đổi DB (`V28__weekly_virtual_stock_allocation.sql`):** Thêm `ingredients.weekly_supply_capacity NUMERIC(12,3) NULL CHECK (>= 0)` (theo `Q3/6`: `NULL` ưu tiên nhận đơn khách cho các tuần tương lai); mở rộng `stock_reservations` với `event_week_start DATE NOT NULL`, `event_week_end DATE NOT NULL` (Thứ Hai đến Chủ Nhật theo `Asia/Ho_Chi_Minh`) và `'WEEKLY_COMMITTED'` trên `status`; bổ sung `stock_receipts.planned_receipt_date DATE NULL` phục vụ lập lịch nhập kho hàng tuần.
- **Thay đổi Backend & Frontend:**
  - [StockReservationService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reservations/service/StockReservationService.java#L48-L205): phân nhánh tuần hiện tại (`weekStart <= currentWeekStart`, đối chiếu `current_stock - currentWeekReserved`) vs tuần tương lai (`weekStart > currentWeekStart`: nếu `weekly_supply_capacity != null` thì đối chiếu `weekly_supply_capacity - targetWeekReserved`; nếu `weekly_supply_capacity == null` thì **không chặn đơn khách**, ưu tiên nhận đơn và ghi nhận nhu cầu tuần cho Admin). Cập nhật toàn bộ `getAvailableStock`, `getAvailableStocks`, `getStockAvailabilityList` (mặc định tuần hiện tại nếu không truyền `eventDateTime`) và `checkAndReserveStock` dùng công thức phần giữ còn lại cho đơn `WEEKLY_COMMITTED` ở tuần hiện tại:
    `GREATEST(0, sri.reserved_quantity - COALESCE(oic.quantity_used, 0))` (với `oic.restocked = FALSE`), tránh trừ trùng lượng đã xuất một phần ở phiếu `IN_PROGRESS`.
  - `PaymentService.settle` (`lines 282-337`): xử lý ranh giới Chủ nhật `23:55` sang Thứ Hai `00:05` bằng cách đối chiếu tuần của `reservation.createdAt` (VN zone): nếu `createdWeekStart < reservation.eventWeekStart` (đơn được tạo từ tuần trước cho tuần tiệc sau, kiểm tra theo `weekly_supply_capacity`), vẫn chốt sang `WEEKLY_COMMITTED` ngay cả khi IPN về sau `00:00` Thứ Hai để Admin nhập và xuất hàng qua `StockExportRequest` thay vì trượt giả sang `PAYMENT_REVIEW`. Đơn tạo trong cùng tuần tổ chức vẫn trừ `current_stock` -> `CONSUMED`.
  - [StockExportRequestService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/inventory/service/StockExportRequestService.java#L88-L218) (`LK-03`, `G-13`): tại `createRequest`, `issueBatch`, `completeIssuance`, `rejectRequest`, đọc `order_id` không khóa trước; nếu có `order_id`, khóa `orders(orderId)` đầu tiên, sau đó khóa `stock_export_requests(id)`, `stock_reservations`, rồi `ingredients` tăng dần theo ID. Chặn `createRequest`/`issueBatch` nếu đơn đã `CONSUMED`, đã hủy, hoặc đang có yêu cầu hủy mở (`PENDING_REVIEW`, `APPROVED_REFUND_PENDING`). Trong `issueBatch`, trừ `current_stock`, ghi `StockExportBatchItem` (`unit_cost_snapshot`), và upsert `order_ingredient_consumptions` (`quantity_used += delta`, `total_cost += deltaCost`, `unit_cost_snapshot = ROUND(new_total_cost / new_qty_used, 4)`). Khi `completeIssuance` (hoặc `finalizeAfterBatch = true`), chuyển `stock_reservations.status = FULFILLED`.
  - `OrderFulfillmentService.transition`: ngoài chặn yêu cầu hủy mở (`V26`), bắt buộc `reservation.status IN ('CONSUMED', 'FULFILLED')` và không còn phiếu `StockExportRequest` nào đang ở `PENDING` hoặc `IN_PROGRESS` (không dùng điều kiện `EXISTS(oic)` đơn thuần để tránh cho hoàn thành khi mới xuất Đợt 1).
  - `InventoryService.adjustStock:198-205`: đặt điều kiện kiểm tra sàn giữ chỗ tuần hiện tại **chỉ** khi `change.compareTo(BigDecimal.ZERO) < 0` để cho phép điều chỉnh dương sau giao tuần Thứ Hai kể cả khi `current_stock < currentWeekReserved`.
  - [AdminReservationsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminReservationsPage.tsx#L257-L343): bổ sung bộ lọc tuần tiệc, hiển thị trạng thái `WEEKLY_COMMITTED`, cảnh báo thiếu hụt (`Cần nhập thêm = MAX(0, Nhu_cầu_tuần - Tồn_hiện_tại - Đã_lên_lịch_DRAFT)`), và chức năng **Lập lịch nhập kho hàng tuần** (chọn NCC + `planned_receipt_date` để sinh sẵn `StockReceipt` ở trạng thái `DRAFT` cho các nguyên liệu thiếu trong tuần).
- **Validation & Exception:** Thiếu tồn tuần hoặc vượt `weekly_supply_capacity` trả `400 BUSINESS_RULE_VIOLATION` (`canProceed = false` ở preview); xuất cho đơn `CONSUMED`, có yêu cầu hủy mở, hoặc chốt `PREPARING`/`COMPLETED` khi chưa hoàn tất xuất kho trả `400`; tranh chấp khóa trả `409`.
- **Tác động bài toán cũ:** Cập nhật `Phase3IntegrationTest` (`tc08..14, 25`) và `Phase4IntegrationTest` (`fixture` `+7d` / `settled(f)` / `fulfillmentRequiresPaymentAndOnlyAllowsForwardSteps`) tách bạch ca tuần hiện tại và ca tuần tương lai; `Phase5` và `Phase9` giữ nguyên tương thích khi `orderId` null.
- **Bài test (`TC-STD-22`, `23`, `24`, `43`, `49`):** Thanh toán đơn tuần hiện tại (`CONSUMED`) vs tuần sau (`WEEKLY_COMMITTED`), đặt đơn tuần sau khi `current_stock = 0`, xuất kho `2` đợt ở 2 mức giá (`total_cost` cộng dồn chính xác), chống trừ lần 2 đơn `CONSUMED`, khóa `PREPARING`/`COMPLETED` khi mới xuất `IN_PROGRESS` hoặc chưa xuất, giao tuần Thứ Hai `00:00` (không trừ trùng `IN_PROGRESS`, cho phép `adjustStock` dương, quy tắc Chủ nhật `23:55`), đồng thời `2` luồng đặt tuần sau, và UI `AdminReservationsPage` / `AdminStockExportsPage` (`PENDING`/`IN_PROGRESS`) ở `375/768/1440 px`.

---

### 2.6. Pha 5 (`V29`): Quy tắc đặt trước `>= 24h`, Giá bán/Giá vốn, Chatbot và Báo cáo P&L (`ISS-27`, `ISS-28`, `ISS-08`, `ISS-05`)

#### Thay đổi CSDL (`V29__booking_horizon_and_dish_price_histories.sql`)
- Cập nhật `catering_booking_settings`: sửa ràng buộc sang `CHECK (min_lead_time_hours BETWEEN 24 AND 720)` (đảm bảo mọi hàng hiện có đều `>= 24`) và thêm `max_advance_booking_days INT NULL CHECK (max_advance_booking_days IS NULL OR max_advance_booking_days BETWEEN 1 AND 365)`.
- Tạo bảng `dish_price_histories` (`id`, `dish_id`, `old_price`, `new_price`, `estimated_cost_at_change`, `reason`, `changed_by`, `changed_by_name`, `changed_at`).

#### `ISS-27`: Cấu hình đặt trước `>= 24h`, trần ngày tương lai và đồng bộ luồng đặt tiệc
- **Thay đổi Backend & Frontend:** Áp dụng chặt `R2` trên `UpdateBookingSettingsRequest` (`@Min(24) @Max(720)`, `maxAdvanceBookingDays` `@Min(1) @Max(365)`), `BookingSettingsService` (kiểm tra `minLeadTimeHours >= 24`, `maxAdvanceBookingDays * 24 >= minLeadTimeHours`, tách `3` tầng thông báo quá khứ / thiếu `X` giờ / vượt `N` ngày). Trên Frontend, cập nhật `AdminBookingSettingsPage.tsx` (`min={24}`, thêm ô `maxAdvanceBookingDays` và cảnh báo nếu biên giờ cuối ngày hẹp), đồng thời cập nhật `HomePage.tsx` (bỏ `"48 tiếng"` cứng), `MenusPage.tsx`, `MenuBuilderPage.tsx` và `CheckoutPage.tsx` đọc động `minLeadTimeHours` và `maxAdvanceBookingDays` từ `PublicBookingSettingsDto` (tuyệt đối không hiển thị `maxOrdersPerDay`).
- **Validation & Exception:** `minLeadTimeHours` ngoài `[24..720]`, `maxAdvanceBookingDays` ngoài `[1..365]` hoặc `eventDateTime <= now` (`@Future`) trả `400 VALIDATION_ERROR`; `leadTimeEnabled = false`, `maxAdvanceBookingDays * 24 < minLeadTimeHours`, `eventDateTime < now + minLeadTimeHours` hoặc vượt `today + maxAdvanceBookingDays` trả `400 BUSINESS_RULE_VIOLATION` với `3` thông báo tách biệt; non-Admin gọi cấu hình trả `403 FORBIDDEN`.
- **Tác động bài toán cũ:** Cập nhật `@AfterEach` ở `Phase8ExtensionIntegrationTest` reset thêm `max_advance_booking_days = NULL`; giữ fallback `24h` ở `OrderService` cho `BugFixesUnitTest`.
- **Bài test (`TC-STD-04` viết lại, `TC-STD-05`, `TC-STD-33`..`35`, `TC-STD-41` chuyển mục đích):** Từ chối `minLeadTimeHours = 23` (`400 VALIDATION_ERROR`), từ chối `leadTimeEnabled = false`, kiểm tra `48h` & `maxAdvanceBookingDays = 60`, kiểm tra `maxAdvanceBookingDays * 24 < minLeadTimeHours` (`400`), phân biệt `VALIDATION_ERROR` (`@Future`) vs `BUSINESS_RULE_VIOLATION` (`< 24h`, `< X giờ`, `> N ngày`), và `TC-STD-41` xác nhận đơn `< 24h` bị chặn trước khi tạo hạn thanh toán `15` phút.

#### `ISS-28` (Phần 1): Kiểm soát giá món và Đảo ngược `avg_unit_cost` trên `StockReceiptService` (1 lượt thống nhất)
- **Thay đổi Backend & Frontend:**
  - [CatalogService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/catalog/service/CatalogService.java#L269-L304) ghi `dish_price_histories` khi giá món thay đổi và mở API lịch sử giá cho `ROLE_ADMIN`. [DishFormModal.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/features/admin/DishFormModal.tsx#L244-L257) tính giá vốn công thức, lãi gộp, `%` biên lãi, cảnh báo đỏ khi bán dưới giá vốn, và ô lý do sửa giá (bắt buộc nhập lý do khi `newPrice < estimatedCost` theo `G-09`, tùy chọn khi sửa giá thường).
  - [StockReceiptService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/inventory/service/StockReceiptService.java#L218-L421) tích hợp một lượt với `V27` và `V28`: bổ sung `findByIdForUpdate` trên `stock_receipts` ở cả `confirmReceipt` và `cancelConfirmedReceipt` (`LK-05`), bổ sung `findAllByIdInForUpdate(sortedIds)` trên `ingredients` ở cả `confirmReceiptInternal` và `cancelConfirmedReceipt`; áp dụng **Phương án A (`Q4/6`)**: kiểm tra `remainingStock >= currentWeekReserved` (theo công thức `GREATEST(0, reserved - oic)`), chặn cứng hủy phiếu nếu đã phát sinh biến động `stock_movements` giảm (`quantity_change < 0` sau `confirmedAt`), chặn nếu `remainingValue < 0`; đảo ngược `avg_unit_cost` (về `0` nếu `remainingStock == 0`); với phiếu `PAID` hủy do `DAMAGED`/`DEFECTIVE`, gán `adjustment_category = 'RECEIPT_CANCEL_LOSS'`, `approval_status = 'APPROVED'` và `unit_cost_snapshot = item.getUnitPrice()` cho dòng `ADJ-HPN-...`. Trên `AdminStockReceiptDetailPage`, bổ sung nút **"Nhân bản sang phiếu nháp mới"** cho phiếu đã `CANCELLED` để Admin sửa nhanh đơn giá mà không phải nhập lại từng mặt hàng.
- **Validation & Exception:** Giá món `< 1.000` hoặc thiếu trường hủy phiếu trả `400 VALIDATION_ERROR`; công thức món rỗng, bán dưới giá vốn thiếu `priceChangeReason`, hủy phiếu `DRAFT`/`CANCELLED`, chạm `currentWeekReserved`, đã có xuất/giảm sau `confirmedAt` hoặc `remainingValue < 0` trả `400 BUSINESS_RULE_VIOLATION`; trùng mã món trả `409 CONFLICT`; tranh chấp khóa bi quan trả `409 CONCURRENT_MODIFICATION`; tệp ảnh `> 5MB` trả `413 FILE_TOO_LARGE`; không tìm thấy `dishId`/`receiptId` trả `404 NOT_FOUND`; non-Admin trả `403 FORBIDDEN`.
- **Tác động bài toán cũ:** Giữ bất biến `unit_price_snapshot` cho đơn cũ (`Phase3IntegrationTest.tc18`), kích hoạt tự làm mới báo giá ở `CheckoutPage` khi lệch `expectedTotalAmount`, cập nhật giá trực tiếp cho `Menus` và `AiRecommendationService`, và đồng bộ ca hủy phiếu nhập của `Phase9AuditFixesIntegrationTest`.
- **Bài test (`TC-STD-09`..`14`, `TC-STD-36`, `TC-STD-44`, `TC-STD-50`):** Cảnh báo lỗ và bắt buộc lý do khi `price < estimatedCost`, ghi `dish_price_histories`, bất biến đơn cũ (`TC-18`) và tự làm mới giá ở `CheckoutPage`, đảo ngược `avg_unit_cost` (`300.000 -> 100.000` và về `0`), chặn tử số âm & xuất xen giữa, tranh chấp đồng thời `confirmReceipt` vs `cancelConfirmedReceipt` / `OrderCreate`, và `ADJ-HPN` chụp `unit_cost_snapshot`.

#### `ISS-08`: Hợp nhất `ChatbotService` (1 lượt cho `ISS-08` + `ISS-27` + `ISS-18` + `ISS-22`)
  - **Thay đổi Backend & Frontend:** [MenuCandidateService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/MenuCandidateService.java#L99-L113) (hoặc nhánh gọi riêng cho chatbot, giữ nguyên hợp đồng `AiRecommendationService` cho `Phase5AiRecommendationTest`) không chắp thêm `otherCandidates` thiếu nguyên liệu vào tập ứng viên chatbot. Trong `ChatbotService`: (1) loại `dishId` trùng, món không `ACTIVE`/không có công thức, và kiểm tra **tổng nhu cầu nguyên liệu cộng dồn** toàn set `[MENU_ACTION]` cho `requestedTables` qua `StockReservationService.getAvailableStocks` (hỗ trợ `eventDateTime` theo tuần nếu khách nêu ngày, loại trừ `IN_PROGRESS` đã xuất); (2) inject `BookingSettingsService` lấy `minLeadTimeHours >= 24`, `maxAdvanceBookingDays`, khung giờ mở cửa (`serviceStartTime - serviceEndTime`), **không nhắc tên ca `Morning/Afternoon/Dinner`** và tuyệt đối không đưa `maxOrdersPerDay`/`maxOrdersPerSlot` vào prompt; (3) cập nhật văn bản chính sách hủy/hoàn tiền trực tuyến khớp `ISS-18` trong `systemPrompt`, `fallbackChat` và chip ở [ChatbotWidget.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/components/chatbot/ChatbotWidget.tsx#L42,L135-L149); (4) externalize hotline/email CSKH sang cấu hình `app.support.*`; (5) `ChatbotWidget` dùng `extractErrorMessage` cho lỗi `400 VALIDATION_ERROR`.
- **Validation & Exception:** `message` rỗng hoặc `> 1000` ký tự trả `400 VALIDATION_ERROR` (hiển thị trên `ChatbotWidget` qua `extractErrorMessage`); JSON lỗi trả `400 INVALID_JSON`; `requestedTables` tự kẹp trong `[1..500]`; khi Gemini API lỗi mạng hoặc timeout (`10s`), `ChatbotService` tự chuyển về `fallbackChat` trả `200 OK` (trả `suggestedMenu = null` nếu không đủ nguyên liệu, không trả `500`).
- **Tác động bài toán cũ:** Giữ nguyên cấu trúc phản hồi `/api/v1/ai/menu/recommendations` của `AiRecommendationService` (`Phase5AiRecommendationTest` `TC-01`..`TC-19`) và giữ nguyên định dạng nạp `banquethub_builder_draft` từ `ChatbotWidget` sang `MenuBuilderPage`.
- **Bài test (`TC-STD-05`, `TC-STD-30`, `TC-STD-52`):** Kiểm tồn cộng dồn (`A 2kg + B 2kg > 3kg` không ghép chung set), từ chối tiết lộ hạn mức đơn/ngày theo `R2`, trả lời đúng `X >= 24h` và chính sách gửi yêu cầu hủy web, `fallbackChat` khi tắt Gemini, và giao diện `375 px` hiện lỗi khi nhập `> 1000` ký tự.

#### `ISS-28` (Phần 2) & Đồng bộ `ISS-05`: Báo cáo Lợi nhuận, Dashboard, Báo cáo Kho và Doanh thu (1 lượt thống nhất)
- **Hiện trạng (`AS-IS`) và Thay đổi (`TO-BE`):** Kiểm chứng `ISS-05` xác nhận `ProfitReportService.java:54-64, 103` đã cộng `spoilageCost` vào `totalMaterialCost` và `totalExpenses`, nhưng vẫn dùng `i.avg_unit_cost` và chưa lọc `approval_status = 'APPROVED'`. Khi nâng cấp trong Pha 5, đồng bộ đồng loạt `4` dịch vụ báo cáo để loại bỏ hoàn toàn lỗi cộng khống `100%` doanh thu trong trạng thái `APPROVED_REFUND_PENDING` (`refundNow = false`) và lệch kỳ giữa `paid_at` với `event_date_time`:
  1. [ProfitReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ProfitReportService.java): Doanh thu đơn hoạt động `A1`, thẻ *"Doanh thu nhận trước chờ tổ chức"* và *"Cảnh báo đơn đến ngày tiệc chưa xuất kho"* bắt buộc lọc `o.payment_status = 'PAID' AND o.order_status IN ('PAID', 'PREPARING', 'COMPLETED')` (loại `CANCELLED`). Phí phạt giữ lại `(o.total_amount - ocr.refund_amount)` và giá vốn không thu hồi `ABSORB_COST` lọc `ocr.status IN ('APPROVED_REFUND_PENDING', 'REFUNDED')` theo cùng mốc `o.event_date_time`. Mọi truy vấn `order_ingredient_consumptions` (`oic`) lọc `oic.restocked = FALSE`. Mục hao hụt `B2` tính `SUM(ABS(sa.quantity_change) * COALESCE(sa.unit_cost_snapshot, i.avg_unit_cost))` với `sa.quantity_change < 0 AND sa.approval_status = 'APPROVED'`. Bổ sung bảng biên lợi nhuận theo món và theo đơn.
  2. [DashboardService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/DashboardService.java#L38-L64,L155-L219) & [AdminDashboardController.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/controller/AdminDashboardController.java#L63-L72): Sửa chuỗi trạng thái cũ `'CONFIRMED'`, `'PROCESSING'` sang `'PREPARING'`; bổ sung `validateDateRange(startDate, endDate)` trên controller (`G-10`); đồng bộ `getOverview` theo **Q6/6**: giữ `paidRevenue` theo `paid_at` (dòng tiền thực thu), bổ sung `eventRevenue` và `grossProfit` theo `event_date_time` (dồn tích theo ngày tiệc) từ `ProfitReportService`, và tách riêng chỉ số `netRefundedAmount`.
  3. [InventoryReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/InventoryReportService.java#L53-L60) & [RevenueReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/RevenueReportService.java#L38-L42,L209-L227): Chuyển `totalConsumedCost` ở `InventoryReportService` sang lọc theo `oic.recorded_at` và `oic.restocked = FALSE` (khớp cả `WEEKLY_COMMITTED` xuất muộn và `ABSORB_COST`); cập nhật `RevenueReportService` loại trừ `order_status = 'CANCELLED'` và lọc `oic.restocked = FALSE`.
  4. `ReportExportService.java` & [AdminProfitReportPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminProfitReportPage.tsx#L120-L308): Cập nhật giao diện P&L (thẻ doanh thu chờ tổ chức, cảnh báo chưa xuất kho, bảng biên lãi món/đơn) và xuất CSV UTF-8 BOM khớp số liệu UI.
- **Validation & Exception:** `startDate > endDate` (`400 BUSINESS_RULE_VIOLATION`), sai định dạng ngày (`400 INVALID_PARAMETER_FORMAT`), thiếu param (`400 MISSING_PARAMETER`), kỳ `A = 0` trả biên `0%` (`200 OK`), không JWT (`401`), non-Admin (`403`).
- **Tác động bài toán cũ:** Cập nhật dữ liệu mẫu trong `Phase7BusinessReportingIntegrationTest` và `Phase9AuditFixesIntegrationTest` nếu `event_date_time` khác tháng với `paid_at`, đồng thời giữ tương thích cấu trúc trả về của `DashboardService` và `PayrollPeriod`.
- **Bài test (`TC-STD-25`..`29`, `39`, `47`, `50`):** Đối chiếu giao tháng `28/03 -> 05/04`, cô lập `APPROVED_REFUND_PENDING` (`refundNow = false`) không cộng `100%` doanh thu, chỉ tính báo hỏng `APPROVED` theo `unit_cost_snapshot`, bảng biên lãi món/đơn, `DashboardService` đếm đúng `PREPARING` và không lệch cơ sở KPI, `InventoryReportService` theo `oic.recorded_at`, `3` tệp CSV UTF-8 BOM khớp UI, và `AdminProfitReportPage` trên `375/768/1440 px`.

---

### 2.7. Pha 6 (`V30`): Khóa tài khoản theo lịch, Kiểm thử E2E/Tải và Cấu hình Deploy (`ISS-12`, `ISS-06`, `ISS-07`)

#### `ISS-12`: Khóa và mở khóa tài khoản người dùng theo lịch (`V30__user_lock_schedules.sql`)
- **Thay đổi DB, Backend & Frontend:**
  - *DB:* Bổ sung `lock_reason`, `locked_at`, `locked_by` lên `users`. Tạo bảng `user_lock_schedules` với `action_type IN ('LOCK_AND_OPTIONAL_UNLOCK', 'UNLOCK_ONLY')`, `scheduled_lock_at TIMESTAMPTZ NULL`, `scheduled_unlock_at TIMESTAMPTZ NULL` (ràng buộc `action_type = 'UNLOCK_ONLY'` cho phép `scheduled_lock_at IS NULL` và bắt buộc `scheduled_unlock_at IS NOT NULL`, `G-03`), `status IN ('PENDING', 'LOCKED_WAITING_UNLOCK', 'EXECUTED', 'CANCELLED')`, `reason`, cột hủy lịch và `partial unique index` `uq_user_lock_schedule_open` chỉ cho tối đa `1` lịch đang hiệu lực trên `1` tài khoản.
  - *Backend:* Cập nhật [UserService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/service/UserService.java#L267-L286) và [AdminUserController.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/controller/AdminUserController.java#L89-L101) (giữ tương thích `UpdateUserStatusRequest` với `scheduledUnlockAt` tùy chọn; thêm API tạo lịch và hủy lịch). Tạo `UserLockScheduleScheduler` chạy theo chu kỳ với transaction độc lập từng bản ghi (`FOR UPDATE SKIP LOCKED`), khóa hàng `User` và **kiểm tra lại** điều kiện không khóa `ROLE_ADMIN` hoạt động cuối cùng ngay tại thời điểm thực thi (nếu chỉ còn 1 Admin thì tự hủy lịch an toàn). Bổ sung kiểm tra `if (!user.isActive())` trong `AuthService.verifyEmail` và `resendVerification`.
  - *Frontend:* Mở rộng [AdminUsersPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminUsersPage.tsx#L1135-L1191) với chế độ khóa ngay / đặt lịch khóa / hẹn giờ mở lại, badge lịch chờ và nút hủy lịch.
- **Validation & Exception:** Không tự khóa chính mình (`400`), không khóa Admin cuối (`400`), `scheduledLockAt > now`, `scheduledUnlockAt > scheduledLockAt`, trùng lịch đang mở (`409 CONFLICT`), non-Admin (`403 FORBIDDEN`), JWT của tài khoản bị khóa trả `401`.
- **Tác động bài toán cũ:** Giữ nguyên `12/12` ca [UserManagementIntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/UserManagementIntegrationTest.java).
- **Bài test (`TC-STD-31`, `TC-STD-52`):** Lịch khóa `T+1m` và mở lại `T+2m` (JWT cũ `401` khi bị khóa), `UNLOCK_ONLY` với `scheduledLockAt = null`, kiểm tra lại Admin cuối lúc chạy worker, hủy lịch và mở khóa thủ công sớm, tranh chấp `UserLockScheduleScheduler`, `!user.isActive()` ở `verifyEmail`, và UI `AdminUsersPage` ở `375/768/1440 px`.

#### `ISS-06`: Tự động hóa kiểm thử Frontend, E2E, Kiểm thử tải và Đồng bộ số liệu
- **Thay đổi:** Bổ sung `vitest` + `@testing-library/react` kiểm tra đơn vị cho `extractErrorMessage` (gồm nhánh `Blob`), `MenuBuilderPage`, `DishFormModal`, `AdminDashboardPage`. Cài `@playwright/test` chạy `4` luồng E2E thật qua `375 px`, `768 px`, `1440 px` (kèm giả lập lỗi API `400`/`409`/`413`/`500` và kiểm không tràn ngang `scrollWidth <= innerWidth`). Chạy kiểm thử tải đồng thời (`20` luồng tranh suất ngày/tồn kho và `> 10` luồng bão hòa `Semaphore(10)` của [AiRecommendationService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/AiRecommendationService.java#L31,L112) cùng `AiRateLimiterService` `pg_advisory_xact_lock`) để ghi số liệu thực đo. Đồng bộ con số `12` tệp / `182` `@Test` (cộng các lớp mới) vào `ISSUES.md`, `README.md` và `ROADMAP.md` (`G-14`).
- **Validation & Exception:** `AiRateLimiterService` vượt hạn mức giờ trả `429 TOO_MANY_REQUESTS`; vượt `Semaphore(10)` quá `2` giây rơi về `RULE_BASED` (`200 OK`, không `500`); luồng thua tranh chấp đặt tiệc trả `400 BUSINESS_RULE_VIOLATION` hoặc `409 CONCURRENT_MODIFICATION`, không phát sinh deadlock (`500`).
- **Tác động bài toán cũ:** Khóa mốc hồi quy `182/182` JUnit 5 trên PostgreSQL, tách biệt dữ liệu E2E (`E2E-...`) và dọn sạch sau khi chạy để không làm đầy `maxOrdersPerDay` hoặc bẩn `catering_booking_settings`.
- **Bài test (`TC-STD-00`, `TC-STD-32`, `TC-STD-40`, `TC-STD-51`):** Đủ bộ Surefire XML mới, Vitest pass `100%`, Playwright E2E `375/768/1440 px` pass `100%`, `20` luồng đặt tiệc `0` deadlock & `current_stock >= 0`, `15` luồng AI vượt `Semaphore(10)` trả `200 RULE_BASED` và vượt hạn mức giờ trả `429`.

#### `ISS-07`: Chuẩn hóa cấu hình triển khai `Vercel` / `Render` và Dịch vụ ngoài
- **Thay đổi:** Tạo `frontend/vercel.json` (rewrite SPA fallback về `/index.html` và rewrite `/uploads/:path*` sang host Backend trên Render để ảnh minh chứng `ISS-21`/`ISS-28` hiển thị đúng). Tạo `render.yaml` (`healthCheckPath: /api/v1/health`, `TZ=Asia/Ho_Chi_Minh`, Render Persistent Disk mount `/app/uploads`, khai báo các biến môi trường `sync: false` cho secret và `APP_SEED_ENABLED=false`). Cập nhật [SePayConfig.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payments/config/SePayConfig.java#L10-L18) cho phép đọc `SEPAY_CHECKOUT_URL` và `SEPAY_API_URL` từ biến môi trường (giữ tương thích ngược cho caller hiện có qua `@PostConstruct` hoặc getter, mặc định vẫn là URL Sandbox cho local/test `G-12`). Đồng bộ `GEMINI_TIMEOUT_SECONDS` và `GEMINI_MAX_REQUESTS_PER_HOUR` giữa `application.yml` và `.env.example`.
- **Validation & Exception:** Thiếu `SEPAY_MERCHANT_ID`/`SECRET_KEY`/`IPN_SECRET` trả `400 BUSINESS_RULE_VIOLATION`; webhook IPN sai `X-Secret-Key` trả `401`; sai `APP_CORS_ALLOWED_ORIGINS` kích hoạt lỗi CORS (`ERR_NETWORK` trên `extractErrorMessage`); thiếu `vercel.json` khiến `SEPAY_RETURN_URL` gặp `404` trên Vercel CDN.
- **Tác động bài toán cũ:** Giữ nguyên cấu hình Docker local (`Dockerfile`, `nginx.conf`, `infra/docker-compose*.yml`) và giá trị mặc định Sandbox khi không truyền biến môi trường production; đặt `APP_SEED_ENABLED=false` cho production tránh lộ tài khoản mẫu.
- **Bài test (`TC-STD-46`):** Kiểm tra cú pháp `vercel.json` & `render.yaml` (không lộ secret), kiểm SPA fallback (`F5` route con trả `200`), preflight `OPTIONS` CORS với `APP_CORS_ALLOWED_ORIGINS`, khởi động với `APP_SEED_ENABLED=false` không tạo tài khoản mẫu, và `SePayConfig` nhận URL cấu hình ngoài.

---

### 2.8. Pha 7 (`V31` - Tích hợp sau cùng): Chọn loại bàn `6` người / `10` người, co giãn định lượng theo `%` và Admin điều chỉnh giá hai loại bàn (`ISS-29`)

#### Mục đích và lý do xếp Pha 7 sau cùng
Tính năng chọn loại bàn tiệc thay đổi quy ước đơn vị gốc từ bàn `10` khách sang mốc chuẩn **bàn `6` khách (`100%`)**, chạm vào bảng `dishes`, `recipe_items`, `catering_booking_settings`, `orders`, công thức tính giá vốn trong `DishFormModal` (vừa nâng cấp ở Pha 5), và kiểm tra tồn kho tuần trong `StockReservationService` / `MenuCandidateService` (vừa nâng cấp ở Pha 4 và Pha 5). Xếp `ISS-29` vào Pha 7 sau cùng giúp hoàn thiện kho tuần (`V28`) và kiểm soát giá vốn/lịch sử giá món (`V29`) trên cùng một nền ổn định trước khi chuyển đổi đơn vị bàn `6` / `10` và dữ liệu mẫu.

#### Thay đổi CSDL (`V31__table_size_scaling_and_pricing.sql`)
- Cập nhật `catering_booking_settings`: thêm `table10_portion_increase_percent NUMERIC(5,2) NOT NULL DEFAULT 60.00 CHECK (table10_portion_increase_percent BETWEEN 0 AND 200)` và `table10_price_increase_percent NUMERIC(5,2) NOT NULL DEFAULT 60.00 CHECK (table10_price_increase_percent BETWEEN 0 AND 200)`.
- Cập nhật `dishes`: quy ước `dishes.price` là đơn giá bán cho 01 phần **bàn `6` khách (`100%`)** và thêm cột `price_table_10 NUMERIC(15,2) NULL CHECK (price_table_10 IS NULL OR price_table_10 >= 1000)` để Admin nhập giá riêng cho bàn `10` khách khi cần ghi đè tỷ lệ `%` mặc định. Mở rộng `dish_price_histories` (nếu cần lưu vết biến động cho cả hai mức giá) với `price_table_10_old` và `price_table_10_new`.
- Cập nhật `orders`: thêm `guests_per_table INT NOT NULL DEFAULT 6 CHECK (guests_per_table IN (6, 10))`, `portion_scale_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00`, `price_scale_percent NUMERIC(5,2) NOT NULL DEFAULT 0.00`. Backfill toàn bộ đơn hàng lịch sử trước thời điểm chạy `V31` với `guests_per_table = 10`, `portion_scale_percent = 0.00`, `price_scale_percent = 0.00` để bảo toàn bất biến báo cáo và hoàn tiền cũ.
- Cập nhật `customer_saved_menus`: thêm `default_guests_per_table INT NOT NULL DEFAULT 6 CHECK (default_guests_per_table IN (6, 10))`.
- Chuẩn hóa dữ liệu mẫu (`dishes` và `recipe_items`): quy đổi dữ liệu mẫu gốc từ chuẩn `10` khách sang mốc chuẩn `6` khách (`× 0.60`, làm tròn giá về bội số `1.000 VNĐ` và định lượng về `3` chữ số thập phân) hoặc gán giá bàn `10` cũ vào `price_table_10` để cả hai quy mô bàn có số liệu hợp lý.

#### Thay đổi Backend (`ISS-29`)
- **DTO & BookingSettings:** Mở rộng [BookingSettingsDto.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/BookingSettingsDto.java), [PublicBookingSettingsDto.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/PublicBookingSettingsDto.java) và [UpdateBookingSettingsRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/UpdateBookingSettingsRequest.java) với `table10PortionIncreasePercent` và `table10PriceIncreasePercent` (`0..200`, `400 VALIDATION_ERROR` nếu ngoài biên).
- **Quản trị giá món hai loại bàn (`DishFormModal` / `CatalogService`):** [DishUpsertRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/catalog/dto/DishUpsertRequest.java) nhận `price` (giá bàn `6` bắt buộc `>= 1.000`) và `priceTable10` (giá bàn `10` tùy chọn; nếu khác `null` phải `>= 1.000`). Trong `DishSummaryResponse`, `DishDetailResponse` và `MenuResponse`, tính thêm đơn giá hiển thị bàn `10` theo công thức: nếu `priceTable10 != null` thì dùng `priceTable10`, ngược lại tính `ROUND(price × (1 + table10PriceIncreasePercent / 100) / 1000) × 1000`.
- **Hàm dùng chung quy đổi bàn trên `OrderPreviewService` & `OrderService`:** Bổ sung `guestsPerTable` (mặc định `6`, chỉ nhận `6` hoặc `10`) vào [OrderPreviewRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/OrderPreviewRequest.java), [CreateOrderRequest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/CreateOrderRequest.java) và [OrderResponse.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/dto/OrderResponse.java). Khi tính đơn:
  - Bàn `6`: giữ `portionMultiplier = 1.0000`, `unitPrice = dish.price`, biên `guestCount` trong `[4 × tableCount, 7 × tableCount]`.
  - Bàn `10`: tính `portionMultiplier = 1 + table10PortionIncreasePercent / 100`, nhân mọi `recipeItem.quantity × totalQuantity × portionMultiplier` (`setScale(3, HALF_UP)`), dùng `effectivePriceTable10`, biên `guestCount` trong `[8 × tableCount, 12 × tableCount]`.
  - Lưu `unitPriceSnapshot` theo đúng giá của loại bàn đã chọn, ghi cứng `portion_scale_percent` và `price_scale_percent` trên `orders`, và giữ nguyên cơ chế đối soát `expectedTotalAmount`. Nhờ dữ liệu giữ chỗ `stock_reservation_items` đã nhân `portionMultiplier`, toàn bộ luồng thanh toán, xuất kho theo đợt (`V28`), hoàn tồn (`V26`) và COGS trên [ProfitReportService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/reports/service/ProfitReportService.java) tự động khớp theo đơn đã chốt.
- **AI & Chatbot:** Cập nhật [MenuCandidateService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/MenuCandidateService.java) nhân thêm `portionMultiplier(guestsPerTable)` khi lọc tồn kho ứng viên, và cập nhật [GeminiClientService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/GeminiClientService.java) cùng [ChatbotService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/ChatbotService.java) nhận loại bàn `6` hoặc `10` người thay vì câu cứng `10` khách.

#### Thay đổi Frontend (`ISS-29`)
- **Admin Cấu hình & Quản lý món:**
  - [AdminBookingSettingsPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminBookingSettingsPage.tsx): thêm phần cấu hình `%` tăng định lượng và `%` tăng giá mặc định cho bàn `10` người kèm bảng xem trước quy đổi ví dụ từ bàn `6` sang bàn `10`.
  - [DishFormModal.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/features/admin/DishFormModal.tsx): tách rõ 2 ô nhập **Đơn giá bàn 6 khách (Mốc 100%)** và **Đơn giá bàn 10 khách (để trống để tự tính +X% hoặc nhập giá riêng)**; bảng định lượng nguyên liệu hiện đồng thời cột định lượng bàn `6` và định lượng quy đổi bàn `10`, kèm ước tính giá vốn và cảnh báo bán lỗ cho cả hai loại bàn.
  - [AdminMenusPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminMenusPage.tsx): hiển thị cả đơn giá bàn `6` và bàn `10` tính từ các món trong thực đơn mẫu.
- **Giao diện Khách hàng & Vận hành:**
  - [CatalogPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CatalogPage.tsx), [DishDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/DishDetailPage.tsx), [MenusPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenusPage.tsx), [MenuDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuDetailPage.tsx): gắn nhãn quy chuẩn bàn `6` khách cho giá/định lượng gốc và thêm nút chuyển xem thử giữa **Bàn 6 người** và **Bàn 10 người (+X% định lượng)**.
  - [MenuBuilderPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MenuBuilderPage.tsx), [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx), [AiMenuPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/AiMenuPage.tsx), [MySavedMenusPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MySavedMenusPage.tsx): thêm 2 thẻ chọn **Bàn 6 người/bàn** và **Bàn 10 người/bàn**, tự đồng bộ `guestCount` mặc định (`6 × tableCount` hoặc `10 × tableCount`), lưu `guestsPerTable` vào bản nháp `banquethub_builder_draft` và truyền sang `orders/preview`.
  - [OrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/OrderDetailPage.tsx), [AdminOrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/admin/AdminOrderDetailPage.tsx), [EmployeeOrderDetailPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/employee/EmployeeOrderDetailPage.tsx): hiển thị nhãn loại bàn đã đặt (`Bàn 6 khách` / `Bàn 10 khách (+X% định lượng)`) và khôi phục đúng `guestsPerTable` khi tái tạo đơn.

#### Validation, Exception & Tác động bài toán cũ
- `guestsPerTable` ngoài `{6, 10}`, `price < 1000`, `priceTable10 != null && priceTable10 < 1000`, hoặc `%` co giãn ngoài `[0..200]` trả `400 VALIDATION_ERROR`. `guestCount` nằm ngoài `[4..7]` (bàn `6`) hoặc `[8..12]` (bàn `10`) trả `400 BUSINESS_RULE_VIOLATION`.
- Lệch `expectedTotalAmount` khi Admin vừa sửa `priceTable10` hoặc `%` tăng giá trả `400 BUSINESS_RULE_VIOLATION` yêu cầu `CheckoutPage` làm mới báo giá.
- **Tác động bài toán cũ:** Cập nhật dữ liệu kỳ vọng của `Phase3IntegrationTest`, `Phase4IntegrationTest`, `Phase5AiRecommendationTest`, `Phase7BusinessReportingIntegrationTest`, `Phase8ExtensionIntegrationTest` và `Phase9AuditFixesIntegrationTest` nếu giá món/định lượng mẫu trong `V2` được quy đổi sang mốc `6` người hoặc bổ sung biến `guestsPerTable` mặc định.
- **Bài test (`TC-STD-53`..`56`):** Chuyển đổi bàn `6` vs bàn `10` (tự tính `%` và ghi đè `priceTable10`), chặn biên `guestsPerTable = 8` và `guestCount` vượt ngưỡng bàn `6`, đồng bộ Admin `BookingSettings` + `DishFormModal` (cảnh báo lỗ cả 2 bàn, giữ bất biến đơn cũ khi đổi `%`), kiểm tồn kho tuần và AI theo hệ số co giãn, kiểm UI `375/768/1440 px`.

---

## 3. Giải thích lại các Luồng nghiệp vụ Mới sau khi tích hợp (`R2` & `V26`..`V30`)

Mục đích của phần này là mô tả mạch kết nối xuyên suốt giữa các phân hệ sau khi toàn bộ `20` Issue đã tích hợp, bảo đảm không có bước nào vi phạm `4` nguyên tắc `R2` hoặc rơi vào lỗ hổng chuyển trạng thái.

1. **Luồng đặt tiệc `>= 24h`, ẩn công suất ngày và giữ kho theo tuần tiệc (`ISS-01`, `ISS-02`, `ISS-27`, `V28`):**
   - Trên `HomePage`, `MenusPage` và `MenuBuilderPage`, khách hàng thấy thời gian đặt trước tối thiểu `X` giờ (`>= 24` giờ), trần ngày đặt trước (nếu Admin cấu hình) và khung giờ phục vụ từ `/orders/booking-settings`. Toàn bộ các trang công khai và `ChatbotService` không hiển thị số đơn tối đa theo ngày hoặc số suất còn lại. Nếu bản nháp có món `HIDDEN`, `MenuBuilderPage` lọc bỏ và hiển thị banner nêu rõ món ngừng phục vụ.
   - **Trên `CheckoutPage`, khách chọn ngày và mốc giờ bước `30` phút (không còn 3 thẻ ca `Morning/Afternoon/Dinner`):** Trang giữ dữ liệu nền từ `PublicBookingSettingsDto` độc lập với `/orders/booking-availability`. Giao diện chỉ cảnh báo phi số khi `dateFull === true` hoặc các khung giờ đã kín/tạm ngưng (tự động ẩn các mốc giờ không khả dụng hoặc `< now + minLeadTimeHours`). Khi tạo đơn, `OrderService` khóa `catering_booking_settings` (`id = 1`) kiểm tra công suất ngày/khung giờ trên Backend và kiểm tra `3` tầng thời gian (quá khứ -> `< X` giờ với `X >= 24` -> vượt `maxAdvanceBookingDays`).
   - Sau đó `StockReservationService` khóa `ingredients` tăng dần theo ID: đơn tuần hiện tại đối chiếu `current_stock` trừ đi giữ chỗ tuần hiện tại (tính phần chưa xuất của `WEEKLY_COMMITTED` bằng `GREATEST(0, reserved - oic)`), còn đơn tuần tương lai đối chiếu `weekly_supply_capacity` (nếu `NULL` thì ưu tiên nhận đơn khách và cảnh báo thiếu hụt cho Admin lập lịch nhập kho `DRAFT` hàng tuần trên `AdminReservationsPage`) mà không trừ `current_stock` hôm nay. Khách thanh toán `100%` một lần trong `15` phút qua SePay (`PAID`): đơn trong tuần trừ `current_stock` (`CONSUMED`); đơn đặt cho tuần tương lai (bao gồm trường hợp tạo lúc Chủ nhật `23:55` và IPN về lúc Thứ Hai `00:05`) chuyển sang `WEEKLY_COMMITTED`. Khi sang tuần tổ chức tiệc, Nhân viên lập `StockExportRequest`, Admin xuất theo đợt trừ `current_stock` thật và chốt `FULFILLED`. `OrderFulfillmentService` chỉ cho phép chuyển `PREPARING`/`COMPLETED` khi giữ chỗ đã `CONSUMED`/`FULFILLED` và không còn phiếu xuất `PENDING`/`IN_PROGRESS`.

2. **Luồng điều chỉnh giá món và Hủy phiếu nhập sai giá (`ISS-28` Phần 1):**
   - Quản trị viên mở `DishFormModal` sửa giá món thấy ngay giá vốn công thức ước tính, lãi gộp, `%` biên lãi và cảnh báo đỏ nếu bán dưới giá vốn (kèm yêu cầu nhập lý do khi bán lỗ). Khi lưu, `CatalogService` ghi lịch sử vào `dish_price_histories`. Đơn hàng cũ giữ nguyên `unit_price_snapshot`; `CheckoutPage` tự làm mới báo giá nếu lệch `expectedTotalAmount`; thực đơn mẫu và AI đọc ngay đơn giá mới.
   - Khi hủy phiếu nhập đã xác nhận kèm ảnh minh chứng (`Phương án A`), `StockReceiptService` khóa `stock_receipts` và `ingredients` tăng dần theo ID (tương tự khóa trên `confirmReceipt`), kiểm tra không có biến động `stock_movements` giảm sau `confirmedAt`, không tụt dưới giữ chỗ tuần hiện tại, và tử số giá trị tồn không âm, rồi trừ `current_stock` và đảo ngược `avg_unit_cost`. Nếu hủy do `DAMAGED`/`DEFECTIVE` trên phiếu đã `PAID`, dòng `ADJ-HPN-...` mang sẵn `adjustment_category = 'RECEIPT_CANCEL_LOSS'`, `approval_status = 'APPROVED'` và `unit_cost_snapshot = item.unitPrice`; nếu hủy do `WRONG_ITEM`/`OTHER`, không tạo `ADJ-HPN-...`, và Admin có nút **"Nhân bản sang phiếu nháp mới"** để sửa nhanh đơn giá.

3. **Luồng hủy đơn trước thanh toán và Yêu cầu hủy / Hoàn tiền đơn đã trả tiền `100%` (`V26`):**
   - Đơn `PENDING_PAYMENT` còn phiên QR SePay: khi khách hoặc Admin bấm hủy, hệ thống đọc tham chiếu rồi hỏi `SePayQueryService.probeOrderStatus` ngoài khóa DB. Nếu SePay xác nhận chưa thu, hệ thống khóa `orders` -> `payment_transactions` -> đóng phiên QR thành `CANCELLED`, trả giữ chỗ, hoàn lượt voucher, mở lại suất ngày, lưu vết hủy lên `orders` và gửi email `ORDER_CANCELLED`. Nếu SePay báo đã thu, hệ thống quyết toán đơn sang `PAID` và từ chối hủy. Nếu SePay lỗi mạng/`401`/`429`/`5xx`, hệ thống giữ nguyên `PENDING_PAYMENT` để tránh hủy nhầm.
   - Đơn `PAID` hoặc `PREPARING`: khách gửi yêu cầu hủy có lý do (`5..500` ký tự) tạo bản ghi `PENDING_REVIEW` và khóa nút chuyển `PREPARING`/`COMPLETED` của `ROLE_EMPLOYEE` trên `OrderProgress`. Admin `reject` sẽ ghi `decision_note`, gửi email `CANCELLATION_REJECTED` gắn `cancellation_request_id` (cho phép từ chối nhiều lần) và mở khóa lại cho Nhân viên. Admin `approve` (hoặc `cancel-and-refund`) khóa `orders` trước `order_cancellation_requests`, đóng phiếu xuất kho `PENDING -> REJECTED` và `IN_PROGRESS -> CANCELLED`, hoàn lượt voucher trước khi khóa `ingredients` (nếu chọn `RESTOCK_INGREDIENTS` thì chỉ cộng lại tồn kho cho lượng đã thực xuất trong `order_ingredient_consumptions` kèm đánh dấu `restocked = TRUE`, còn đơn `WEEKLY_COMMITTED` chưa xuất chỉ chuyển giữ chỗ sang `RELEASED`; nếu chọn `ABSORB_COST` thì giữ tiêu hao làm giá vốn). Nếu `refundNow = false`, yêu cầu ở `APPROVED_REFUND_PENDING` và `order.orderStatus = CANCELLED` cho tới khi bấm `mark-refunded` để chuyển `REFUNDED` và gửi `REFUND_CONFIRMED`. `PaymentService` bảo toàn trạng thái `REFUNDED` trước mọi IPN trễ hoặc `TRANSACTION_VOID`.

4. **Luồng báo hỏng nguyên liệu có ảnh minh chứng (`V27`):**
   - Nhân viên (`ROLE_EMPLOYEE`) hoặc Admin (`ROLE_ADMIN`) tải ảnh dung lượng `<= 5MB` qua `POST /api/v1/uploads/images` (đã chặn `ROLE_USER` ở `403`) và gửi phiếu `SPOILAGE` ở trạng thái `PENDING`, chưa làm thay đổi `current_stock` hay báo cáo P&L.
   - Quản trị viên xem ảnh và duyệt `APPROVED`: máy chủ khóa nguyên liệu, kiểm tra không giảm dưới `0` hoặc giữ chỗ tuần hiện tại (chỉ kiểm tra trên thay đổi âm), trừ `current_stock`, chụp cứng `unit_cost_snapshot = avgUnitCost` ngay lúc duyệt và ghi `StockMovement`.

5. **Luồng tổng hợp Báo cáo Lợi nhuận vs Dòng tiền và Đồng bộ Dashboard (`ISS-28` Phần 2 + `V26`..`V28`):**
   - Với đơn `20.000.000 VND` (vốn `12.000.000 VND`) khách trả `100%` ngày `28/03` cho tiệc tổ chức `05/04`: trên **Báo cáo Dòng tiền**, tháng `3` ghi thu `20.000.000` theo `paid_at`; nếu phát sinh hoàn tiền `7.000.000` ngày `10/04` thì tháng `4` ghi chi `refundedToCustomers = 7.000.000` theo `refunded_at`.
   - Trên **Báo cáo Lợi nhuận**, đơn đang hoạt động lọc `payment_status = 'PAID' AND order_status IN ('PAID', 'PREPARING', 'COMPLETED')` theo `event_date_time`: tháng `3` đưa `20.000.000` vào thẻ *"Doanh thu nhận trước chờ tổ chức"* (không tạo lãi ảo); sang tháng `4` ghi đủ `20.000.000 / 12.000.000 / Lãi gộp 8.000.000`. Nếu đơn bị hủy hoàn một phần (kể cả đang ở `APPROVED_REFUND_PENDING` hay đã `REFUNDED`), báo cáo loại đơn khỏi doanh thu gốc `100%`, chỉ cộng phí phạt giữ lại `(total_amount - refund_amount)` và giữ giá vốn `ABSORB_COST` (`oic.restocked = FALSE`) tại kỳ `event_date_time`. Hao hụt lấy từ phiếu điều chỉnh âm đã `APPROVED` theo `unit_cost_snapshot`; `DashboardService` sửa bộ đếm `'PREPARING'` và tách bạch chỉ số tiền mặt với doanh thu/lãi gộp theo ngày tiệc; `InventoryReportService` tổng hợp tiêu hao theo `oic.recorded_at` và `oic.restocked = FALSE`.

6. **Luồng Tư vấn Chatbot và Khóa tài khoản theo lịch (`ISS-08` + `V30`):**
   - `ChatbotService` lọc món `ACTIVE` có công thức và kiểm tra tổng tồn kho cộng dồn theo `requestedTables` (và theo tuần nếu nêu ngày tiệc), trả lời đúng hạn đặt trước `>= 24h`, giờ phục vụ và chính sách gửi yêu cầu hủy trực tuyến mà không nhắc tên ca hay làm lộ hạn mức đơn/ngày.
   - `UserLockScheduleScheduler` thực thi lịch `PENDING` / `LOCKED_WAITING_UNLOCK` theo từng bản ghi độc lập, kiểm tra lại quy tắc không khóa Admin cuối lúc chạy, khóa `active = false` khiến JWT cũ bị `401` ở `JwtAuthenticationFilter` và chặn cả `verifyEmail`/`resendVerification`, sau đó tự mở lại khi đến mốc `scheduled_unlock_at`.

### 3.1. Sơ đồ và Biểu đồ Luồng Nghiệp vụ Mới (`Mermaid`)

#### Hình 1: Lộ trình Tích hợp `8` Pha và Dãy Flyway `V26` đến `V31`

```mermaid
flowchart LR
    P0["Pha 0: Khoa nen 182 test (ISS-25, 09, 10)"] --> P1["Pha 1: Quy tac R2, Chon gio 30p, Ha tang (ISS-01..04, 11)"]
    P1 --> P2["Pha 2 / V26: Huy don, Hoan tien 100%, Khoa tien do (ISS-17..19)"]
    P2 --> P3["Pha 3 / V27: Bao hong anh minh chung & Snapshot gia von (ISS-21)"]
    P3 --> P4["Pha 4 / V28: Kho ao tuan tiec & Lap lich nhap hang tuan (ISS-22)"]
    P4 --> P5["Pha 5 / V29: Tran >=24h, Gia mon, Huy nhap kho, Bao cao, Chatbot (ISS-27, 28, 08, 05)"]
    P5 --> P6["Pha 6 / V30: Khoa tai khoan hen gio, E2E/Tai & Deploy (ISS-12, 06, 07)"]
    P6 --> P7["Pha 7 / V31 (Sau cung): Ban 6 vs 10 khach, Co gian % & Gia 2 loai ban (ISS-29)"]
```

#### Hình 2: Luồng Chọn Ngày / Giờ Đặt tiệc `R2` Bước `30` Phút (Ẩn Giờ Kín & Công suất)

```mermaid
flowchart TD
    A["Khach chon Ngay dien ra tiec"] --> B["Goi GET /orders/booking-settings & /orders/booking-availability (khong so suat)"]
    B --> C{"dateFull == true?"}
    C -- "Co" --> D["Khoa dat tiec & bao ngay: Ngay da kin lich"]
    C -- "Khong" --> E["Loc danh sach moc gio buoc 30 phut trong khung gio phuc vu"]
    E --> F["An cac moc gio: khung gio da kin, tam ngung, hoac < now + minLeadTimeHours (>=24h)"]
    F --> G["Hien dong bao truoc cac khoang gio khong kha dung trong ngay (neu co)"]
    G --> H["Khach chon moc gio hop le & bam Dat tiec"]
    H --> I{"Backend kiem tra 3 tang thoi gian & gioi han don?"}
    I -- "Khong hop le" --> J["400 BUSINESS_RULE_VIOLATION (khong lo so suat hay ten ca)"]
    I -- "Hop le" --> K["Tao don & giu cho kho (theo tuan tiec)"]
```

#### Hình 3: Luồng Hủy đơn, Hoàn tiền `100%` và Khóa tiến độ Nhân viên (`V26`)

```mermaid
flowchart TD
    S["Trang thai don hien tai"] --> C1{"Don PENDING_PAYMENT?"}
    C1 -- "Co" --> Q["Hoi SePayQueryService.probeOrderStatus (ngoai khoa DB)"]
    Q -- "Chua thu" --> X1["Huy don CANCELLED + nha kho/suat/voucher + email ORDER_CANCELLED"]
    Q -- "Da thu" --> X2["Quyet toan PAID + Tu choi huy"]
    Q -- "Loi mang / 401 / 429 / 5xx" --> X3["Fail-safe: Giu PENDING_PAYMENT, chan huy"]

    C1 -- "Khong (PAID / PREPARING)" --> R["Khach gui yeu cau huy (PENDING_REVIEW)"]
    R --> L["Khoa chuyen buoc OrderFulfillment & lap phieu xuat cua Nhan vien"]
    L --> A{"Admin quyet dinh"}
    A -- "Tu choi (REJECTED)" --> U["Gui email CANCELLATION_REJECTED + mo khoa cho Nhan vien"]
    A -- "Duyet (nhap refundAmount 0..totalAmount)" --> ST{"Chon xu ly nguyen lieu"}
    ST -- "RESTOCK_INGREDIENTS" --> RS["Hoan kho theo oic.restocked=TRUE hoac nha WEEKLY_COMMITTED"]
    ST -- "ABSORB_COST" --> AB["Giu chi phi nguyen lieu da xuat cho don huy"]
    RS --> RF{"refundNow == true?"}
    AB --> RF
    RF -- "false" --> AP["APPROVED_REFUND_PENDING (don CANCELLED, chua ghi chi dong tien)"]
    AP --> MR["Admin bam mark-refunded"] --> DONE["REFUNDED + ghi chi dong tien + email REFUND_CONFIRMED"]
    RF -- "true" --> DONE
```

#### Hình 4: Luồng Kho ảo Tuần tiệc, Xuất kho nhiều đợt và Lập lịch nhập kho (`V28`)

```mermaid
flowchart TD
    O["Tao don & Thanh toan 100% PAID"] --> W{"Tuan tiec > Tuan hien tai hoac tao tu tuan truoc?"}
    W -- "Cung tuan hien tai" --> C["Tru current_stock -> CONSUMED"]
    W -- "Tuan tuong lai" --> K{"weekly_supply_capacity co duoc dat?"}
    K -- "Co gia tri" --> CHK["Kiem tra weekly_supply_capacity - targetWeekDemand"]
    K -- "NULL (Q3/6)" --> PRIO["Uu tien nhan don khach (khong chan dat truoc)"]
    CHK --> WC["Chot WEEKLY_COMMITTED (chua tru current_stock)"]
    PRIO --> WC

    WC --> AL["AdminReservationsPage tinh thieu hut = MAX(0, Nhu cau tuan - Ton hien tai - DRAFT cho nhap)"]
    AL --> PLAN{"Thieu hut > 0?"}
    PLAN -- "Co" --> DR["Admin lap lich nhap kho tuan: tao StockReceipt DRAFT (planned_receipt_date)"]
    DR --> CF["Hang ve -> Admin xac nhan CONFIRMED (cong current_stock & avg_unit_cost)"]

    WC --> EX["Den tuan tiec: Nhan vien lap StockExportRequest"]
    EX --> B["Admin xuat nhieu dot (IN_PROGRESS): tru current_stock, ghi oic"]
    B --> REM["Phan giu con lai = GREATEST(0, reserved - oic.quantity_used)"]
    B --> FL["Chot hoan tat -> FULFILLED -> Mo khoa Nhan vien chuyen PREPARING / COMPLETED"]
```

#### Hình 5: Luồng Hủy phiếu nhập kho (`Phương án A` - `V29`) và Báo hỏng có ảnh (`V27`)

```mermaid
flowchart TD
    H["Admin bam Huy phieu nhap CONFIRMED"] --> LK["Khoa stock_receipts (7) -> Khoa ingredients tang dan (9)"]
    LK --> MV{"Co stock_movements giam (< 0) sau confirmed_at?"}
    MV -- "Co (da xuat/bao hong xen giua)" --> ERR["Chan huy 400 (khong sua gia von don da xuat; dung StockAdjustment)"]
    MV -- "Khong" --> CHK["Kiem tra remainingStock >= currentWeekReserved & remainingValue >= 0"]
    CHK -- "Khong dat" --> ERR
    CHK -- "Dat" --> REV["Tru current_stock + Hoan nguoc avg_unit_cost (ve 0 neu het ton)"]
    REV --> TYP{"Ly do huy & trang thai thanh toan?"}
    TYP -- "DAMAGED/DEFECTIVE & PAID" --> ADJ["Tao ADJ-HPN (RECEIPT_CANCEL_LOSS, APPROVED, unit_cost_snapshot)"]
    TYP -- "WRONG_ITEM / OTHER" --> NOC["Khong tao ADJ-HPN; chon Nhan ban sang phieu nhap DRAFT neu can sua gia"]
    ADJ --> END1["Phieu nhap -> CANCELLED"]
    NOC --> END1
```

#### Hình 6: Sơ đồ Tuần tự Đặt tiệc `R2` Bước `30` Phút và Phân nhánh Giữ kho theo Tuần (Pha 1, Pha 4, Pha 5)

```mermaid
sequenceDiagram
    actor KH as Khach hang
    participant UI as CheckoutPage
    participant BE as OrderService / BookingSettingsService
    participant SR as StockReservationService
    participant PAY as PaymentService (SePay)

    KH->>UI: Chon Ngay dien ra tiec
    UI->>BE: GET /orders/booking-settings & /orders/booking-availability?date=...
    BE-->>UI: Tra dateFull, slots[].full, minLeadTimeHours (>=24h), maxAdvanceBookingDays (khong so suat)
    UI-->>KH: An moc gio buoc 30p da kin / tam ngung / <24h; hien dong bao truoc khung gio kin
    KH->>UI: Chon gio hop le va bam Dat tiec
    UI->>BE: POST /api/v1/orders
    BE->>BE: Khoa catering_booking_settings (id=1), kiem tra 3 tang thoi gian & gioi han ngay/khung gio
    BE->>SR: Khoa ingredients tang dan theo ID
    alt Tuan tiec <= Tuan hien tai
        SR->>SR: Kiem tra current_stock - currentWeekReserved
    else Tuan tiec > Tuan hien tai
        alt weekly_supply_capacity != NULL
            SR->>SR: Kiem tra weekly_supply_capacity - targetWeekDemand
        else weekly_supply_capacity == NULL (Q3/6)
            SR->>SR: Uu tien nhan don khach (khong chan)
        end
    end
    BE-->>UI: 201 Created (han thanh toan 100% trong 15 phut)
    KH->>PAY: Thanh toan 100% qua SePay -> Webhook IPN
    alt Tao va to chuc trong cung tuan hien tai
        PAY->>SR: Tru current_stock -> CONSUMED
    else Tuan tuong lai hoac tao tu tuan truoc (CN 23:55 -> T2 00:05)
        PAY->>SR: Giu nguyen current_stock -> WEEKLY_COMMITTED
    end
```

#### Hình 7: Sơ đồ Tuần tự Hủy đơn, Hoàn tiền `100%` và Khóa tiến độ Nhân viên (Pha 2 / `V26`)

```mermaid
sequenceDiagram
    actor KH as Khach hang
    actor NV as Nhan vien
    actor AD as Admin
    participant OS as OrderService / OrderCancellationService
    participant SQ as SePayQueryService
    participant DB as DB & EmailOutbox

    alt Nhanh 1: Don PENDING_PAYMENT (da hoac chua mo QR)
        KH->>OS: POST /orders/{id}/cancel
        OS->>SQ: probeOrderStatus(reference) ngoai khoa DB
        alt SePay chua thu hoac 404
            OS->>DB: Khoa Order -> PaymentTx -> StockRes -> Voucher -> Huy don & nha kho
            OS-->>KH: 200 CANCELLED + Email ORDER_CANCELLED
        else SePay da thu (CAPTURED + APPROVED)
            OS->>DB: Quyet toan PAID
            OS-->>KH: 400 (Don da thanh toan, vui long dung luong yeu cau huy)
        else Loi mang / 401 / 429 / 5xx
            OS-->>KH: 400 Fail-safe (Giu PENDING_PAYMENT)
        end
    else Nhanh 2: Don PAID hoac PREPARING
        KH->>OS: POST /orders/{id}/cancellation-requests (reason 5..500)
        OS->>DB: Tao PENDING_REVIEW + khoa chuyen buoc phuc vu
        NV->>OS: Thu chuyen PREPARING / lap phieu xuat
        OS-->>NV: 400 BUSINESS_RULE_VIOLATION (Dang cho duyet huy)
        alt Admin Tu choi
            AD->>OS: POST /admin/cancellation-requests/{reqId}/reject
            OS->>DB: REJECTED + Email CANCELLATION_REJECTED + mo khoa cho Nhan vien
        else Admin Duyet (nhap refundAmount trong [0..totalAmount])
            AD->>OS: POST /admin/cancellation-requests/{reqId}/approve
            OS->>DB: Khoa Order (2) -> Request (3), dong xuat kho PENDING->REJECTED & IN_PROGRESS->CANCELLED
            OS->>DB: Hoan voucher (8) -> RESTOCK (oic.restocked=TRUE) hoac ABSORB_COST
            alt refundNow == false
                OS-->>AD: APPROVED_REFUND_PENDING (don CANCELLED, chua ghi chi dong tien)
                AD->>OS: POST /admin/cancellation-requests/{reqId}/mark-refunded
                OS->>DB: REFUNDED + Email REFUND_CONFIRMED + ghi chi CashFlowReport
            else refundNow == true
                OS->>DB: REFUNDED + Email REFUND_CONFIRMED + ghi chi CashFlowReport
            end
        end
    end
```

#### Hình 8: Sơ đồ Tuần tự Báo hỏng có ảnh (Pha 3 / `V27`), Lập lịch nhập kho và Xuất kho nhiều đợt (Pha 4 / `V28`)

```mermaid
sequenceDiagram
    actor NV as Nhan vien
    actor AD as Admin
    participant UP as MediaUploadController
    participant INV as InventoryService / StockReceiptService
    participant EXP as StockExportRequestService
    participant FUL as OrderFulfillmentService

    Note over NV,INV: Pha 3 (V27): Bao hong nguyen lieu co anh minh chung
    NV->>UP: POST /uploads/images (<=5MB, chi ADMIN/EMPLOYEE)
    UP-->>NV: URL /uploads/evidence/...
    NV->>INV: POST /employee/inventory/spoilage-reports (SPOILAGE, <= -0.001)
    INV-->>NV: 201 PENDING (chua tru current_stock, chua vao P&L)
    AD->>INV: POST /admin/inventory/adjustments/{id}/approve
    INV->>INV: Khoa phieu (7) -> Khoa ingredient (9), kiem newStock >= currentWeekReserved, chup unit_cost_snapshot

    Note over AD,FUL: Pha 4 (V28): Lap lich nhap kho tuan & Xuat kho nhieu dot
    AD->>INV: Xem canh bao thieu hut tuan -> Lap lich nhap kho tuan (planned_receipt_date)
    INV-->>AD: Tao StockReceipt DRAFT voi danh sach thieu trong tuan
    AD->>INV: Hang ve -> Xac nhan phieu nhap CONFIRMED (cong current_stock & avg_unit_cost)
    NV->>EXP: Tao StockExportRequest cho don WEEKLY_COMMITTED
    AD->>EXP: Xuat Dot 1 (IN_PROGRESS): khoa Order(2)->Export(5)->Res(6)->Ing(9), ghi oic
    NV->>FUL: Thu chuyen PREPARING khi moi xuat Dot 1
    FUL-->>NV: 400 (Chua chot hoan tat xuat kho)
    AD->>EXP: Xuat Dot cuoi & Chot -> StockReservation = FULFILLED
    NV->>FUL: Chuyen PREPARING -> COMPLETED (200 OK)
```

#### Hình 9: Sơ đồ Tuần tự Hủy phiếu nhập kho (`Phương án A`) và Nhân bản sang phiếu nháp (Pha 5 / `V29`)

```mermaid
sequenceDiagram
    actor AD as Admin
    participant UI as AdminStockReceiptDetailPage
    participant SRS as StockReceiptService
    participant DB as PostgreSQL (stock_receipts, ingredients, stock_movements)

    AD->>UI: Chon ly do huy + anh minh chung & bam Huy phieu nhap CONFIRMED
    UI->>SRS: POST /admin/stock-receipts/{id}/cancel
    SRS->>DB: Khoa stock_receipts (7) & ingredients tang dan (9)
    SRS->>DB: Kiem tra stock_movements (quantity_change < 0 AND created_at > confirmed_at)
    alt Da co xuat/giam kho xen giua hoac remainingStock < currentWeekReserved hoac remainingValue < 0
        SRS-->>UI: 400 BUSINESS_RULE_VIOLATION (Phuong an A: giu nguyen gia von don da xuat)
    else Hop le (chua co bien dong giam xen giua)
        SRS->>DB: Tru current_stock + Hoan nguoc avg_unit_cost (ve 0 neu het ton)
        opt DAMAGED/DEFECTIVE & PAID
            SRS->>DB: Tao ADJ-HPN (RECEIPT_CANCEL_LOSS, APPROVED, unit_cost_snapshot)
        end
        SRS->>DB: Cap nhat phieu nhap -> CANCELLED
        SRS-->>UI: 200 CANCELLED
        opt Can sua lai don gia nham (WRONG_ITEM / OTHER)
            AD->>UI: Bam Nhan ban sang phieu nhap moi
            UI->>SRS: Tao phieu DRAFT copy NCC, nguyen lieu, so luong -> sua gia & Xac nhan
        end
    end
```

#### Hình 10: Sơ đồ Quy đổi Định lượng & Giá bán cho Bàn `6` khách và Bàn `10` khách (Pha 7 / `V31`)

```mermaid
flowchart TD
    CFG["AdminBookingSettingsPage: Dat % tang dinh luong (vd +60%) & % tang gia mac dinh"] --> DSH["DishFormModal: Nhap gia ban 6 (100%) + tuy chon gia ban 10 rieng"]
    DSH --> COST["Kiem tra gia von & canh bao lo cho ca ban 6 va ban 10"]
    COST --> KH["Khach chon loai ban tren MenuBuilder / Checkout / AI (guestsPerTable = 6 | 10)"]
    KH --> BR{"guestsPerTable == 10?"}
    BR -- "Khong (Ban 6)" --> B6["portionMultiplier = 1.00; unitPrice = dish.price; khach 4..7/ban"]
    BR -- "Co (Ban 10)" --> B10["portionMultiplier = 1 + portionPct/100; khach 8..12/ban"]
    B10 --> PR{"dish.priceTable10 != null?"}
    PR -- "Co" --> P10A["Dung gia nhap tay priceTable10"]
    PR -- "Khong" --> P10B["Tinh ROUND(dish.price * (1 + pricePct/100) / 1000) * 1000"]
    B6 --> RES["Nhan nguyen lieu voi portionMultiplier & giu kho theo tuan (V28)"]
    P10A --> RES
    P10B --> RES
    RES --> SNP["Luu snapshot guests_per_table, scale %, unit_price_snapshot tren Order"]
```

---

## 4. Thứ bậc Khóa Toàn cục, Tổng hợp Kiểm toán Chéo, Rủi ro và Quyết định Mở

### 4.1. Thứ bậc khóa bi quan toàn cục (`LK-01`..`LK-06`)

Mục đích của thứ bậc khóa này là bảo đảm mọi transaction chạm nhiều bảng đều xin `PESSIMISTIC_WRITE` (`FOR UPDATE`) theo một chiều tăng dần duy nhất để triệt tiêu khả năng AB-BA deadlock (`SQLSTATE 40P01`):

`1. catering_booking_settings (id = 1)` -> `2. orders (id)` -> `3. order_cancellation_requests (id)` -> `4. payment_transactions (id)` -> `5. stock_export_requests (id)` -> `6. stock_reservations (id)` -> `7. stock_receipts (id)` / `stock_adjustments (id)` -> `8. vouchers (code)` -> `9. ingredients (id tăng dần qua ORDER BY i.id ASC)`.

Các quy tắc sửa khóa bắt buộc tương ứng (`LK-01`..`LK-06`):
- **`LK-01` (`ReservationExpiryScheduler`):** Bỏ `@Transactional` bọc cả vòng lặp `for`, chạy mỗi đơn hết hạn trong một `TransactionTemplate` riêng theo thứ tự `orders (2)` -> `payment_transactions (4)` -> `stock_reservations (6)` -> `vouchers (8)`.
- **`LK-02` (`OrderCancellationService`):** Tra cứu `orderId` không khóa trước, sau đó luôn khóa `orders (2)` trước `order_cancellation_requests (3)`.
- **`LK-03` (`StockExportRequestService`):** Tại `createRequest`, `issueBatch`, `completeIssuance`, `rejectRequest`, đọc `orderId` không khóa trước; nếu `orderId != null` thì khóa `orders (2)` -> `stock_export_requests (5)` -> `stock_reservations (6)` -> `ingredients ASC (9)`.
- **`LK-04` (`AdminApproveCancel` `RESTOCK_INGREDIENTS`):** Gọi `voucherService.rollbackVoucherUsage(order)` (`vouchers (8)`) trước khi khóa `ingredients ASC (9)`.
- **`LK-05` (`StockReceiptService`):** Thêm `findByIdForUpdate` trên `stock_receipts (7)` trong cả `confirmReceipt` và `cancelConfirmedReceipt`, và thêm `findAllByIdInForUpdate` trên `ingredients (9)` trong `confirmReceiptInternal`.
- **`LK-06` (`stock_reservations` mutators):** Mọi hàm sửa `stock_reservations` đều phải giữ khóa `OrderRepository.findByIdForUpdate(orderId)` trước.

### 4.2. Tổng hợp 3 vòng phản biện chéo (khóa đồng thời, máy trạng thái và rủi ro tích hợp)

- **Vòng 1 (`G-01`..`G-14`, `Gap A1`..`A3`, `V26`..`V30`):** Phát hiện và loại bỏ các điểm trái `R2` (`minLeadTimeHours < 24` và lộ `maxOrdersPerDay` công khai), thống nhất chuỗi Flyway `V26`..`V30`, tách endpoint khả dụng cho Admin (`/admin/booking-settings/availability`), khóa khe lọt ca khi `serviceHoursEnabled = false && slotLimitEnabled = true`, vá `2` lỗi biên ở `ISS-03`, quy định `401`/`429`/`5xx`/`IOException` fail-safe cho `SePayQueryService`, giữ `400` ở `OrderService.cancelOrder` cho `ROLE_EMPLOYEE` trong khi `/cancellation-requests` trả `403`, giữ `CancelOrderRequest.reason` không `@NotBlank`, thống nhất công thức bình quân khi hoàn tồn, bổ sung trạng thái `'CANCELLED'` cho `stock_export_requests`, xử lý `UNLOCK_ONLY`, và đồng bộ số lượng `12` tệp / `182` `@Test`.
- **Vòng 2 (`LK-01`..`LK-06`, `5` lỗi máy trạng thái & tài chính, `TC-STD-45`..`52`):** Phát hiện và khóa `6` điểm deadlock/thiếu khóa (`ReservationExpiryScheduler`, `OrderCancellationService`, `StockExportRequestService`, `RESTOCK_INGREDIENTS` vs `OrderCreate`, `StockReceiptService`, `stock_reservations`); vá lỗi trừ trùng giữ chỗ khi xuất kho `IN_PROGRESS` (`GREATEST(0, reserved - oic)`), lỗi `InventoryService.adjustStock` chặn điều chỉnh dương sau giao tuần, lỗi ranh giới Chủ nhật `23:55` -> Thứ Hai `00:05`, lỗi `PaymentService` ghi đè `PaymentStatus.REFUNDED`, lỗi cộng khống `100%` doanh thu khi đơn ở `APPROVED_REFUND_PENDING` trên `ProfitReportService`/`RevenueReportService`/`DashboardService`, và bổ sung `TC-STD-45`..`52` (cùng sửa `TC-STD-01`, `04`, `41`).
- **Vòng 3 (Xác minh chéo và `3` ghi chú chính xác):** Xác nhận toàn bộ `20` Issue Nhóm B không còn mâu thuẫn kỹ thuật chưa giải quyết, đồng thời bổ sung `3` chi tiết triển khai: (1) xóa kiểm tra `dailyLimitEnabled`/`slotLimitEnabled` trong `CheckoutPage.tsx`; (2) xếp lệnh cập nhật `payment_transactions` trước `stock_reservations`/`vouchers` trong `ReservationExpiryScheduler`; (3) cho phép `ROLE_EMPLOYEE` đọc đơn đã thanh toán chuyển sang `PAYMENT_REVIEW` trong `OrderService.getOrderById`/`getOrderByCode`.

### 4.3. Ma trận đánh giá rủi ro tích hợp

| Mức độ | Rủi ro đã xác định | Biện pháp giảm thiểu trong kế hoạch |
|---|---|---|
| **Cao** | Lệch số liệu P&L và Dashboard khi đơn hủy ở `APPROVED_REFUND_PENDING` hoặc xuất kho theo đợt `V28` | Cô lập `order_status = 'CANCELLED'` khỏi doanh thu gốc, hạch toán phí phạt giữ lại & `ABSORB_COST` cho cả `APPROVED_REFUND_PENDING` và `REFUNDED`, lọc `oic.restocked = FALSE`, đồng bộ `DashboardService` & `InventoryReportService`. |
| **Cao** | Deadlock hoặc mất cập nhật kho khi nhiều luồng chạy song song (`OrderCreate`, `PaymentService`, `StockExport`, `StockReceipt`, `OrderCancel`) | Áp dụng nghiêm thứ bậc khóa `1..9`, tách transaction từng đơn ở `ReservationExpiryScheduler`, thực hiện HTTP gọi SePay ngoài khóa DB, và dùng công thức `GREATEST(0, reserved - oic)`. |
| **Cao** | Gãy bộ test nền `Phase3`, `Phase4`, `Phase8`, `BugFixesUnitTest` khi thay đổi quy tắc | Giữ overload `9` tham số của `OrderService`, giữ `400` ở `cancelOrder` cho `ROLE_EMPLOYEE`, giữ `CancelOrderRequest` không `@NotBlank`, tách rõ ca tuần này/tuần sau trong `Phase3`/`Phase4` và cập nhật `Phase8ExtensionIntegrationTest:194` khớp `R2`. |
| **Trung bình** | Hỏng hoặc thất lạc ảnh minh chứng `/uploads/evidence/...` khi deploy Render/Vercel | Cấu hình Render Persistent Disk tại `/app/uploads`, thêm rewrite `/uploads/:path*` trong `frontend/vercel.json`, đồng bộ `5MB`/`6MB` trong `application.yml`. |
| **Trung bình** | Gọi mạng thật tới SePay Sandbox trong `@SpringBootTest` khi `SEPAY_MERCHANT_ID=TESTMERCHANT` | Tách interface/bean cho `SePayQueryService` để integration test mock được `NOT_PAID`, `CAPTURED`, và `IOException`/timeout. |
| **Trung bình** | Lệch giá vốn hoặc hỏng kỳ vọng test cũ khi quy đổi dữ liệu mẫu từ bàn `10` sang bàn `6` ở Pha 7 (`V31`) | Xếp `ISS-29` tích hợp sau Pha 6, backfill `guests_per_table = 10` và `scale = 0%` cho đơn lịch sử, cập nhật đồng bộ kỳ vọng các bộ test nền và tách hàm quy đổi dùng chung giữa `OrderPreviewService` và `OrderService`. |

### 4.4. Sáu quyết định nghiệp vụ / vận hành đã chốt (`Q1`..`Q6`)

Toàn bộ `6` lựa chọn chính sách và `2` điều chỉnh bổ sung đã được xác nhận xong để làm cơ sở triển khai từ Pha 0 đến Pha 6:

1. **`Q1/6` (Pha 0 / `ISS-25` - Working tree):** Hoàn tác toàn bộ `3` tệp đang sửa dở ([AuthService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/auth/service/AuthService.java), [LoginPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/LoginPage.tsx), [InternalLoginPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/InternalLoginPage.tsx)) về commit `d06bbf4` (đã có `Asia/Ho_Chi_Minh` và giữ nguyên nút demo) trước khi tách nhánh `feat/group-b-integration`.
2. **`Q2/6` (Pha 2 / `ISS-18` - Tính `refundAmount`):** Admin nhập tay `refundAmount` trong biên `[0..totalAmount]` (UI gợi ý mặc định `100% totalAmount`) theo tiến độ chuẩn bị thực tế và thỏa thuận với khách hàng.
3. **`Q3/6` (Pha 4 / `ISS-22` - `weekly_supply_capacity = NULL` & Lập lịch nhập hàng tuần):** Khi `weekly_supply_capacity` là `NULL`, hệ thống không chặn đơn khách đặt cho các tuần tương lai (ưu tiên nhận đơn), tự động cảnh báo thiếu hụt (`MAX(0, Nhu_cầu_tuần - Tồn_hiện_tại - Đã_lên_lịch_DRAFT)`) cho Admin và cho phép Admin **Lập lịch nhập kho hàng tuần** (sinh sẵn `StockReceipt` trạng thái `DRAFT` kèm `planned_receipt_date`).
4. **`Q4/6` (Pha 5 / `ISS-28` - Hủy phiếu nhập có xuất xen giữa):** Áp dụng **Phương án A**: chặn hủy (`400 BUSINESS_RULE_VIOLATION`) nếu đã phát sinh biến động `stock_movements` giảm (`quantity_change < 0`) sau `confirmedAt`, chạm `currentWeekReserved` hoặc làm âm `remainingValue`; chỉ ghi nhận tổn thất `ADJ-HPN-...` khi hủy do `DAMAGED`/`DEFECTIVE` trên phiếu đã `PAID`; bổ sung nút **"Nhân bản sang phiếu nháp mới"** cho phiếu đã `CANCELLED` để Admin sửa nhanh đơn giá.
5. **`Q5/6` (Pha 1 / `ISS-10` - Dữ liệu ẩn danh trên `/payments/reference/{reference}`):** Khi `userId == null`, chỉ trả dữ liệu tối thiểu (`orderId`, `orderStatus`, `paymentStatus`, `checkoutConfigured`, giao dịch khớp `reference`), đặt `reservation = null` và `statusHistories = []`; chủ đơn đã đăng nhập và Admin vẫn nhận đủ dữ liệu.
6. **`Q6/6` (Pha 5 / `ISS-28` - Chỉ số trên `DashboardService.getOverview`):** Giữ `paidRevenue` theo `paid_at` (dòng tiền thực thu trong kỳ), bổ sung `eventRevenue` và `grossProfit` theo `event_date_time` (dồn tích theo ngày tổ chức tiệc), và tách riêng chỉ số tiền đã hoàn (`netRefundedAmount`).
7. **Bổ sung giao diện đặt tiệc (Pha 1 / `ISS-01`, `ISS-02`, `R2`):** Bỏ hoàn toàn `3` ô chọn ca `Morning / Afternoon / Dinner` trên [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx), thay bằng bộ chọn mốc giờ bước `30` phút (tự động ẩn giờ thuộc khung kín, tạm ngưng hoặc `< minLeadTimeHours` >= 24h) kèm thông báo trước khung giờ không khả dụng khi khách chọn ngày.
8. **Pha 7 (`V31` - `ISS-29`, Tích hợp sau cùng):** Chuẩn hóa gốc về bàn `6` khách (`100%`), hỗ trợ chọn bàn `6` khách hoặc bàn `10` khách co giãn định lượng theo `%` và cho phép Admin cấu hình `%` toàn hệ thống lẫn chỉnh trực tiếp giá bàn `6` và giá bàn `10` trên từng món ăn.
