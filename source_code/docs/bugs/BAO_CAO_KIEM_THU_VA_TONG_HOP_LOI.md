# Báo Cáo Kiểm Thử Và Tổng Hợp Lỗi Hệ Thống BanquetHub

Tài liệu này ghi nhận trạng thái kiểm chứng toàn bộ hệ thống BanquetHub sau khi bổ sung bộ kiểm thử toàn diện đợt 4 ([StrictComprehensiveProjectAuditTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictComprehensiveProjectAuditTest.java) và [strictComprehensiveFrontendAudit.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictComprehensiveFrontendAudit.test.tsx)) và khắc phục `10` nhóm lỗi mới phát hiện (`#30` đến `#39`). Toàn bộ `39` nhóm lỗi (`#1` đến `#39`), `268` ca kiểm thử backend trên `32` lớp và `72` ca kiểm thử frontend trên `14` tệp đều đạt trạng thái Pass.

---

## 1. Quy Trình Kiểm Thử Và Kết Quả Xác Minh Mới Nhất

### 1.1. Môi trường và phạm vi kiểm chứng

Bộ kiểm thử đợt 4 được thiết kế để đối soát chéo các biên xác thực, phân quyền liên tài khoản (IDOR), lan truyền trạng thái ẩn danh mục món ăn, quy đổi bàn `6`/`10` khách, thanh toán SePay IPN, sàn thanh toán voucher `1.000đ`, giá vốn bình quân gia quyền, bảng lương, lịch khóa tài khoản và trình trích xuất ngôn ngữ tự nhiên trên giao diện. Môi trường kiểm thử backend dùng Spring Boot `3.5.16` biên dịch mục tiêu Java `21` bằng JDK `25.0.1` (`C:\Users\Lenovo\.jdks\openjdk-25.0.1`), kết nối trực tiếp PostgreSQL `17.11` (`jdbc:postgresql://localhost:5433/banquet_hub`, Flyway phiên bản `33`). Môi trường frontend dùng React `19`, Vite `6`, Vitest `5.1.2` (`testTimeout = 15000ms`), Testing Library và kiểm tra kiểu tĩnh bằng `npx tsc --noEmit`.

### 1.2. Bảng kết quả thực thi sau bản sửa cuối cùng

| Hạng mục kiểm thử | Tệp / Phạm vi | Tổng chạy | Pass | Fail | Error | Skipped | Trạng thái xác minh |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| Backend nghiêm khắc 1 | [StrictSecurityAndAuthRegressionTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictSecurityAndAuthRegressionTest.java) | 5 | 5 | 0 | 0 | 0 | `#1`–`#3b` Pass |
| Backend nghiêm khắc 2 | [StrictBusinessLogicAndStateMachineTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictBusinessLogicAndStateMachineTest.java) | 6 | 6 | 0 | 0 | 0 | `#4`–`#8` Pass |
| Backend nghiêm khắc 3 | [StrictInputBoundaryAndErrorHandlingTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictInputBoundaryAndErrorHandlingTest.java) | 4 | 4 | 0 | 0 | 0 | `#9`–`#10b` Pass |
| Backend nghiêm khắc 4 | [StrictAdditionalEdgeCasesTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictAdditionalEdgeCasesTest.java) | 5 | 5 | 0 | 0 | 0 | `#15`–`#24` Pass |
| Backend nghiêm khắc 5 | [StrictAuthPayrollAndFulfillmentTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictAuthPayrollAndFulfillmentTest.java) | 4 | 4 | 0 | 0 | 0 | `#26`, `#27`, `#28` Pass |
| Backend nghiêm khắc 6 | [StrictComprehensiveProjectAuditTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictComprehensiveProjectAuditTest.java) | 10 | 10 | 0 | 0 | 0 | `#30`–`#32`, `#37`–`#38` Đã sửa & Pass |
| **Tổng 6 lớp `Strict*`** | Nhóm kiểm thử nghiêm khắc | **34** | **34** | **0** | **0** | **0** | Đạt 100% |
| **26 lớp Backend còn lại** | Bao gồm toàn bộ hồi quy & tích hợp | **234** | **234** | **0** | **0** | **0** | Đạt 100% |
| **Tổng Backend toàn hệ thống** | `.\mvnw.cmd clean test` (32 lớp) | **268** | **268** | **0** | **0** | **0** | Đạt 100% |
| Frontend nghiêm khắc 1 | [strictAuditAndRegression.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictAuditAndRegression.test.tsx) | 11 | 11 | 0 | 0 | 0 | `#11`–`#14`, `#25`, `#29` Pass |
| Frontend nghiêm khắc 2 | [strictComprehensiveFrontendAudit.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictComprehensiveFrontendAudit.test.tsx) | 7 | 7 | 0 | 0 | 0 | `#33`–`#36`, `#39` Đã sửa & Pass |
| Frontend chức năng & hồi quy | 12 tệp kiểm thử còn lại trong `frontend/tests/` | 54 | 54 | 0 | 0 | 0 | Đạt 100% |
| **Tổng Frontend toàn hệ thống** | `npx vitest run` (14 tệp) | **72** | **72** | **0** | **0** | **0** | Đạt 100% |
| Kiểm tra kiểu TypeScript | `npx tsc --noEmit` | - | - | - | - | - | Thoát mã `0` |

