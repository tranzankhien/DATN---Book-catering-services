package com.banquethub.common.config;

import com.banquethub.modules.employees.entity.Employee;
import com.banquethub.modules.employees.entity.EmployeeStatus;
import com.banquethub.modules.employees.repository.EmployeeRepository;
import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Date;
import java.sql.Timestamp;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.List;

@Component
public class DemoDataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);
    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;
    private final JdbcTemplate jdbcTemplate;
    private final boolean seedEnabled;
    private final String adminEmail;
    private final String adminPassword;
    private final String employeeEmail;
    private final String employeePassword;
    private final String userEmail;
    private final String userPassword;

    public DemoDataInitializer(
            UserRepository userRepository,
            EmployeeRepository employeeRepository,
            PasswordEncoder passwordEncoder,
            JdbcTemplate jdbcTemplate,
            @Value("${app.seed.enabled:true}") boolean seedEnabled,
            @Value("${app.seed.admin-email:admin@banquethub.vn}") String adminEmail,
            @Value("${app.seed.admin-password:}") String adminPassword,
            @Value("${app.seed.employee-email:employee@banquethub.vn}") String employeeEmail,
            @Value("${app.seed.employee-password:}") String employeePassword,
            @Value("${app.seed.user-email:user@banquethub.vn}") String userEmail,
            @Value("${app.seed.user-password:}") String userPassword
    ) {
        this.userRepository = userRepository;
        this.employeeRepository = employeeRepository;
        this.passwordEncoder = passwordEncoder;
        this.jdbcTemplate = jdbcTemplate;
        this.seedEnabled = seedEnabled;
        this.adminEmail = adminEmail;
        this.adminPassword = StringUtils.hasText(adminPassword) ? adminPassword : "Admin@123";
        this.employeeEmail = employeeEmail;
        this.employeePassword = StringUtils.hasText(employeePassword) ? employeePassword : "Employee@123";
        this.userEmail = userEmail;
        this.userPassword = StringUtils.hasText(userPassword) ? userPassword : "User@123";
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        if (!seedEnabled) {
            log.info("Bỏ qua khởi tạo dữ liệu demo vì app.seed.enabled=false.");
            return;
        }

        User adminUser = ensureUserExists("Quản Trị Viên BanquetHub", adminEmail, adminPassword, "0901000001", Role.ROLE_ADMIN);
        User empUser = ensureUserExists("Điều Phối Viên Tiệc", employeeEmail, employeePassword, "0901000002", Role.ROLE_EMPLOYEE);
        User customerUser = ensureUserExists("Nguyễn Minh Khách", userEmail, userPassword, "0901000003", Role.ROLE_USER);
        ensureUserExists("Trần Hoàng Gia Bảo", "khachvip@banquethub.vn", "User@123", "0909888777", Role.ROLE_USER);

        if (empUser != null) {
            ensureEmployeeExists("EMP-001", empUser, empUser.getFullName(), "0901000002", empUser.getEmail(),
                    "Bếp trưởng & Điều phối tiệc", LocalDate.of(2020, 1, 15), new BigDecimal("12000000.00"), "Nhân viên mẫu hệ thống BanquetHub");
        }

        seedAdditionalEmployees();
        seedAttendanceAndPayroll(adminUser);
        seedInventoryReceiptsAndAdjustments(adminUser);
        seedOrdersAndRevenue(customerUser, adminUser);
        seedOperatingExpenses(adminUser);
        seedCustomerSavedMenus(customerUser);
        seedStockExportRequests(adminUser, empUser);
    }

    private User ensureUserExists(String fullName, String email, String rawPassword, String phone, Role role) {
        String normalizedEmail = email.trim().toLowerCase();
        return userRepository.findByEmailIgnoreCase(normalizedEmail).map(existing -> {
            if (!existing.isEmailVerified()) {
                existing.setEmailVerified(true);
                return userRepository.save(existing);
            }
            return existing;
        }).orElseGet(() -> {
            User user = new User();
            user.setFullName(fullName);
            user.setEmail(normalizedEmail);
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            user.setPhone(phone);
            user.setRole(role);
            user.setActive(true);
            user.setEmailVerified(true);
            User saved = userRepository.save(user);
            log.info("Đã khởi tạo tài khoản demo: {} ({})", normalizedEmail, role);
            return saved;
        });
    }

    private void ensureEmployeeExists(
            String code,
            User linkedUser,
            String fullName,
            String phone,
            String email,
            String position,
            LocalDate hireDate,
            BigDecimal baseSalary,
            String note
    ) {
        if (employeeRepository.existsByEmployeeCode(code)) {
            return;
        }
        Employee emp = new Employee();
        emp.setEmployeeCode(code);
        emp.setUser(linkedUser);
        emp.setFullName(fullName);
        emp.setPhone(phone);
        emp.setEmail(email);
        emp.setPosition(position);
        emp.setHireDate(hireDate);
        emp.setBaseSalary(baseSalary);
        emp.setStatus(EmployeeStatus.ACTIVE);
        emp.setNote(note);
        employeeRepository.save(emp);
    }

    private void seedAdditionalEmployees() {
        ensureEmployeeExists("EMP-002", null, "Lê Thị Hồng Nhung", "0912333444", "nhung.le@banquethub.vn",
                "Bếp phó Hải sản", LocalDate.of(2022, 3, 10), new BigDecimal("10500000.00"), "Phụ trách chế biến hải sản cao cấp");
        ensureEmployeeExists("EMP-003", null, "Phạm Quốc Dũng", "0912444555", "dung.pham@banquethub.vn",
                "Tổ trưởng Phục vụ bàn", LocalDate.of(2022, 6, 1), new BigDecimal("8500000.00"), "Điều phối đội ngũ phục vụ tiệc");
        ensureEmployeeExists("EMP-004", null, "Võ Ngọc Lan Anh", "0912555666", "anh.vo@banquethub.vn",
                "Chuyên viên Trang trí & Sảnh tiệc", LocalDate.of(2023, 2, 20), new BigDecimal("8000000.00"), "Setup bàn tiệc & hoa tươi sự kiện");
        ensureEmployeeExists("EMP-005", null, "Huỳnh Văn Tài", "0912666777", "tai.huynh@banquethub.vn",
                "Phụ bếp & Thủ kho sơ chế", LocalDate.of(2023, 8, 5), new BigDecimal("7200000.00"), "Kiểm soát xuất nhập nguyên liệu tươi sống");
    }

    private void seedAttendanceAndPayroll(User adminUser) {
        LocalDate today = LocalDate.now(VN_ZONE);
        YearMonth prevMonth = YearMonth.from(today).minusMonths(1);
        YearMonth currentMonth = YearMonth.from(today);
        String adminName = adminUser != null ? adminUser.getFullName() : "Quản Trị Viên";

        List<Employee> employees = employeeRepository.findAll();
        if (employees.isEmpty()) return;

        // 1. Chấm công tháng trước (đầy đủ 1..endOfMonth trừ 2 ngày nghỉ)
        for (int idx = 0; idx < employees.size(); idx++) {
            Employee emp = employees.get(idx);
            for (int day = 1; day <= prevMonth.lengthOfMonth(); day++) {
                LocalDate workDate = prevMonth.atDay(day);
                if (emp.getHireDate() != null && workDate.isBefore(emp.getHireDate())) continue;
                String status = "PRESENT";
                double units = 1.0;
                if (day % 14 == (idx % 5) + 1) {
                    status = "ABSENT";
                    units = 0.0;
                } else if (day % 11 == (idx % 4) + 2) {
                    status = "HALF_DAY";
                    units = 0.5;
                }
                jdbcTemplate.update(
                        "INSERT INTO attendances (employee_id, work_date, attendance_status, work_units, note, created_by) " +
                        "VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (employee_id, work_date) DO NOTHING",
                        emp.getId(), Date.valueOf(workDate), status, BigDecimal.valueOf(units),
                        "Chấm công chuẩn tháng " + prevMonth.getMonthValue(), adminName
                );
            }
        }

        // 2. Chấm công tháng hiện tại: CHỈ chấm từ ngày 1 đến ngày hôm nay (tuyệt đối không chấm tương lai)
        for (int idx = 0; idx < employees.size(); idx++) {
            Employee emp = employees.get(idx);
            for (int day = 1; day <= today.getDayOfMonth(); day++) {
                LocalDate workDate = currentMonth.atDay(day);
                if (emp.getHireDate() != null && workDate.isBefore(emp.getHireDate())) continue;
                String status = (day % 9 == idx + 1) ? "HALF_DAY" : "PRESENT";
                double units = "HALF_DAY".equals(status) ? 0.5 : 1.0;
                jdbcTemplate.update(
                        "INSERT INTO attendances (employee_id, work_date, attendance_status, work_units, note, created_by) " +
                        "VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (employee_id, work_date) DO NOTHING",
                        emp.getId(), Date.valueOf(workDate), status, BigDecimal.valueOf(units),
                        "Chấm công thực tế", adminName
                );
            }
        }

        // 3. Tạo kỳ lương tháng trước (FINALIZED) nếu chưa có
        Integer periodCount = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM payroll_periods WHERE year = ? AND month = ?",
                Integer.class, prevMonth.getYear(), prevMonth.getMonthValue()
        );
        if (periodCount != null && periodCount == 0) {
            OffsetDateTime finalizedAt = today.withDayOfMonth(1).atTime(10, 0).atZone(VN_ZONE).toOffsetDateTime();
            jdbcTemplate.update(
                    "INSERT INTO payroll_periods (year, month, standard_workdays, status, note, created_by, finalized_by, finalized_at) " +
                    "VALUES (?, ?, 26.00, 'FINALIZED', ?, ?, ?, ?)",
                    prevMonth.getYear(), prevMonth.getMonthValue(),
                    "Kỳ lương tháng " + prevMonth.getMonthValue() + "/" + prevMonth.getYear() + " đã chốt sổ",
                    adminName, adminName, Timestamp.from(finalizedAt.toInstant())
            );
            Long periodId = jdbcTemplate.queryForObject(
                    "SELECT id FROM payroll_periods WHERE year = ? AND month = ?",
                    Long.class, prevMonth.getYear(), prevMonth.getMonthValue()
            );
            if (periodId != null) {
                for (int i = 0; i < employees.size(); i++) {
                    Employee emp = employees.get(i);
                    BigDecimal actualUnits = jdbcTemplate.queryForObject(
                            "SELECT COALESCE(SUM(work_units), 0) FROM attendances WHERE employee_id = ? AND work_date BETWEEN ? AND ?",
                            BigDecimal.class, emp.getId(), Date.valueOf(prevMonth.atDay(1)), Date.valueOf(prevMonth.atEndOfMonth())
                    );
                    if (actualUnits == null) actualUnits = new BigDecimal("24.0");
                    BigDecimal allowance = new BigDecimal("500000.00");
                    BigDecimal deduction = (i == 4) ? new BigDecimal("150000.00") : BigDecimal.ZERO;

                    jdbcTemplate.update(
                            "INSERT INTO payroll_adjustments (employee_id, payroll_period_id, adjustment_type, name, amount, note, created_by) " +
                            "VALUES (?, ?, 'ALLOWANCE', 'Phụ cấp chuyên cần & ăn ca', ?, 'Chế độ công ty', ?)",
                            emp.getId(), periodId, allowance, adminName
                    );
                    if (deduction.compareTo(BigDecimal.ZERO) > 0) {
                        jdbcTemplate.update(
                                "INSERT INTO payroll_adjustments (employee_id, payroll_period_id, adjustment_type, name, amount, note, created_by) " +
                                "VALUES (?, ?, 'DEDUCTION', 'Khấu trừ đồng phục bổ sung', ?, 'Theo quy định kho', ?)",
                                emp.getId(), periodId, deduction, adminName
                        );
                    }

                    BigDecimal calcSalary = emp.getBaseSalary()
                            .multiply(actualUnits)
                            .divide(new BigDecimal("26"), 0, RoundingMode.HALF_UP);
                    BigDecimal netSalary = calcSalary.add(allowance).subtract(deduction);
                    String payStatus = (i < 4) ? "PAID" : "UNPAID";

                    jdbcTemplate.update(
                            "INSERT INTO payrolls (employee_id, payroll_period_id, employee_code_snapshot, employee_name_snapshot, " +
                            "base_salary_snapshot, standard_workdays_snapshot, actual_workdays_snapshot, calculated_salary, " +
                            "total_allowances, total_deductions, net_salary, payment_status, finalized_at) " +
                            "VALUES (?, ?, ?, ?, ?, 26.00, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT (employee_id, payroll_period_id) DO NOTHING",
                            emp.getId(), periodId, emp.getEmployeeCode(), emp.getFullName(),
                            emp.getBaseSalary(), actualUnits, calcSalary, allowance, deduction, netSalary,
                            payStatus, Timestamp.from(finalizedAt.toInstant())
                    );

                    if ("PAID".equals(payStatus)) {
                        Long payrollId = jdbcTemplate.queryForObject(
                                "SELECT id FROM payrolls WHERE employee_id = ? AND payroll_period_id = ?",
                                Long.class, emp.getId(), periodId
                        );
                        if (payrollId != null) {
                            jdbcTemplate.update(
                                    "INSERT INTO salary_payments (payroll_id, amount, payment_date, payment_method, note, recorded_by, recorded_at) " +
                                    "VALUES (?, ?, ?, 'BANK_TRANSFER', ?, ?, ?) ON CONFLICT (payroll_id) DO NOTHING",
                                    payrollId, netSalary, Date.valueOf(today.withDayOfMonth(1)),
                                    "Chi trả lương tháng " + prevMonth.getMonthValue(), adminName, Timestamp.from(finalizedAt.toInstant())
                            );
                        }
                    }
                }
            }
        }
    }

    private void seedInventoryReceiptsAndAdjustments(User adminUser) {
        Integer existingDemo = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM stock_receipts WHERE code LIKE 'PNK-DEMO-%'", Integer.class);
        if (existingDemo != null && existingDemo > 0) return;

        Long adminId = adminUser != null ? adminUser.getId() : null;
        String adminName = adminUser != null ? adminUser.getFullName() : "Quản Trị Viên";
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);

        insertDemoReceipt("PNK-DEMO-001", "NCC-0001", LocalDate.now(VN_ZONE).minusDays(18),
                now.minusDays(18), "PAID", new BigDecimal("19200000"), new BigDecimal("19200000"),
                "ING-TOM-SU", new BigDecimal("60.000"), new BigDecimal("320000.00"), adminId, adminName);

        insertDemoReceipt("PNK-DEMO-002", "NCC-0003", LocalDate.now(VN_ZONE).minusDays(11),
                now.minusDays(11), "PAID", new BigDecimal("17000000"), new BigDecimal("17000000"),
                "ING-BO-MY", new BigDecimal("50.000"), new BigDecimal("340000.00"), adminId, adminName);

        insertDemoReceipt("PNK-DEMO-003", "NCC-0004", LocalDate.now(VN_ZONE).minusDays(4),
                now.minusDays(4), "PARTIALLY_PAID", new BigDecimal("14400000"), new BigDecimal("8000000"),
                "ING-CUA-BIEN", new BigDecimal("30.000"), new BigDecimal("480000.00"), adminId, adminName);

        // 1 phiếu kiểm kê âm nhỏ để báo cáo P&L thể hiện rõ hạng mục hao hụt
        Integer adjExists = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM stock_adjustments WHERE code = 'DCK-DEMO-001'", Integer.class);
        if (adjExists != null && adjExists == 0) {
            Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE code = 'ING-RAU-CU-LAU'", Long.class);
            if (ingId != null) {
                OffsetDateTime adjTime = now.minusDays(5);
                BigDecimal ingAvgCost = jdbcTemplate.queryForObject(
                        "SELECT avg_unit_cost FROM ingredients WHERE id = ?", BigDecimal.class, ingId);
                jdbcTemplate.update(
                        "INSERT INTO stock_adjustments (code, ingredient_id, quantity_change, reason, adjustment_category, unit_cost_snapshot, approval_status, reviewed_by, reviewed_by_name, reviewed_at, created_by, created_by_name, created_at) " +
                        "VALUES ('DCK-DEMO-001', ?, -2.000, 'Xuất hủy rau củ dập nát trong quá trình bảo quản lạnh', 'MANUAL_CORRECTION', ?, 'APPROVED', ?, ?, ?, ?, ?, ?)",
                        ingId, ingAvgCost != null ? ingAvgCost : BigDecimal.ZERO, adminId, adminName, Timestamp.from(adjTime.toInstant()), adminId, adminName, Timestamp.from(adjTime.toInstant())
                );
            }
        }
    }

    private void insertDemoReceipt(
            String code, String supplierCode, LocalDate receiptDate, OffsetDateTime confirmedAt,
            String payStatus, BigDecimal totalAmount, BigDecimal amountPaid,
            String ingCode, BigDecimal qty, BigDecimal unitPrice,
            Long adminId, String adminName
    ) {
        Long supplierId = jdbcTemplate.queryForObject("SELECT id FROM suppliers WHERE code = ?", Long.class, supplierCode);
        Long ingId = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE code = ?", Long.class, ingCode);
        String unit = jdbcTemplate.queryForObject("SELECT unit FROM ingredients WHERE id = ?", String.class, ingId);
        if (supplierId == null || ingId == null) return;

        jdbcTemplate.update(
                "INSERT INTO stock_receipts (code, supplier_id, receipt_date, status, total_amount, amount_paid, payment_status, " +
                "last_paid_at, note, created_by, created_by_name, confirmed_at, confirmed_by, confirmed_by_name, created_at, updated_at) " +
                "VALUES (?, ?, ?, 'CONFIRMED', ?, ?, ?, ?, 'Phiếu nhập hàng chuẩn bị nguyên liệu yến tiệc', ?, ?, ?, ?, ?, ?, ?) " +
                "ON CONFLICT (code) DO NOTHING",
                code, supplierId, Date.valueOf(receiptDate), totalAmount, amountPaid, payStatus,
                amountPaid.compareTo(BigDecimal.ZERO) > 0 ? Timestamp.from(confirmedAt.toInstant()) : null,
                adminId, adminName, Timestamp.from(confirmedAt.toInstant()), adminId, adminName,
                Timestamp.from(confirmedAt.toInstant()), Timestamp.from(confirmedAt.toInstant())
        );

        Long receiptId = jdbcTemplate.queryForObject("SELECT id FROM stock_receipts WHERE code = ?", Long.class, code);
        if (receiptId == null) return;

        jdbcTemplate.update(
                "INSERT INTO stock_receipt_items (receipt_id, ingredient_id, line_no, unit, quantity, unit_price, line_total, created_at, updated_at) " +
                "VALUES (?, ?, 1, ?, ?, ?, ?, ?, ?) ON CONFLICT (receipt_id, ingredient_id) DO NOTHING",
                receiptId, ingId, unit != null ? unit : "kg", qty, unitPrice, totalAmount,
                Timestamp.from(confirmedAt.toInstant()), Timestamp.from(confirmedAt.toInstant())
        );

        if (amountPaid.compareTo(BigDecimal.ZERO) > 0) {
            jdbcTemplate.update(
                    "INSERT INTO supplier_payments (stock_receipt_id, supplier_id, amount, payment_date, payment_method, note, created_by, created_at) " +
                    "VALUES (?, ?, ?, ?, 'BANK_TRANSFER', ?, ?, ?)",
                    receiptId, supplierId, amountPaid, Date.valueOf(receiptDate), "Thanh toán phiếu nhập " + code,
                    adminId, Timestamp.from(confirmedAt.toInstant())
            );
        }

        BigDecimal qtyScaled = qty.setScale(3, RoundingMode.HALF_UP);
        BigDecimal stockBefore = new BigDecimal("90.000");
        BigDecimal stockAfter = stockBefore.add(qtyScaled);

        jdbcTemplate.update(
                "INSERT INTO stock_movements (ingredient_id, movement_type, quantity_change, stock_before, stock_after, unit_cost, " +
                "avg_cost_before, avg_cost_after, reference_type, reference_id, reference_code, performed_by, performed_by_name, note, created_at) " +
                "VALUES (?, 'IMPORT', ?, ?, ?, ?, ?, ?, 'STOCK_RECEIPT', ?, ?, ?, ?, 'Nhập kho từ nhà cung cấp', ?) " +
                "ON CONFLICT DO NOTHING",
                ingId, qtyScaled, stockBefore, stockAfter, unitPrice, unitPrice, unitPrice,
                receiptId, code, adminId, adminName, Timestamp.from(confirmedAt.toInstant())
        );
    }

    private void seedOrdersAndRevenue(User customerUser, User adminUser) {
        Integer existing = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM orders WHERE order_code LIKE 'DH-DEMO-%'", Integer.class);
        if (existing != null && existing > 0) return;
        if (customerUser == null) return;

        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);

        insertDemoOrder("DH-DEMO-001", customerUser, "Nguyễn Minh Khách", "0901000003", "user@banquethub.vn",
                now.minusDays(18).withHour(18).withMinute(0), 10, 100, "Sảnh Ngọc Lan - Tầng 2, Q.3, TP.HCM",
                "MN-001", "COMPLETED", now.minusDays(22), adminUser,
                new String[]{"DISH-001", "DISH-003", "DISH-004", "DISH-007", "DISH-009"});

        insertDemoOrder("DH-DEMO-002", customerUser, "Công ty Cổ phần Công nghệ Ánh Dương", "0908111222", "events@anhduong.vn",
                now.minusDays(10).withHour(18).withMinute(30), 15, 150, "Trung tâm Hội nghị White Palace, Phú Nhuận",
                "MN-002", "COMPLETED", now.minusDays(14), adminUser,
                new String[]{"DISH-002", "DISH-005", "DISH-006", "DISH-008", "DISH-009"});

        insertDemoOrder("DH-DEMO-003", customerUser, "Trần Hoàng Gia Bảo", "0909888777", "khachvip@banquethub.vn",
                now.minusDays(3).withHour(12).withMinute(0), 8, 80, "Biệt thự Thảo Điền, TP. Thủ Đức",
                "MN-004", "COMPLETED", now.minusDays(6), adminUser,
                new String[]{"DISH-011", "DISH-003", "DISH-012", "DISH-009", "DISH-016"});

        insertDemoOrder("DH-DEMO-004", customerUser, "Nguyễn Minh Khách", "0901000003", "user@banquethub.vn",
                now.plusDays(3).withHour(11).withMinute(30), 6, 60, "Nhà hàng BanquetHub Chi nhánh Quận 1",
                "MN-003", "PREPARING", now.minusDays(1), adminUser,
                new String[]{"DISH-001", "DISH-004", "DISH-006", "DISH-008", "DISH-010"});

        insertDemoOrder("DH-DEMO-005", customerUser, "Phạm Thanh Hằng", "0938222333", "hang.pham@gmail.com",
                now.plusDays(5).withHour(18).withMinute(0), 12, 120, "Khu đô thị Sala, TP. Thủ Đức",
                "MN-005", "PREPARING", now.minusHours(12), adminUser,
                new String[]{"DISH-001", "DISH-011", "DISH-013", "DISH-006", "DISH-015"});

        insertDemoOrder("DH-DEMO-006", customerUser, "Lê Quang Huy", "0977444555", "huy.le@company.vn",
                now.plusDays(6).withHour(18).withMinute(30), 8, 80, "Sảnh Hoàng Gia - BanquetHub Center",
                "MN-004", "PAID", now.minusHours(4), adminUser,
                new String[]{"DISH-011", "DISH-002", "DISH-003", "DISH-012", "DISH-016"});
    }

    private void insertDemoOrder(
            String orderCode, User user, String customerName, String phone, String email,
            OffsetDateTime eventTime, int tableCount, int guestCount, String location,
            String menuCode, String orderStatus, OffsetDateTime paidAt, User adminUser, String[] dishCodes
    ) {
        Long menuId = jdbcTemplate.queryForObject("SELECT id FROM menus WHERE code = ?", Long.class, menuCode);
        String menuName = jdbcTemplate.queryForObject("SELECT name FROM menus WHERE code = ?", String.class, menuCode);

        BigDecimal totalAmount = BigDecimal.ZERO;
        for (String dCode : dishCodes) {
            BigDecimal price = jdbcTemplate.queryForObject("SELECT price FROM dishes WHERE code = ?", BigDecimal.class, dCode);
            if (price != null) {
                totalAmount = totalAmount.add(price.multiply(BigDecimal.valueOf(tableCount)));
            }
        }

        OffsetDateTime createdAt = paidAt.minusMinutes(10);
        jdbcTemplate.update(
                "INSERT INTO orders (order_code, user_id, customer_name, customer_phone, customer_email, contact_name, contact_phone, " +
                "event_date_time, table_count, guest_count, event_location, menu_id, menu_name_snapshot, subtotal_amount, discount_amount, " +
                "total_amount, order_status, payment_status, paid_at, payment_expires_at, is_custom_items, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, 'PAID', ?, ?, FALSE, ?, ?) " +
                "ON CONFLICT (order_code) DO NOTHING",
                orderCode, user.getId(), customerName, phone, email, customerName, phone,
                Timestamp.from(eventTime.toInstant()), tableCount, guestCount, location,
                menuId, menuName, totalAmount, totalAmount, orderStatus,
                Timestamp.from(paidAt.toInstant()), Timestamp.from(createdAt.plusMinutes(15).toInstant()),
                Timestamp.from(createdAt.toInstant()), Timestamp.from(paidAt.toInstant())
        );

        Long orderId = jdbcTemplate.queryForObject("SELECT id FROM orders WHERE order_code = ?", Long.class, orderCode);
        if (orderId == null) return;

        for (String dCode : dishCodes) {
            Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE code = ?", Long.class, dCode);
            String dishName = jdbcTemplate.queryForObject("SELECT name FROM dishes WHERE code = ?", String.class, dCode);
            BigDecimal price = jdbcTemplate.queryForObject("SELECT price FROM dishes WHERE code = ?", BigDecimal.class, dCode);
            if (dishId == null || price == null) continue;
            BigDecimal lineTotal = price.multiply(BigDecimal.valueOf(tableCount));
            jdbcTemplate.update(
                    "INSERT INTO order_items (order_id, dish_id, dish_name_snapshot, unit_price_snapshot, quantity_per_table, total_quantity, line_total, created_at) " +
                    "VALUES (?, ?, ?, ?, 1, ?, ?, ?) ON CONFLICT (order_id, dish_id) DO NOTHING",
                    orderId, dishId, dishName, price, tableCount, lineTotal, Timestamp.from(createdAt.toInstant())
            );
        }

        // Giao dịch thanh toán thành công SePay
        jdbcTemplate.update(
                "INSERT INTO payment_transactions (order_id, provider, transaction_reference, provider_transaction_no, amount, currency, status, " +
                "payment_url, created_at, updated_at, paid_at, expires_at, query_count) " +
                "VALUES (?, 'SEPAY', ?, ?, ?, 'VND', 'SUCCESS', 'https://pay-sandbox.sepay.vn/v1/checkout/init', ?, ?, ?, ?, 1) " +
                "ON CONFLICT (transaction_reference) DO NOTHING",
                orderId, "SEPAY-" + orderCode, "FT" + orderId + "8899", totalAmount,
                Timestamp.from(createdAt.toInstant()), Timestamp.from(paidAt.toInstant()),
                Timestamp.from(paidAt.toInstant()), Timestamp.from(createdAt.plusMinutes(15).toInstant())
        );

        // Ghi nhận tiêu hao nguyên liệu (COGS) để báo cáo Lợi nhuận chính xác
        List<Long> ingIds = jdbcTemplate.queryForList(
                "SELECT DISTINCT ri.ingredient_id FROM recipe_items ri " +
                "JOIN dishes d ON d.id = ri.dish_id " +
                "JOIN order_items oi ON oi.dish_id = d.id WHERE oi.order_id = ?",
                Long.class, orderId
        );
        for (Long ingId : ingIds) {
            BigDecimal qtyUsed = jdbcTemplate.queryForObject(
                    "SELECT COALESCE(SUM(ri.quantity * oi.total_quantity), 0) FROM recipe_items ri " +
                    "JOIN order_items oi ON oi.dish_id = ri.dish_id WHERE oi.order_id = ? AND ri.ingredient_id = ?",
                    BigDecimal.class, orderId, ingId
            );
            BigDecimal unitCost = jdbcTemplate.queryForObject(
                    "SELECT avg_unit_cost FROM ingredients WHERE id = ?", BigDecimal.class, ingId);
            if (qtyUsed != null && qtyUsed.compareTo(BigDecimal.ZERO) > 0 && unitCost != null) {
                BigDecimal qtyScaled = qtyUsed.setScale(3, RoundingMode.HALF_UP);
                BigDecimal negQty = qtyScaled.negate();
                BigDecimal stockAfter = new BigDecimal("120.000");
                BigDecimal stockBefore = stockAfter.add(qtyScaled);
                BigDecimal totalCost = qtyScaled.multiply(unitCost);
                jdbcTemplate.update(
                        "INSERT INTO order_ingredient_consumptions (order_id, ingredient_id, quantity_used, unit_cost_snapshot, total_cost, recorded_at) " +
                        "VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (order_id, ingredient_id) DO NOTHING",
                        orderId, ingId, qtyScaled, unitCost, totalCost, Timestamp.from(paidAt.toInstant())
                );
                jdbcTemplate.update(
                        "INSERT INTO stock_movements (ingredient_id, movement_type, quantity_change, stock_before, stock_after, unit_cost, " +
                        "avg_cost_before, avg_cost_after, reference_type, reference_id, reference_code, performed_by, performed_by_name, note, created_at) " +
                        "VALUES (?, 'EXPORT', ?, ?, ?, ?, ?, ?, 'ORDER', ?, ?, ?, ?, ?, ?) " +
                        "ON CONFLICT DO NOTHING",
                        ingId, negQty, stockBefore, stockAfter, unitCost, unitCost, unitCost,
                        orderId, orderCode, adminUser != null ? adminUser.getId() : null,
                        adminUser != null ? adminUser.getFullName() : "Hệ thống",
                        "Xuất kho nguyên liệu đơn " + orderCode, Timestamp.from(paidAt.toInstant())
                );
            }
        }

        // Lịch sử trạng thái đơn
        jdbcTemplate.update(
                "INSERT INTO order_status_histories (order_id, from_status, to_status, changed_by_name, reason, created_at) " +
                "VALUES (?, 'PENDING_PAYMENT', 'PAID', 'SePay IPN', 'Thanh toán thành công qua chuyển khoản QR', ?)",
                orderId, Timestamp.from(paidAt.toInstant())
        );
        if ("PREPARING".equals(orderStatus) || "COMPLETED".equals(orderStatus)) {
            jdbcTemplate.update(
                    "INSERT INTO order_status_histories (order_id, from_status, to_status, changed_by_name, reason, created_at) " +
                    "VALUES (?, 'PAID', 'PREPARING', 'Điều Phối Viên Tiệc', 'Bếp tiếp nhận và chuẩn bị nguyên liệu', ?)",
                    orderId, Timestamp.from(paidAt.plusHours(1).toInstant())
            );
        }
        if ("COMPLETED".equals(orderStatus)) {
            jdbcTemplate.update(
                    "INSERT INTO order_status_histories (order_id, from_status, to_status, changed_by_name, reason, created_at) " +
                    "VALUES (?, 'PREPARING', 'COMPLETED', 'Điều Phối Viên Tiệc', 'Hoàn thành phục vụ buổi tiệc chu đáo', ?)",
                    orderId, Timestamp.from(eventTime.plusHours(4).toInstant())
            );
        }
    }

    private void seedOperatingExpenses(User adminUser) {
        Integer existing = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM operating_expenses WHERE expense_code LIKE 'EXP-DEMO-%'", Integer.class);
        if (existing != null && existing > 0) return;

        Long adminId = adminUser != null ? adminUser.getId() : null;
        LocalDate today = LocalDate.now(VN_ZONE);
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);

        insertExpense("EXP-DEMO-001", "Thuê mặt bằng bếp trung tâm & sảnh tiệc", "RENT",
                new BigDecimal("18000000"), today.minusDays(15), "PAID", now.minusDays(15), adminId);
        insertExpense("EXP-DEMO-002", "Tiền điện, nước & gas công nghiệp", "UTILITIES",
                new BigDecimal("4200000"), today.minusDays(8), "PAID", now.minusDays(8), adminId);
        insertExpense("EXP-DEMO-003", "Chi phí quảng cáo truyền thông tiệc cưới", "MARKETING",
                new BigDecimal("3500000"), today.minusDays(6), "PAID", now.minusDays(6), adminId);
        insertExpense("EXP-DEMO-004", "Vật tư vệ sinh & khử khuẩn dụng cụ tiệc", "CLEANING",
                new BigDecimal("1250000"), today.minusDays(3), "PAID", now.minusDays(3), adminId);
        insertExpense("EXP-DEMO-005", "Chi phí vận chuyển dụng cụ sự kiện ngoài trời", "OTHER",
                new BigDecimal("1800000"), today.minusDays(1), "UNPAID", null, adminId);
    }

    private void insertExpense(String code, String name, String category, BigDecimal amount,
                               LocalDate incurredDate, String payStatus, OffsetDateTime paidAt, Long adminId) {
        jdbcTemplate.update(
                "INSERT INTO operating_expenses (expense_code, name, category, amount, incurred_date, payment_status, paid_at, note, created_by) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, 'Chi phí vận hành thực tế', ?) ON CONFLICT (expense_code) DO NOTHING",
                code, name, category, amount, Date.valueOf(incurredDate), payStatus,
                paidAt != null ? Timestamp.from(paidAt.toInstant()) : null, adminId
        );
    }

    private void seedCustomerSavedMenus(User customerUser) {
        if (customerUser == null) return;
        Integer count = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM customer_saved_menus WHERE user_id = ?", Integer.class, customerUser.getId());
        if (count != null && count > 0) return;

        jdbcTemplate.update(
                "INSERT INTO customer_saved_menus (user_id, name, note, default_table_count, default_guest_count, source) " +
                "VALUES (?, 'Tiệc Sinh Nhật Gia Đình Ấm Cúng', 'Ưu tiên món dễ ăn cho người lớn tuổi và trẻ nhỏ', 5, 50, 'MANUAL')",
                customerUser.getId()
        );
        Long m1 = jdbcTemplate.queryForObject(
                "SELECT id FROM customer_saved_menus WHERE user_id = ? ORDER BY id DESC LIMIT 1", Long.class, customerUser.getId());
        if (m1 != null) {
            insertSavedItem(m1, "DISH-001", 1, 1);
            insertSavedItem(m1, "DISH-003", 1, 2);
            insertSavedItem(m1, "DISH-007", 1, 3);
            insertSavedItem(m1, "DISH-015", 1, 4);
            insertSavedItem(m1, "DISH-016", 1, 5);
        }

        jdbcTemplate.update(
                "INSERT INTO customer_saved_menus (user_id, name, note, default_table_count, default_guest_count, source) " +
                "VALUES (?, 'Thực đơn Hải Sản Đãi Khách VIP (Gợi ý AI)', 'Gợi ý theo ngân sách 2.2 triệu/bàn, không dùng thịt heo', 8, 80, 'AI_RECOMMENDATION')",
                customerUser.getId()
        );
        Long m2 = jdbcTemplate.queryForObject(
                "SELECT id FROM customer_saved_menus WHERE user_id = ? ORDER BY id DESC LIMIT 1", Long.class, customerUser.getId());
        if (m2 != null) {
            insertSavedItem(m2, "DISH-011", 1, 1);
            insertSavedItem(m2, "DISH-002", 1, 2);
            insertSavedItem(m2, "DISH-012", 1, 3);
            insertSavedItem(m2, "DISH-004", 1, 4);
            insertSavedItem(m2, "DISH-009", 1, 5);
            insertSavedItem(m2, "DISH-010", 1, 6);
        }
    }

    private void insertSavedItem(Long savedMenuId, String dishCode, int qty, int order) {
        Long dishId = jdbcTemplate.queryForObject("SELECT id FROM dishes WHERE code = ?", Long.class, dishCode);
        if (dishId != null) {
            jdbcTemplate.update(
                    "INSERT INTO customer_saved_menu_items (saved_menu_id, dish_id, quantity_per_table, display_order) " +
                    "VALUES (?, ?, ?, ?) ON CONFLICT (saved_menu_id, dish_id) DO NOTHING",
                    savedMenuId, dishId, qty, order
            );
        }
    }

    private void seedStockExportRequests(User adminUser, User employeeUser) {
        Integer existing = jdbcTemplate.queryForObject(
                "SELECT COUNT(*) FROM stock_export_requests WHERE code LIKE 'PXK-DEMO-%'", Integer.class);
        if (existing != null && existing > 0) return;

        Long ing1 = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE code = 'ING-TOM-SU'", Long.class);
        Long ing2 = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE code = 'ING-GA-TA'", Long.class);
        Long ing3 = jdbcTemplate.queryForObject("SELECT id FROM ingredients WHERE code = 'ING-BO-MY'", Long.class);
        if (ing1 == null || ing2 == null || ing3 == null) return;

        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        Long adminId = adminUser != null ? adminUser.getId() : null;
        String adminName = adminUser != null ? adminUser.getFullName() : "Quản Trị Viên";
        Long empId = employeeUser != null ? employeeUser.getId() : null;
        String empName = employeeUser != null ? employeeUser.getFullName() : "Điều Phối Viên Tiệc";

        // 1. PXK-DEMO-001: Đã xuất 2 đợt & NV xác nhận đủ
        jdbcTemplate.update(
                "INSERT INTO stock_export_requests (code, recipient_user_id, recipient_name, recipient_role, purpose, needed_at, " +
                "status, export_batch_count, admin_fulfillment_note, requested_by, requested_by_name, completed_by, completed_by_name, completed_at, " +
                "employee_confirmed_status, employee_confirm_note, employee_confirmed_by, employee_confirmed_by_name, employee_confirmed_at) " +
                "VALUES ('PXK-DEMO-001', ?, ?, 'Bếp trưởng & Điều phối tiệc', 'Xuất nguyên liệu sơ chế tiệc 10 bàn sảnh Ngọc Lan', ?, " +
                "'CONFIRMED_FULL', 2, 'Đã bàn giao đủ 2 đợt trước giờ nấu', ?, ?, ?, ?, ?, 'CONFIRMED_FULL', 'Đã kiểm đếm đủ số lượng và chất lượng tươi sống', ?, ?, ?) " +
                "ON CONFLICT (code) DO NOTHING",
                empId, empName, Timestamp.from(now.minusDays(2).toInstant()),
                empId, empName, adminId, adminName, Timestamp.from(now.minusDays(2).plusHours(2).toInstant()),
                empId, empName, Timestamp.from(now.minusDays(2).plusHours(3).toInstant())
        );
        Long r1 = jdbcTemplate.queryForObject("SELECT id FROM stock_export_requests WHERE code = 'PXK-DEMO-001'", Long.class);
        if (r1 != null) {
            jdbcTemplate.update("INSERT INTO stock_export_request_items (request_id, ingredient_id, unit, requested_quantity, issued_quantity, note) VALUES (?, ?, 'kg', 12.000, 12.000, 'Tôm sú tươi loại 1') ON CONFLICT DO NOTHING", r1, ing1);
            jdbcTemplate.update("INSERT INTO stock_export_request_items (request_id, ingredient_id, unit, requested_quantity, issued_quantity, note) VALUES (?, ?, 'kg', 10.000, 10.000, 'Gà ta làm sạch') ON CONFLICT DO NOTHING", r1, ing2);
            jdbcTemplate.update("INSERT INTO stock_export_batches (request_id, batch_no, handed_over_to, note, issued_by, issued_by_name, issued_at) VALUES (?, 1, ?, 'Đợt 1: Xuất trước tôm sú sơ chế buổi sáng', ?, ?, ?) ON CONFLICT DO NOTHING", r1, empName, adminId, adminName, Timestamp.from(now.minusDays(2).plusHours(1).toInstant()));
            jdbcTemplate.update("INSERT INTO stock_export_batches (request_id, batch_no, handed_over_to, note, issued_by, issued_by_name, issued_at) VALUES (?, 2, ?, 'Đợt 2: Xuất gà ta trước giờ lên món', ?, ?, ?) ON CONFLICT DO NOTHING", r1, empName, adminId, adminName, Timestamp.from(now.minusDays(2).plusHours(2).toInstant()));
        }

        // 2. PXK-DEMO-002: Xuất thiếu (ISSUED_SHORT) chờ nhân viên xác nhận
        jdbcTemplate.update(
                "INSERT INTO stock_export_requests (code, recipient_user_id, recipient_name, recipient_role, purpose, needed_at, " +
                "status, export_batch_count, admin_fulfillment_note, shortage_reason, requested_by, requested_by_name, completed_by, completed_by_name, completed_at) " +
                "VALUES ('PXK-DEMO-002', ?, ?, 'Bếp nóng', 'Xuất thịt bò & tôm chuẩn bị tiệc doanh nghiệp', ?, " +
                "'ISSUED_SHORT', 1, 'Đã xuất phần tồn kho đạt chuẩn', 'Kho bò Mỹ chỉ còn 8kg đạt chuẩn, thiếu 2kg chờ NCC giao bổ sung chiều nay', ?, ?, ?, ?, ?) " +
                "ON CONFLICT (code) DO NOTHING",
                empId, empName, Timestamp.from(now.plusHours(4).toInstant()),
                empId, empName, adminId, adminName, Timestamp.from(now.minusHours(1).toInstant())
        );
        Long r2 = jdbcTemplate.queryForObject("SELECT id FROM stock_export_requests WHERE code = 'PXK-DEMO-002'", Long.class);
        if (r2 != null) {
            jdbcTemplate.update("INSERT INTO stock_export_request_items (request_id, ingredient_id, unit, requested_quantity, issued_quantity, note) VALUES (?, ?, 'kg', 10.000, 8.000, 'Thiếu 2kg') ON CONFLICT DO NOTHING", r2, ing3);
            jdbcTemplate.update("INSERT INTO stock_export_batches (request_id, batch_no, handed_over_to, note, issued_by, issued_by_name, issued_at) VALUES (?, 1, ?, 'Xuất đợt 1 toàn bộ 8kg đạt chuẩn', ?, ?, ?) ON CONFLICT DO NOTHING", r2, empName, adminId, adminName, Timestamp.from(now.minusHours(1).toInstant()));
        }

        // 3. PXK-DEMO-003: Chờ xuất kho (PENDING)
        jdbcTemplate.update(
                "INSERT INTO stock_export_requests (code, recipient_user_id, recipient_name, recipient_role, purpose, needed_at, " +
                "status, export_batch_count, requested_by, requested_by_name) " +
                "VALUES ('PXK-DEMO-003', ?, ?, 'Bếp phó chế biến', 'Đề nghị xuất nguyên liệu chuẩn bị tiệc gia đình ngày mai', ?, " +
                "'PENDING', 0, ?, ?) ON CONFLICT (code) DO NOTHING",
                empId, empName, Timestamp.from(now.plusDays(1).withHour(8).withMinute(0).toInstant()),
                empId, empName
        );
        Long r3 = jdbcTemplate.queryForObject("SELECT id FROM stock_export_requests WHERE code = 'PXK-DEMO-003'", Long.class);
        if (r3 != null) {
            jdbcTemplate.update("INSERT INTO stock_export_request_items (request_id, ingredient_id, unit, requested_quantity, issued_quantity, note) VALUES (?, ?, 'kg', 6.000, 0.000, 'Sơ chế lúc 8h sáng') ON CONFLICT DO NOTHING", r3, ing1);
            jdbcTemplate.update("INSERT INTO stock_export_request_items (request_id, ingredient_id, unit, requested_quantity, issued_quantity, note) VALUES (?, ?, 'kg', 5.000, 0.000, NULL) ON CONFLICT DO NOTHING", r3, ing2);
        }
    }
}
