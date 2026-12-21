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
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.io.IOException;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.stream.Stream;

@Component
public class DemoDataInitializer implements ApplicationRunner {

    private static final Logger log = LoggerFactory.getLogger(DemoDataInitializer.class);

    private final UserRepository userRepository;
    private final EmployeeRepository employeeRepository;
    private final PasswordEncoder passwordEncoder;
    private final boolean seedEnabled;
    private final boolean testAccountsEnabled;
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
            @Value("${app.seed.enabled:true}") boolean seedEnabled,
            @Value("${app.seed.test-accounts-enabled:false}") boolean testAccountsEnabled,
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
        this.seedEnabled = seedEnabled;
        this.testAccountsEnabled = testAccountsEnabled;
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
        syncSeedUploadsIfNeeded();

        if (!seedEnabled) {
            log.info("Bỏ qua khởi tạo tài khoản mặc định vì app.seed.enabled=false.");
            return;
        }

        // Bảo toàn nguyên trạng tài khoản quản trị viên nếu đã tồn tại trong CSDL (không cập nhật bất kỳ trường nào).
        ensureAdminAccountPreserved("Quản Trị Viên BanquetHub", adminEmail, adminPassword, "0901000001");

        // Chỉ khởi tạo tài khoản phục vụ JUnit test khi cấu hình app.seed.test-accounts-enabled=true (mặc định false trên production/Docker).
        if (testAccountsEnabled) {
            User empUser = ensureTestUserExists("Điều Phối Viên Tiệc", employeeEmail, employeePassword, "0901000002", Role.ROLE_EMPLOYEE);
            ensureTestUserExists("Nguyễn Minh Khách", userEmail, userPassword, "0901000003", Role.ROLE_USER);
            ensureTestUserExists("Trần Hoàng Gia Bảo", "khachvip@banquethub.vn", "User@123", "0909888777", Role.ROLE_USER);
            if (empUser != null && !employeeRepository.existsByEmployeeCode("EMP-TEST-001")) {
                Employee emp = new Employee();
                emp.setEmployeeCode("EMP-TEST-001");
                emp.setUser(empUser);
                emp.setFullName(empUser.getFullName());
                emp.setPhone("0901000002");
                emp.setEmail(empUser.getEmail());
                emp.setPosition("Điều phối tiệc");
                emp.setHireDate(LocalDate.of(2022, 1, 15));
                emp.setBaseSalary(new BigDecimal("12000000.00"));
                emp.setStatus(EmployeeStatus.ACTIVE);
                employeeRepository.save(emp);
            }
        }
    }

    private void ensureAdminAccountPreserved(String fullName, String email, String rawPassword, String phone) {
        String normalizedEmail = email.trim().toLowerCase();
        if (userRepository.findByEmailIgnoreCase(normalizedEmail).isPresent()) {
            return;
        }
        User user = new User();
        user.setFullName(fullName);
        user.setEmail(normalizedEmail);
        user.setPasswordHash(passwordEncoder.encode(rawPassword));
        user.setPhone(phone);
        user.setRole(Role.ROLE_ADMIN);
        user.setActive(true);
        user.setEmailVerified(true);
        userRepository.save(user);
        log.info("Đã khởi tạo tài khoản quản trị mặc định: {}", normalizedEmail);
    }

    private User ensureTestUserExists(String fullName, String email, String rawPassword, String phone, Role role) {
        String normalizedEmail = email.trim().toLowerCase();
        return userRepository.findByEmailIgnoreCase(normalizedEmail).orElseGet(() -> {
            User user = new User();
            user.setFullName(fullName);
            user.setEmail(normalizedEmail);
            user.setPasswordHash(passwordEncoder.encode(rawPassword));
            user.setPhone(phone);
            user.setRole(role);
            user.setActive(true);
            user.setEmailVerified(true);
            return userRepository.save(user);
        });
    }

    private void syncSeedUploadsIfNeeded() {
        Path seedRoot = Paths.get("seed-uploads");
        if (!Files.isDirectory(seedRoot)) {
            return;
        }
        Path targetRoot = Paths.get("uploads");
        int copied = 0;
        try (Stream<Path> walk = Files.walk(seedRoot)) {
            for (Path source : (Iterable<Path>) walk::iterator) {
                if (!Files.isRegularFile(source)) {
                    continue;
                }
                Path relative = seedRoot.relativize(source);
                Path destination = targetRoot.resolve(relative);
                if (!Files.exists(destination)) {
                    Files.createDirectories(destination.getParent());
                    Files.copy(source, destination, StandardCopyOption.REPLACE_EXISTING);
                    copied++;
                }
            }
            if (copied > 0) {
                log.info("Đã đồng bộ {} tệp ảnh món ăn & chứng từ từ seed-uploads sang uploads.", copied);
            }
        } catch (IOException ex) {
            log.warn("Không thể đồng bộ thư mục ảnh seed-uploads: {}", ex.getMessage());
        }
    }
}
