package com.banquethub.modules.vouchers.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.vouchers.dto.CreateVoucherRequest;
import com.banquethub.modules.vouchers.dto.CustomerVoucherDto;
import com.banquethub.modules.vouchers.dto.CustomerVoucherUsageDto;
import com.banquethub.modules.vouchers.dto.UpdateVoucherRequest;
import com.banquethub.modules.vouchers.dto.VoucherDto;
import com.banquethub.modules.vouchers.dto.VoucherValidationResponse;
import com.banquethub.modules.vouchers.entity.DiscountType;
import com.banquethub.modules.vouchers.entity.Voucher;
import com.banquethub.modules.vouchers.entity.VoucherUsage;
import com.banquethub.modules.vouchers.repository.VoucherRepository;
import com.banquethub.modules.vouchers.repository.VoucherUsageRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.text.DecimalFormat;
import java.time.OffsetDateTime;
import java.util.List;

@Service
public class VoucherService {

    private static final Logger log = LoggerFactory.getLogger(VoucherService.class);

    private final VoucherRepository voucherRepository;
    private final VoucherUsageRepository voucherUsageRepository;
    private final DecimalFormat currencyFormatter = new DecimalFormat("#,###");

    public VoucherService(VoucherRepository voucherRepository, VoucherUsageRepository voucherUsageRepository) {
        this.voucherRepository = voucherRepository;
        this.voucherUsageRepository = voucherUsageRepository;
    }

    @Transactional(readOnly = true)
    public VoucherValidationResponse validateAndCalculate(String code, BigDecimal orderAmount, Long userId) {
        if (code == null || code.trim().isEmpty()) {
            return VoucherValidationResponse.invalid("Vui lòng nhập mã giảm giá");
        }
        if (orderAmount == null || orderAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return VoucherValidationResponse.invalid("Giá trị đơn tiệc phải lớn hơn 0");
        }

        String cleanCode = code.trim().toUpperCase();
        Voucher voucher = voucherRepository.findByCodeIgnoreCase(cleanCode)
                .orElse(null);

        if (voucher == null) {
            return VoucherValidationResponse.invalid("Mã giảm giá không tồn tại hoặc đã bị vô hiệu hóa");
        }

        if (Boolean.FALSE.equals(voucher.getIsActive())) {
            return VoucherValidationResponse.invalid("Mã giảm giá hiện đang tạm dừng áp dụng");
        }

        OffsetDateTime now = OffsetDateTime.now();
        if (voucher.getStartDate() != null && now.isBefore(voucher.getStartDate())) {
            return VoucherValidationResponse.invalid("Mã giảm giá chưa đến thời gian áp dụng");
        }

        if (voucher.getEndDate() != null && now.isAfter(voucher.getEndDate())) {
            return VoucherValidationResponse.invalid("Mã giảm giá đã hết hạn sử dụng");
        }

        if (voucher.getUsageLimit() != null && voucher.getUsedCount() >= voucher.getUsageLimit()) {
            return VoucherValidationResponse.invalid("Mã giảm giá đã hết lượt sử dụng trên toàn hệ thống");
        }

        if (voucher.getMinOrderAmount() != null && orderAmount.compareTo(voucher.getMinOrderAmount()) < 0) {
            return VoucherValidationResponse.invalid(String.format(
                    "Đơn tiệc chưa đạt giá trị tối thiểu (Yêu cầu đơn từ %s ₫)",
                    currencyFormatter.format(voucher.getMinOrderAmount())
            ));
        }

        if (userId != null && voucher.getLimitPerUser() != null && voucher.getLimitPerUser() > 0) {
            long usedByUser = voucherUsageRepository.countByVoucherIdAndUserId(voucher.getId(), userId);
            if (usedByUser >= voucher.getLimitPerUser()) {
                return VoucherValidationResponse.invalid("Tài khoản của bạn đã sử dụng hết lượt cho mã giảm giá này");
            }
        }

        BigDecimal discount = computeDiscount(voucher, orderAmount);
        if (discount.compareTo(BigDecimal.ZERO) <= 0) {
            return VoucherValidationResponse.invalid("Giá trị đơn tiệc chưa đủ để áp dụng giảm giá (mức thanh toán tối thiểu là 1.000 ₫)");
        }
        BigDecimal finalAmount = orderAmount.subtract(discount).setScale(0, RoundingMode.FLOOR);
        return VoucherValidationResponse.success(voucher.getCode(), voucher.getName(), discount, finalAmount);
    }