---

## 2. Chi Tiết Khắc Phục 10 Nhóm Lỗi Đợt 4 (`#30`–`#39`)

Các bản vá đợt 4 tập trung bịt các lỗ hổng kiểm tra biên đầu vào và đồng bộ quy tắc ẩn danh mục món ăn, quy đổi bàn `6`/`10` khách từ tầng dịch vụ backend tới giao diện khách hàng.

### Lỗi `#30`: Chấp nhận mật khẩu chứa khoảng trắng đầu/cuối hoặc toàn khoảng trắng khi đăng ký và tạo người dùng
- **Mức độ:** Cao | **Phân hệ:** Xác thực & Quản trị tài khoản (`auth`, `users`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `AuthService.register` và `UserService.createUser` chỉ dựa trên `@Size(min = 6)` của DTO nên cho phép chuỗi `"      a"` hoặc `" Pass@123 "` đi qua bước tạo tài khoản, trong khi `resetPassword` và `changePassword` đã chặn quy tắc này từ đợt trước.
- **Cách khắc phục:** Gọi `validateStrictRegistrationPassword(request.getPassword())` ngay đầu `AuthService.register` ([AuthService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/auth/service/AuthService.java#L179-L181), định nghĩa tại [dòng 450-457](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/auth/service/AuthService.java#L450-L457)) và gọi `validateStrictPassword(request.getPassword())` tại `UserService.createUser` ([UserService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/service/UserService.java#L192-L194)).
- **Kiểm chứng:** Ca kiểm thử `authPortalIsolationOtpLifecycleAndWhitespacePasswords` trong [StrictComprehensiveProjectAuditTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictComprehensiveProjectAuditTest.java) nhận HTTP `400` cho cả `POST /api/v1/auth/register` và `POST /api/v1/admin/users`.

### Lỗi `#31`: Rò rỉ thực đơn và cho phép `canProceed = true` khi danh mục món ăn bị chuyển sang `INACTIVE`
- **Mức độ:** Cao | **Phân hệ:** Thực đơn mẫu, Xem trước đơn & Thực đơn đã lưu (`menus`, `orders`, `savedmenus`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** Khi quản trị viên ẩn cả danh mục (`dish_categories.active = false`) mà trạng thái từng món vẫn là `ACTIVE`, các API công khai `GET /api/v1/menus`, `GET /api/v1/menus/{id}`, `GET /api/v1/menus/code/{code}` vẫn trả về thực đơn chứa món thuộc danh mục ẩn; `OrderPreviewService.previewOrder` vẫn báo `canProceed = true` lệch với `OrderService.doCreateOrder`; `CustomerSavedMenuService` vẫn cho lưu mới món thuộc danh mục ẩn và hiển thị `available = true`.
- **Cách khắc phục:** Bổ sung `isMenuItemPubliclyAvailable` kiểm tra `dish.getCategory() != null && dish.getCategory().isActive()` trong [MenuService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/menus/service/MenuService.java#L103-L109); kiểm tra trạng thái danh mục trong [OrderPreviewService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderPreviewService.java#L150-L153); đồng bộ điều kiện khả dụng danh mục tại `populateItems` và `toResponse` trong [CustomerSavedMenuService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/savedmenus/service/CustomerSavedMenuService.java#L210-L215).
- **Kiểm chứng:** Ca kiểm thử `hiddenCategoryPropagationAndSavedMenuTable10Scaling` trong [StrictComprehensiveProjectAuditTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictComprehensiveProjectAuditTest.java) xác nhận thực đơn mẫu bị ẩn khỏi API công khai, `orders/preview` trả `canProceed = false`, lưu mới bị chặn `400` và thực đơn đã lưu cũ bật `hasHiddenDishes = true`.

### Lỗi `#32`: Lệch kiểm tra biên số khách của Bàn `10` khi cập nhật thực đơn đã lưu (`PUT /api/v1/customer/saved-menus/{id}`)
- **Mức độ:** Trung bình | **Phân hệ:** Thực đơn cá nhân đã lưu (`savedmenus`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `CustomerSavedMenuService.updateSavedMenu` truyền `rawGuestsPerTable` (`null` khi client chỉ cập nhật số bàn hoặc số khách) vào `TableScalingUtils.validateGuestCount`, làm thực đơn Bàn `10` chấp nhận tỷ lệ `5` khách/bàn (dưới ngưỡng tối thiểu `8` khách/bàn của Bàn `10`), đồng thời chưa tự nâng loại bàn lên `10` khi client cũ gửi tỷ lệ `8..12` khách/bàn mà không gửi `defaultGuestsPerTable`.
- **Cách khắc phục:** Cập nhật logic xác định `resolvedGuestsPerTable` và truyền giá trị đã chuẩn hóa vào `TableScalingUtils.validateGuestCount(resolvedTables, resolvedGuestsPerTable, resolvedGuests)` trong [CustomerSavedMenuService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/savedmenus/service/CustomerSavedMenuService.java#L110-L132).
- **Kiểm chứng:** Cả `StrictComprehensiveProjectAuditTest.hiddenCategoryPropagationAndSavedMenuTable10Scaling` và ca hồi quy `Phase1R2ComplianceIntegrationTest.savedMenuEdgeCases` đều Pass.

### Lỗi `#33`: `UserProfilePage` chấp nhận số điện thoại `9` chữ số và mật khẩu mới chứa khoảng trắng đầu/cuối
- **Mức độ:** Trung bình | **Phân hệ:** Trang hồ sơ người dùng (`frontend`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** Biểu thức chính quy `/^(0|\+84)[0-9]{8,10}$/` trên giao diện hồ sơ cho phép số điện thoại `9` chữ số (`091234567`), và bộ kiểm tra đổi mật khẩu chỉ xét `newPassword.length < 6` mà không kiểm tra khoảng trắng đầu/cuối.
- **Cách khắc phục:** Siết biểu thức chính quy thành `/^(0|\+84)[0-9]{9,10}$/` và kiểm tra `newPassword.trim().length < 6 || newPassword !== newPassword.trim()` trong [UserProfilePage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/UserProfilePage.tsx#L67-L98).
- **Kiểm chứng:** Ca kiểm thử số `1` trong [strictComprehensiveFrontendAudit.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictComprehensiveFrontendAudit.test.tsx) xác nhận chặn tại client trước khi gọi API.

### Lỗi `#34`: `AiMenuPage` và `MySavedMenusPage` làm rơi cấu hình Bàn `10` hoặc hiển thị sai số khách mặc định
- **Mức độ:** Trung bình | **Phân hệ:** Gợi ý thực đơn AI & Thực đơn đã lưu (`frontend`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `AiMenuPage.handleConfirmSaveAiMenu` không gửi `defaultGuestsPerTable` lên API khiến thực đơn AI Bàn `10` bị lưu về Bàn `6`; `handleSelectMenuAndCustomize` không chuẩn hóa `guestsPerTable` về `6 | 10`; `MySavedMenusPage` nhân cứng `defaultTableCount * 10` ngay cả khi thực đơn là Bàn `6`.
- **Cách khắc phục:** Truyền `defaultGuestsPerTable: tierGpt` kèm số khách giới hạn theo khung bàn tại [AiMenuPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/AiMenuPage.tsx#L79-L90), chuẩn hóa `finalGuestsPerTable: 6 | 10` tại [dòng 284-298](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/AiMenuPage.tsx#L284-L298), và tính số khách dự phòng theo `menu.defaultGuestsPerTable === 10 ? 10 : 6` trong [MySavedMenusPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/MySavedMenusPage.tsx#L204-L208).
- **Kiểm chứng:** Ca kiểm thử số `2` và số `6` trong [strictComprehensiveFrontendAudit.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictComprehensiveFrontendAudit.test.tsx) đều Pass.

### Lỗi `#35`: `ChatbotWidget` nạp bản nháp Bàn `10` lệch với báo giá Bàn `6` của `ChatbotService`
- **Mức độ:** Trung bình | **Phân hệ:** Trợ lý tư vấn trực tuyến (`frontend`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `ChatbotService` trên backend tính tổng giá thực đơn gợi ý theo đơn giá Bàn `6` khách, nhưng `ChatbotWidget` lại ghi lời chào `(1 bàn = 10 khách)` và nạp bản nháp `guestsPerTable: 10, guestCount: 60` vào `sessionStorage`, làm tổng tiền tăng thêm `+60%` ngay khi mở `MenuBuilderPage`.
- **Cách khắc phục:** Cập nhật nội dung lời chào sang `(Bàn 6 hoặc 10 khách)` tại [ChatbotWidget.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/components/chatbot/ChatbotWidget.tsx#L36-L38) và nạp bản nháp `tableCount: 6, guestsPerTable: 6, guestCount: 36` tại [dòng 197-204](file:///c:/DATN---Book-catering-services/source_code/frontend/src/components/chatbot/ChatbotWidget.tsx#L197-L204).
- **Kiểm chứng:** Ca kiểm thử số `3` trong [strictComprehensiveFrontendAudit.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictComprehensiveFrontendAudit.test.tsx) đạt Pass.

### Lỗi `#36`: `aiMenuParser` xóa nhầm vế sở thích đi sau dấu phẩy khi câu có mệnh đề kiêng/tránh nguyên liệu
- **Mức độ:** Trung bình | **Phân hệ:** Trích xuất tham số AI (`frontend`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** Khi người dùng nhập `"không thích tôm, tránh cua, thích món nướng"`, vòng lặp tách nguyên liệu kiêng gọi `sanitizedForPref.replace(exMatch[0], ' ')` nên xóa toàn bộ phần khớp tới cuối câu (vượt quá phạm vi `prefixPart + truncatedTail`) và làm mất mệnh đề `"thích món nướng"`.
- **Cách khắc phục:** Chỉ cắt đúng đoạn loại trừ `sanitizedForPref.replace(prefixPart + truncatedTail, ' ')` trong [aiMenuParser.ts](file:///c:/DATN---Book-catering-services/source_code/frontend/src/utils/aiMenuParser.ts#L319-L321).
- **Kiểm chứng:** Ca kiểm thử số `2` và số `6` trong [strictComprehensiveFrontendAudit.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictComprehensiveFrontendAudit.test.tsx) xác nhận trích xuất đồng thời `excludedIngredients = "tôm, cua"` và `preferences = "món nướng"`.

### Lỗi `#37`: AI Chatbot và AI gợi ý thực đơn chưa chặn câu hỏi ngoài phạm vi/đối thủ, truy vấn dữ liệu hệ thống, tra cứu đơn người khác và bị cắt cụt trên Gemini 2.5
- **Mức độ:** Cao | **Phân hệ:** Trợ lý AI & Gợi ý thực đơn (`ai`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `ChatbotService` và `AiRecommendationService` chưa có lớp chắn tiền xử lý nên khi khách hỏi về đơn vị khác, chủ đề ngoài yến tiệc, dữ liệu nội bộ (doanh thu, bảng lương, giá vốn, mật khẩu admin, prompt hệ thống) hoặc hỏi dò mã đơn `ORD-...` của tài khoản khác, nhánh dự phòng trả nhầm thẻ thực đơn còn nhánh Gemini chưa bị khóa cứng. `ChatbotService` cũng đặt cứng `maxOutputTokens = 1024` và đọc thẳng `parts[0]` nên bị thinking tokens của Gemini 2.5 cắt cụt phản hồi, đồng thời chưa lọc món thuộc danh mục đã ẩn (`!category.isActive()`).
- **Cách khắc phục:** Xây dựng bộ lọc tất định [AiPromptGuard.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/AiPromptGuard.java) tích hợp vào [ChatbotService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/ChatbotService.java#L64-L90) và [AiRecommendationService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/AiRecommendationService.java#L66-L80); bổ sung chỉ thị bảo mật trong prompt của `ChatbotService` và [GeminiClientService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/GeminiClientService.java#L130); lọc danh mục ẩn trong [MenuCandidateService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/MenuCandidateService.java#L87-L89); nâng `maxOutputTokens` tối thiểu `2048` và bỏ qua các phần `thought = true` khi đọc phản hồi Gemini 2.5 tại [ChatbotService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/ai/service/ChatbotService.java#L228-L255).
- **Kiểm chứng:** Ca kiểm thử số `9` (`aiGuardrailsBlockOffTopicSystemDataAndOtherUsersOrdersWhileAllowingValidQueries`) trong [StrictComprehensiveProjectAuditTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictComprehensiveProjectAuditTest.java) đạt Pass với khóa Gemini thật.

### Lỗi `#38`: `VoucherService` hiểu sai `maxDiscountAmount = 0` thành trần `0đ` và thiếu kiểm tra lại hiệu lực dưới khóa bi quan
- **Mức độ:** Cao | **Phân hệ:** Mã giảm giá (`vouchers`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `VoucherService.computeDiscount` dùng điều kiện `maxDiscountAmount >= 0` nên khi API truyền `maxDiscountAmount = 0` (ý nghĩa không giới hạn trần), mức giảm của voucher phần trăm bị ép về `0đ`. Tại bước ghi nhận `recordVoucherUsage`, hệ thống mới kiểm tra `usageLimit` và `limitPerUser` dưới khóa `SELECT ... FOR UPDATE` mà chưa kiểm tra lại `isActive`, thời hạn và `minOrderAmount`.
- **Cách khắc phục:** Chuẩn hóa `maxDiscountAmount <= 0` về `null` (chỉ áp trần khi `maxDiscountAmount > 0`), từ chối voucher nếu mức giảm thực tế `<= 0` và bổ sung kiểm tra đầy đủ trạng thái kích hoạt, khung thời gian và `minOrderAmount` dưới khóa bi quan trong [VoucherService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/vouchers/service/VoucherService.java#L49-L125) và [dòng 219-240](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/vouchers/service/VoucherService.java#L219-L240).
- **Kiểm chứng:** Ca kiểm thử số `10` (`voucherCalculationAccuracyValidApplicationAndInvalidRejectionMatrix`) trong [StrictComprehensiveProjectAuditTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictComprehensiveProjectAuditTest.java) đạt Pass trên toàn bộ ma trận tính toán và từ chối.

### Lỗi `#39`: `CheckoutPage` thiếu `voucherCode` trong chữ ký `Idempotency-Key` và bất đồng bộ tạm thời khi đổi số bàn
- **Mức độ:** Trung bình | **Phân hệ:** Đặt tiệc & Thanh toán (`frontend`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** Đối tượng `normalizedPayload` tạo chữ ký lưu `Idempotency-Key` trong `CheckoutPage` không chứa `voucherCode`, dẫn đến nguy cơ gửi lại khóa cũ sau khi khách áp hoặc gỡ mã giảm giá và bị backend từ chối `400`. Lời gọi kiểm tra lại voucher trong `handleTableCountChange` cũng chạy bất đồng bộ không `await` và không khóa nút gửi đơn khi đang tính lại.
- **Cách khắc phục:** Đưa `voucherCode` vào `normalizedPayload`, khóa `canSubmit` khi `voucherLoading = true`, `await` bước kiểm tra lại voucher trong `handleTableCountChange` và đồng bộ `finalTotalAmount` theo `appliedVoucher.finalAmount` tại [CheckoutPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L545-L561), [dòng 804-828](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L804-L828) và [dòng 1004-1015](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/CheckoutPage.tsx#L1004-L1015), kèm sửa hiển thị số khách thực tế trên [BookingConfirmationPage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/BookingConfirmationPage.tsx#L229).
- **Kiểm chứng:** Ca kiểm thử số `7` trong [strictComprehensiveFrontendAudit.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictComprehensiveFrontendAudit.test.tsx) đạt Pass.

---

## 3. Chi Tiết Khắc Phục 4 Nhóm Lỗi Đợt 3 (`#26`–`#29`)

### Lỗi `#26`: Mật khẩu yếu và cắt khoảng trắng trên `reset-password` và `change-password`
- **Mức độ:** Cao | **Phân hệ:** Tài khoản & Xác thực (`users`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `UserService.resetPasswordByAdmin` gọi `.trim()` trước khi lưu, nên chuỗi `"      a"` (7 ký tự trước khi cắt) qua được bước kiểm tra DTO `@Size(min = 6)` rồi trở thành mật khẩu `"a"` dài `1` ký tự. Endpoint `changePassword` cũng không chặn mật khẩu chứa khoảng trắng ở đầu hoặc cuối.
- **Cách khắc phục:** Thêm phương thức `validateStrictPassword` trong [UserService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/service/UserService.java#L593-L600) bắt buộc mật khẩu không rỗng, dài `6` đến `50` ký tự và không chứa khoảng trắng đầu hoặc cuối (`rawPassword.equals(rawPassword.trim())`). Gọi hàm này tại `resetPasswordByAdmin` ([UserService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/service/UserService.java#L474)) và `changePassword` ([UserService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/users/service/UserService.java#L546)).
- **Kiểm chứng:** Ca kiểm thử `adminResetPasswordAndUserChangePasswordMustRejectTrimmedOrWeakPasswords` trong [StrictAuthPayrollAndFulfillmentTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictAuthPayrollAndFulfillmentTest.java) nhận HTTP `400` cho cả hai kịch bản.

### Lỗi `#27`: Thiếu chặn ngày công chuẩn vượt số ngày trong tháng và điều chỉnh lương nhân viên `INACTIVE`
- **Mức độ:** Trung bình | **Phân hệ:** Bảng lương & Điều chỉnh lương (`payroll`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `PayrollPeriodService` chỉ kiểm tra `standardWorkdays > 0` nên chấp nhận giá trị `999`. `PayrollAdjustmentService.createAdjustment` không kiểm tra trạng thái nhân viên nên vẫn tạo phụ cấp hoặc khấu trừ cho nhân viên đang `INACTIVE`.
- **Cách khắc phục:** Thêm `validateStandardWorkdays(BigDecimal, YearMonth)` trong [PayrollPeriodService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payroll/service/PayrollPeriodService.java#L104-L115) giới hạn `standardWorkdays` trong `(0, lengthOfMonth]` và áp dụng cho cả `createPeriod` ([dòng 86](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payroll/service/PayrollPeriodService.java#L86)) lẫn `updatePeriod` ([dòng 126](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payroll/service/PayrollPeriodService.java#L126)). Trong [PayrollAdjustmentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/payroll/service/PayrollAdjustmentService.java#L74-L76), chặn `createAdjustment` bằng `BusinessValidationException` nếu `employee.getStatus() != EmployeeStatus.ACTIVE`.
- **Kiểm chứng:** Ca kiểm thử `payrollPeriodAndAdjustmentBoundaries` trong [StrictAuthPayrollAndFulfillmentTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictAuthPayrollAndFulfillmentTest.java) nhận HTTP `400` khi truyền `standardWorkdays = 999` hoặc gán điều chỉnh cho nhân viên `INACTIVE`.

### Lỗi `#28`: Cho phép chuyển đơn trong tuần sang `PREPARING` khi phiếu xuất kho vẫn đang mở
- **Mức độ:** Cao | **Phân hệ:** Điều phối đơn hàng & Kho (`orders`, `inventory`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** `OrderFulfillmentService.transition` chỉ chặn chuyển sang `PREPARING` khi phiếu giữ chỗ đang ở trạng thái `WEEKLY_COMMITTED`, bỏ qua các đơn trong tuần (`CONSUMED`) đã lập phiếu xuất kho nhưng phiếu vẫn đang `PENDING` hoặc `IN_PROGRESS`.
- **Cách khắc phục:** Tiêm `StockExportRequestRepository` vào [OrderFulfillmentService.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderFulfillmentService.java#L25-L36) và bổ sung kiểm tra `existsByOrderIdAndStatusIn(order.getId(), List.of(StockExportRequestStatus.PENDING, StockExportRequestStatus.IN_PROGRESS))` tại bước chuyển sang `PREPARING` ([dòng 60-65](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/java/com/banquethub/modules/orders/service/OrderFulfillmentService.java#L60-L65)).
- **Kiểm chứng:** Ca kiểm thử `orderFulfillmentAndCancellationStateGuards` trong [StrictAuthPayrollAndFulfillmentTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictAuthPayrollAndFulfillmentTest.java) nhận HTTP `400` cho đến khi phiếu xuất kho hoàn tất.

### Lỗi `#29`: `HomePage` gắn nhãn `"Giá / 01 bàn (10 khách)"` cho đơn giá Bàn `6` khách và lỗi khả năng truy cập UI
- **Mức độ:** Trung bình | **Phân hệ:** Giao diện Trang chủ & Bố cục công khai (`frontend`) | **Trạng thái:** Đã sửa và Pass
- **Nguyên nhân gốc:** Thẻ món ăn trên trang chủ hiển thị `dish.price` (giá bàn tiêu chuẩn `6` khách) nhưng dòng nhãn ghi `"Giá / 01 bàn (10 khách)"`. Một số thành phần dùng chữ cỡ nhỏ (`9.5px`/`11px`), tương phản màu thấp (`text-stone-400`/`500`) và nhảy cấp thẻ tiêu đề (`h1` xuống `h3`, `h2` xuống `h4`).
- **Cách khắc phục:** Sửa nhãn và phần mô tả trên [HomePage.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/HomePage.tsx#L597) và [dòng 651](file:///c:/DATN---Book-catering-services/source_code/frontend/src/pages/HomePage.tsx#L651) về đúng `"Giá / 01 bàn (6 khách)"` và ghi rõ cơ chế quy đổi khi chọn bàn `10` khách. Cập nhật phân cấp heading (`h3` xuống `h2`/`p` trong [HeroDishCarousel.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/components/home/HeroDishCarousel.tsx), `h4` lên `h3` ở mục nhận xét khách hàng), tăng kích thước chữ và độ tương phản màu chữ trên [Logo.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/components/ui/Logo.tsx) và [PublicLayout.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/src/layouts/PublicLayout.tsx).
- **Kiểm chứng:** Ca kiểm thử trong [strictAuditAndRegression.test.tsx](file:///c:/DATN---Book-catering-services/source_code/frontend/tests/strictAuditAndRegression.test.tsx) và toàn bộ `62/62` ca kiểm thử Vitest đều Pass.

---

## 4. Sửa Lỗi Nhạy Cảm Ngày Chủ Nhật Trong Bộ Kiểm Thử Backend

Khi chạy bộ kiểm thử vào Chủ Nhật (`2026-12-13`), mốc sự kiện tạo qua API phải lớn hơn `24` giờ (`minLeadTimeHours = 24`) nên rơi sang Thứ Hai (tuần sau), khiến hệ thống xếp đơn vào nhánh giữ chỗ tuần kế tiếp (`WEEKLY_COMMITTED`) và không đi vào nhánh tiêu dùng tồn kho hiện tại (`CONSUMED`). Quy tắc sản phẩm `minLeadTimeHours = 24` và ràng buộc cơ sở dữ liệu `chk_orders_setup_before_event` trong [V32__order_setup_time.sql](file:///c:/DATN---Book-catering-services/source_code/backend/src/main/resources/db/migration/V32__order_setup_time.sql) được giữ nguyên, chỉ điều chỉnh dữ liệu chuẩn bị ở tầng kiểm thử trên các lớp bị ảnh hưởng:

1. **Điều chỉnh thời gian về cùng tuần hợp lệ (`now + 30 phút`, đồng bộ `setup_date_time = event_date_time - 2 giờ` và tuần giữ chỗ) trước khi thanh toán:** Áp dụng tại [Phase4IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase4IntegrationTest.java), [Phase2CancellationRefundIntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase2CancellationRefundIntegrationTest.java), [Phase2StrictValidationAndEdgeTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase2StrictValidationAndEdgeTest.java), [StrictBusinessLogicAndStateMachineTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictBusinessLogicAndStateMachineTest.java), [Phase3IntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase3IntegrationTest.java), [StrictAdditionalEdgeCasesTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictAdditionalEdgeCasesTest.java) và [StrictAuthPayrollAndFulfillmentTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/StrictAuthPayrollAndFulfillmentTest.java).
2. **Bỏ qua ngày Thứ Hai tuần kế tiếp nếu cách hiện tại dưới `25`–`26` giờ và đồng bộ phương án kho hợp lệ khi duyệt hủy:** Áp dụng tại [ConcreteOrderAndWorkflowScenariosTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/ConcreteOrderAndWorkflowScenariosTest.java) (đồng thời sửa `stockResolution` từ `"NONE"` sang `"RESTOCK_INGREDIENTS"` đúng quy tắc `OrderCancellationService`) và [Phase4WeeklyVirtualStockIntegrationTest.java](file:///c:/DATN---Book-catering-services/source_code/backend/src/test/java/com/banquethub/Phase4WeeklyVirtualStockIntegrationTest.java).

---

## 5. Lịch Sử 25 Nhóm Lỗi Đợt 1 Và Đợt 2

Toàn bộ `25` nhóm lỗi từ hai đợt đầu (`#1`–`#25`) tiếp tục vượt qua toàn bộ ca kiểm thử hồi quy sau bản sửa cuối cùng.

| Mã lỗi | Đợt | Nội dung lỗi đã xác định trước đó | Trạng thái mới nhất | Ca test xác minh lại |
| :---: | :---: | :--- | :---: | :--- |
| `#1` | Đợt 1 | Vượt xác thực lấy JWT qua `verify-email` | Đã khắc phục (Pass) | `StrictSecurityAndAuthRegressionTest` |
| `#2` | Đợt 1 | `reset-password` nhận mật khẩu yếu `"      a"` | Đã khắc phục (Pass) | `StrictSecurityAndAuthRegressionTest` |
| `#3` | Đợt 1 | Mất `created_by` trên Phiếu nhập kho và Chi phí vận hành | Đã khắc phục (Pass) | `StrictSecurityAndAuthRegressionTest` |
| `#4` | Đợt 1 | Dashboard dùng sai tên trạng thái đơn `PREPARING` | Đã khắc phục (Pass) | `StrictBusinessLogicAndStateMachineTest` |
| `#5` | Đợt 1 | Phiếu nhập kho `CANCELLED` vẫn cho `PUT`/`DELETE` | Đã khắc phục (Pass) | `StrictBusinessLogicAndStateMachineTest` |
| `#6` | Đợt 1 | Voucher thiếu kiểm tra `maxDiscountAmount < 0` và `usageLimit <= 0` | Đã khắc phục (Pass) | `StrictBusinessLogicAndStateMachineTest` |
| `#7` | Đợt 1 | `Idempotency-Key` không hash `voucherCode` | Đã khắc phục (Pass) | `StrictBusinessLogicAndStateMachineTest` |
| `#8` | Đợt 1 | Lệch +60% khi `PATCH` món và rò rỉ món danh mục ẩn | Đã khắc phục (Pass) | `StrictBusinessLogicAndStateMachineTest` |
| `#9` | Đợt 1 | `sortBy` sai trên Users/Orders/Menus/Expenses trả `500` | Đã khắc phục (Pass) | `StrictInputBoundaryAndErrorHandlingTest` |
| `#10` | Đợt 1 | Thiếu kiểm tra `startDate > endDate` và `limit`/`months = -1` | Đã khắc phục (Pass) | `StrictInputBoundaryAndErrorHandlingTest` |
| `#11` | Đợt 1 | `HeroDishCarousel` ghép giá Bàn 6 với nhãn Bàn 10 | Đã khắc phục (Pass) | `strictAuditAndRegression.test.tsx` |
| `#12` | Đợt 1 | `OrderDetailPage` hiện `WEEKLY_COMMITTED` thành `Đã giải phóng` | Đã khắc phục (Pass) | `strictAuditAndRegression.test.tsx` |
| `#13` | Đợt 1 | `RegisterPage` không chặn SĐT 9 chữ số | Đã khắc phục (Pass) | `strictAuditAndRegression.test.tsx` |
| `#14` | Đợt 1 | `AdminStockReceiptCreatePage` lệch ngày UTC | Đã khắc phục (Pass) | `strictAuditAndRegression.test.tsx` |
| `#15` | Đợt 2 | Sandbox cho thanh toán đơn `CANCELLED` sinh `REVIEW_REQUIRED` | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#16` | Đợt 2 | Sandbox thanh toán đơn `EXPIRED` làm mất lượt voucher | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#17` | Đợt 2 | Open Redirect qua `returnUrl` trên `sepay/create` | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#18` | Đợt 2 | Cho lập phiếu xuất kho cho đơn `PENDING_PAYMENT` | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#19` | Đợt 2 | Cho xuất kho vượt số lượng yêu cầu | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#20` | Đợt 2 | `POST /api/v1/admin/users` không kiểm tra định dạng SĐT | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#21` | Đợt 2 | `PUT /api/v1/admin/employees/{id}` bỏ trống `userId` gỡ liên kết | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#22` | Đợt 2 | Kích hoạt `ACTIVE` thực đơn mẫu chứa món danh mục ẩn | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#23` | Đợt 2 | Lỗi tính lại số khách khi sửa và kiểm tra biên `CustomerSavedMenu` | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#24` | Đợt 2 | `sort` sai Employees/Payrolls trả `500`; `preview` nhận `-5` bàn trả `200` | Đã khắc phục (Pass) | `StrictAdditionalEdgeCasesTest` |
| `#25` | Đợt 2 | `MenusPage` sort sai bàn 10; `MenuDetailPage` cứng chữ; UTC Chi phí/Nhân sự | Đã khắc phục (Pass) | `strictAuditAndRegression.test.tsx` |

---

## 6. Lệnh Tái Chạy Toàn Bộ Kiểm Chứng

```powershell
# 1. Chạy biên dịch sạch và toàn bộ 32 lớp test Backend (268 test case)
Set-Location backend
$env:JAVA_HOME = "C:\Users\Lenovo\.jdks\openjdk-25.0.1"
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
.\mvnw.cmd clean test

# 2. Kiểm tra kiểu và chạy toàn bộ bộ test Frontend (14 tệp, 72 test case)
Set-Location ..\frontend
npx tsc --noEmit
npx vitest run
```