    private BigDecimal computeDiscount(Voucher voucher, BigDecimal orderAmount) {
        if (orderAmount == null || orderAmount.compareTo(BigDecimal.ZERO) <= 0) {
            return BigDecimal.ZERO;
        }
        BigDecimal discount = BigDecimal.ZERO;
        if (voucher.getDiscountType() == DiscountType.FIXED) {
            discount = voucher.getDiscountValue();
        } else if (voucher.getDiscountType() == DiscountType.PERCENTAGE) {
            discount = orderAmount.multiply(voucher.getDiscountValue())
                    .divide(BigDecimal.valueOf(100), 0, RoundingMode.FLOOR);
            if (voucher.getMaxDiscountAmount() != null
                    && voucher.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) > 0
                    && discount.compareTo(voucher.getMaxDiscountAmount()) > 0) {
                discount = voucher.getMaxDiscountAmount();
            }
        }
        discount = discount.setScale(0, RoundingMode.FLOOR);
        BigDecimal minPayable = BigDecimal.valueOf(1000);
        BigDecimal maxAllowedDiscount = orderAmount.compareTo(minPayable) > 0
                ? orderAmount.subtract(minPayable).setScale(0, RoundingMode.FLOOR)
                : BigDecimal.ZERO;
        if (discount.compareTo(maxAllowedDiscount) > 0) {
            discount = maxAllowedDiscount;
        }
        return discount;
    }

    @Transactional(readOnly = true)
    public List<CustomerVoucherDto> getAvailableVouchersForCustomer(Long userId, BigDecimal orderAmount) {
        OffsetDateTime now = OffsetDateTime.now();
        List<Voucher> activeVouchers = voucherRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .filter(v -> Boolean.TRUE.equals(v.getIsActive()))
                .filter(v -> v.getStartDate() == null || !now.isBefore(v.getStartDate()))
                .filter(v -> v.getEndDate() == null || !now.isAfter(v.getEndDate()))
                .toList();

        List<CustomerVoucherDto> result = new java.util.ArrayList<>();
        for (Voucher v : activeVouchers) {
            CustomerVoucherDto dto = new CustomerVoucherDto();
            dto.setId(v.getId());
            dto.setCode(v.getCode());
            dto.setName(v.getName());
            dto.setDescription(v.getDescription());
            dto.setDiscountType(v.getDiscountType());
            dto.setDiscountValue(v.getDiscountValue());
            dto.setMaxDiscountAmount(v.getMaxDiscountAmount());
            dto.setMinOrderAmount(v.getMinOrderAmount());
            dto.setStartDate(v.getStartDate());
            dto.setEndDate(v.getEndDate());
            dto.setUsageLimit(v.getUsageLimit());
            dto.setUsedCount(v.getUsedCount());
            dto.setLimitPerUser(v.getLimitPerUser());

            Integer remainingGlobal = v.getUsageLimit() != null
                    ? Math.max(0, v.getUsageLimit() - (v.getUsedCount() != null ? v.getUsedCount() : 0))
                    : null;
            dto.setRemainingGlobalQuota(remainingGlobal);

            long usedByUser = (userId != null)
                    ? voucherUsageRepository.countByVoucherIdAndUserId(v.getId(), userId)
                    : 0L;
            dto.setUsedByCurrentUser(usedByUser);

            Integer remainingUser = (v.getLimitPerUser() != null && v.getLimitPerUser() > 0)
                    ? Math.max(0, v.getLimitPerUser() - (int) usedByUser)
                    : null;
            dto.setRemainingForCurrentUser(remainingUser);

            String reason = null;
            if (remainingGlobal != null && remainingGlobal <= 0) {
                reason = "Đã hết lượt sử dụng trên toàn hệ thống";
            } else if (remainingUser != null && remainingUser <= 0) {
                reason = "Bạn đã dùng hết lượt ưu đãi của mã này";
            } else if (orderAmount != null && v.getMinOrderAmount() != null && orderAmount.compareTo(v.getMinOrderAmount()) < 0) {
                reason = String.format("Áp dụng cho đơn từ %s ₫", currencyFormatter.format(v.getMinOrderAmount()));
            }

            boolean usable = reason == null;
            dto.setUsable(usable);
            dto.setIneligibleReason(reason);
            if (usable && orderAmount != null && orderAmount.compareTo(BigDecimal.ZERO) > 0) {
                dto.setEstimatedDiscount(computeDiscount(v, orderAmount));
            } else {
                dto.setEstimatedDiscount(BigDecimal.ZERO);
            }
            result.add(dto);
        }

        result.sort((a, b) -> {
            int cmpUsable = Boolean.compare(b.isUsable(), a.isUsable());
            if (cmpUsable != 0) return cmpUsable;
            return b.getEstimatedDiscount().compareTo(a.getEstimatedDiscount());
        });
        return result;
    }

    @Transactional(readOnly = true)
    public List<CustomerVoucherUsageDto> getCustomerVoucherUsages(Long userId) {
        return voucherUsageRepository.findByUserIdOrderByUsedAtDesc(userId).stream()
                .map(u -> {
                    CustomerVoucherUsageDto dto = new CustomerVoucherUsageDto();
                    dto.setId(u.getId());
                    dto.setVoucherCode(u.getVoucher().getCode());
                    dto.setVoucherName(u.getVoucher().getName());
                    dto.setOrderId(u.getOrder().getId());
                    dto.setOrderCode(u.getOrder().getOrderCode());
                    dto.setOrderStatus(u.getOrder().getOrderStatus().name());
                    dto.setOrderTotalAmount(u.getOrder().getTotalAmount());
                    dto.setDiscountAmount(u.getDiscountAmount());
                    dto.setUsedAt(u.getUsedAt());
                    return dto;
                })
                .toList();
    }

    @Transactional
    public void recordVoucherUsage(String code, User user, Order order, BigDecimal discountAmount) {
        if (code == null || code.trim().isEmpty()) return;

        // Khóa bi quan Voucher để chống race condition vượt usageLimit hoặc đổi trạng thái khi nhiều đơn cùng đặt đồng thời
        Voucher voucher = voucherRepository.findByCodeIgnoreCaseForUpdate(code.trim().toUpperCase())
                .orElseThrow(() -> new BusinessValidationException("Mã giảm giá '" + code.trim().toUpperCase() + "' không tồn tại hoặc đã bị xóa."));

        if (Boolean.FALSE.equals(voucher.getIsActive())) {
            throw new BusinessValidationException("Mã giảm giá '" + voucher.getCode() + "' hiện đang tạm dừng áp dụng.");
        }
        OffsetDateTime now = OffsetDateTime.now();
        if (voucher.getStartDate() != null && now.isBefore(voucher.getStartDate())) {
            throw new BusinessValidationException("Mã giảm giá '" + voucher.getCode() + "' chưa đến thời gian áp dụng.");
        }
        if (voucher.getEndDate() != null && now.isAfter(voucher.getEndDate())) {
            throw new BusinessValidationException("Mã giảm giá '" + voucher.getCode() + "' đã hết hạn sử dụng.");
        }
        if (order != null && order.getSubtotalAmount() != null && voucher.getMinOrderAmount() != null
                && order.getSubtotalAmount().compareTo(voucher.getMinOrderAmount()) < 0) {
            throw new BusinessValidationException("Đơn tiệc chưa đạt giá trị tối thiểu để áp dụng mã '" + voucher.getCode() + "'.");
        }

        if (voucher.getUsageLimit() != null && voucher.getUsedCount() >= voucher.getUsageLimit()) {
            throw new BusinessValidationException("Mã giảm giá '" + voucher.getCode() + "' đã hết lượt sử dụng trên toàn hệ thống.");
        }

        if (user != null && voucher.getLimitPerUser() != null && voucher.getLimitPerUser() > 0) {
            long usedByUser = voucherUsageRepository.countByVoucherIdAndUserId(voucher.getId(), user.getId());
            if (usedByUser >= voucher.getLimitPerUser()) {
                throw new BusinessValidationException("Tài khoản của bạn đã sử dụng hết lượt cho mã giảm giá '" + voucher.getCode() + "'.");
            }
        }

        VoucherUsage usage = new VoucherUsage();
        usage.setVoucher(voucher);
        usage.setUser(user);
        usage.setOrder(order);
        usage.setDiscountAmount(discountAmount != null ? discountAmount.setScale(0, RoundingMode.FLOOR) : BigDecimal.ZERO);
        voucherUsageRepository.save(usage);

        voucher.setUsedCount(voucher.getUsedCount() + 1);
        voucherRepository.save(voucher);
        log.info("Đã ghi nhận sử dụng voucher [{}] cho đơn hàng #{} (Lượt {}/{})",
                voucher.getCode(), order.getId(), voucher.getUsedCount(), voucher.getUsageLimit());
    }

    @Transactional
    public void rollbackVoucherUsage(Order order) {
        if (order == null || order.getId() == null) return;
        voucherUsageRepository.findByOrderId(order.getId()).ifPresent(usage -> {
            Voucher voucher = voucherRepository.findByCodeIgnoreCaseForUpdate(usage.getVoucher().getCode()).orElse(null);
            if (voucher != null) {
                voucher.setUsedCount(Math.max(0, voucher.getUsedCount() - 1));
                voucherRepository.save(voucher);
            }
            voucherUsageRepository.delete(usage);
            log.info("Đã hoàn lại lượt sử dụng voucher [{}] cho đơn hàng #{} (Do đơn bị Hủy hoặc Hết hạn)",
                    usage.getVoucher().getCode(), order.getId());
        });
    }

    // =========================================================================
    // ADMIN CRUD
    // =========================================================================

    @Transactional(readOnly = true)
    public List<VoucherDto> getAllVouchers() {
        return voucherRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(VoucherDto::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public VoucherDto getVoucherById(Long id) {
        Voucher voucher = voucherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher với mã ID: " + id));
        return VoucherDto.fromEntity(voucher);
    }

    @Transactional
    public VoucherDto createVoucher(CreateVoucherRequest request) {
        String cleanCode = request.getCode().trim().toUpperCase();
        if (voucherRepository.existsByCodeIgnoreCase(cleanCode)) {
            throw new BusinessValidationException("Mã voucher '" + cleanCode + "' đã tồn tại trên hệ thống");
        }

        if (request.getStartDate() != null && request.getEndDate() != null && request.getStartDate().isAfter(request.getEndDate())) {
            throw new BusinessValidationException("Thời gian bắt đầu không được sau thời gian kết thúc");
        }

        if (request.getDiscountType() == DiscountType.PERCENTAGE) {
            if (request.getDiscountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
                throw new BusinessValidationException("Phần trăm giảm giá không được vượt quá 100%");
            }
        }

        if (request.getMaxDiscountAmount() != null && request.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessValidationException("Số tiền giảm tối đa không được âm");
        }
        if (request.getUsageLimit() != null && request.getUsageLimit() <= 0) {
            throw new BusinessValidationException("Tổng lượt sử dụng tối đa phải từ 1 trở lên");
        }
        if (request.getLimitPerUser() != null && request.getLimitPerUser() <= 0) {
            throw new BusinessValidationException("Giới hạn lượt dùng mỗi khách phải từ 1 trở lên");
        }

        Voucher v = new Voucher();
        v.setCode(cleanCode);
        if (request.getMaxDiscountAmount() != null && request.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessValidationException("Số tiền giảm tối đa không được âm");
        }
        if (request.getUsageLimit() != null && request.getUsageLimit() <= 0) {
            throw new BusinessValidationException("Tổng lượt sử dụng tối đa phải từ 1 trở lên");
        }
        if (request.getLimitPerUser() != null && request.getLimitPerUser() <= 0) {
            throw new BusinessValidationException("Giới hạn lượt dùng mỗi khách phải từ 1 trở lên");
        }

        v.setName(request.getName().trim());
        v.setDescription(request.getDescription());
        v.setDiscountType(request.getDiscountType());
        v.setDiscountValue(request.getDiscountValue());
        v.setMaxDiscountAmount(request.getMaxDiscountAmount() != null && request.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) > 0
                ? request.getMaxDiscountAmount()
                : null);
        v.setMinOrderAmount(request.getMinOrderAmount() != null ? request.getMinOrderAmount() : BigDecimal.ZERO);
        v.setStartDate(request.getStartDate());
        v.setEndDate(request.getEndDate());
        v.setUsageLimit(request.getUsageLimit());
        v.setLimitPerUser(request.getLimitPerUser() != null ? request.getLimitPerUser() : 1);
        v.setIsActive(request.getIsActive() != null ? request.getIsActive() : true);
        v.setUsedCount(0);

        Voucher saved = voucherRepository.save(v);
        return VoucherDto.fromEntity(saved);
    }

    @Transactional
    public VoucherDto updateVoucher(Long id, UpdateVoucherRequest request) {
        Voucher v = voucherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher với mã ID: " + id));

        if (request.getStartDate() != null && request.getEndDate() != null && request.getStartDate().isAfter(request.getEndDate())) {
            throw new BusinessValidationException("Thời gian bắt đầu không được sau thời gian kết thúc");
        }

        if (request.getDiscountType() == DiscountType.PERCENTAGE) {
            if (request.getDiscountValue().compareTo(BigDecimal.valueOf(100)) > 0) {
                throw new BusinessValidationException("Phần trăm giảm giá không được vượt quá 100%");
            }
        }

        if (request.getMaxDiscountAmount() != null && request.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessValidationException("Số tiền giảm tối đa không được âm");
        }
        if (request.getUsageLimit() != null && request.getUsageLimit() <= 0) {
            throw new BusinessValidationException("Tổng lượt sử dụng tối đa phải từ 1 trở lên");
        }
        if (request.getLimitPerUser() != null && request.getLimitPerUser() <= 0) {
            throw new BusinessValidationException("Giới hạn lượt dùng mỗi khách phải từ 1 trở lên");
        }

        v.setName(request.getName().trim());
        v.setDescription(request.getDescription());
        v.setDiscountType(request.getDiscountType());
        v.setDiscountValue(request.getDiscountValue());
        v.setMaxDiscountAmount(request.getMaxDiscountAmount() != null && request.getMaxDiscountAmount().compareTo(BigDecimal.ZERO) > 0
                ? request.getMaxDiscountAmount()
                : null);
        if (request.getMinOrderAmount() != null) {
            v.setMinOrderAmount(request.getMinOrderAmount());
        }
        v.setStartDate(request.getStartDate());
        v.setEndDate(request.getEndDate());
        v.setUsageLimit(request.getUsageLimit());
        if (request.getLimitPerUser() != null) {
            v.setLimitPerUser(request.getLimitPerUser());
        }
        if (request.getIsActive() != null) {
            v.setIsActive(request.getIsActive());
        }

        Voucher updated = voucherRepository.save(v);
        return VoucherDto.fromEntity(updated);
    }

    @Transactional
    public VoucherDto toggleActive(Long id) {
        Voucher v = voucherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher với mã ID: " + id));
        v.setIsActive(!Boolean.TRUE.equals(v.getIsActive()));
        Voucher saved = voucherRepository.save(v);
        return VoucherDto.fromEntity(saved);
    }

    @Transactional
    public void deleteVoucher(Long id) {
        Voucher v = voucherRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy voucher với mã ID: " + id));
        if (v.getUsedCount() > 0) {
            throw new BusinessValidationException("Không thể xóa voucher đã có lượt sử dụng trong các đơn hàng thực tế. Bạn có thể chọn Tạm dừng (vô hiệu hóa) voucher này.");
        }
        voucherRepository.delete(v);
    }
}
