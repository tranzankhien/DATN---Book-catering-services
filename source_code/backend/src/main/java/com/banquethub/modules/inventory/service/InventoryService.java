package com.banquethub.modules.inventory.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.catalog.dto.IngredientResponse;
import com.banquethub.modules.catalog.entity.Ingredient;
import com.banquethub.modules.catalog.entity.RecipeItem;
import com.banquethub.modules.catalog.repository.IngredientRepository;
import com.banquethub.modules.catalog.repository.RecipeItemRepository;
import com.banquethub.modules.inventory.dto.IngredientStockDetailResponse;
import com.banquethub.modules.inventory.dto.InventorySummaryResponse;
import com.banquethub.modules.inventory.dto.ReviewStockAdjustmentRequest;
import com.banquethub.modules.inventory.dto.StockAdjustmentRequest;
import com.banquethub.modules.inventory.dto.StockAdjustmentResponse;
import com.banquethub.modules.inventory.dto.StockMovementResponse;
import com.banquethub.modules.inventory.dto.StockReceiptResponse;
import com.banquethub.modules.inventory.entity.MovementType;
import com.banquethub.modules.inventory.entity.ReferenceType;
import com.banquethub.modules.inventory.entity.StockAdjustment;
import com.banquethub.modules.inventory.entity.StockAdjustmentApprovalStatus;
import com.banquethub.modules.inventory.entity.StockAdjustmentCategory;
import com.banquethub.modules.inventory.entity.StockMovement;
import com.banquethub.modules.inventory.entity.StockReceipt;
import com.banquethub.modules.inventory.repository.StockAdjustmentRepository;
import com.banquethub.modules.inventory.repository.StockMovementRepository;
import com.banquethub.modules.inventory.repository.StockReceiptItemRepository;
import com.banquethub.modules.inventory.repository.StockReceiptRepository;
import com.banquethub.modules.reservations.repository.StockReservationRepository;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;

@Service
public class InventoryService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final IngredientRepository ingredientRepository;
    private final RecipeItemRepository recipeItemRepository;
    private final StockMovementRepository stockMovementRepository;
    private final StockAdjustmentRepository stockAdjustmentRepository;
    private final StockReceiptRepository stockReceiptRepository;
    private final StockReceiptItemRepository stockReceiptItemRepository;
    private final StockReservationRepository stockReservationRepository;
    private final UserRepository userRepository;

    public InventoryService(
            IngredientRepository ingredientRepository,
            RecipeItemRepository recipeItemRepository,
            StockMovementRepository stockMovementRepository,
            StockAdjustmentRepository stockAdjustmentRepository,
            StockReceiptRepository stockReceiptRepository,
            StockReceiptItemRepository stockReceiptItemRepository,
            StockReservationRepository stockReservationRepository,
            UserRepository userRepository
    ) {
        this.ingredientRepository = ingredientRepository;
        this.recipeItemRepository = recipeItemRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.stockAdjustmentRepository = stockAdjustmentRepository;
        this.stockReceiptRepository = stockReceiptRepository;
        this.stockReceiptItemRepository = stockReceiptItemRepository;
        this.stockReservationRepository = stockReservationRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<IngredientResponse> searchIngredients(String keyword, Boolean active, boolean lowStockOnly) {
        Set<Long> usedIds = recipeItemRepository.findAllUsedIngredientIds();
        List<Ingredient> list = ingredientRepository.findAllByOrderByNameAsc();
        if (lowStockOnly) {
            list = list.stream()
                    .filter(i -> i.getCurrentStock().compareTo(i.getMinStockThreshold()) <= 0)
                    .toList();
        }
        if (active != null) {
            list = list.stream()
                    .filter(i -> i.isActive() == active)
                    .toList();
        }
        if (StringUtils.hasText(keyword)) {
            String kw = keyword.trim().toLowerCase();
            list = list.stream()
                    .filter(i -> i.getName().toLowerCase().contains(kw) || i.getCode().toLowerCase().contains(kw))
                    .toList();
        }
        return list.stream()
                .map(i -> IngredientResponse.fromEntity(i, usedIds.contains(i.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<IngredientResponse> getLowStockIngredients() {
        Set<Long> usedIds = recipeItemRepository.findAllUsedIngredientIds();
        return ingredientRepository.findLowStockIngredients().stream()
                .map(i -> IngredientResponse.fromEntity(i, usedIds.contains(i.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public IngredientStockDetailResponse getIngredientDetail(Long id) {
        Ingredient ingredient = ingredientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nguyên liệu với ID: " + id));

        boolean usedInRecipe = recipeItemRepository.existsByIngredientId(id);
        boolean hasMovements = stockMovementRepository.existsByIngredientId(id);
        boolean hasReceiptItems = stockReceiptItemRepository.existsByIngredientId(id);

        boolean canDelete = !usedInRecipe && !hasMovements && !hasReceiptItems;
        String blockReason = null;
        if (!canDelete) {
            List<String> reasons = new ArrayList<>();
            if (usedInRecipe) reasons.add("đang được sử dụng trong công thức món ăn");
            if (hasMovements || hasReceiptItems) reasons.add("đã phát sinh giao dịch nhập/xuất/điều chỉnh kho");
            blockReason = "Không thể xóa vĩnh viễn do nguyên liệu " + String.join(" và ", reasons) + ". Hãy chọn ẩn (Inactive) nếu không còn sử dụng.";
        }

        IngredientStockDetailResponse resp = new IngredientStockDetailResponse();
        resp.setIngredient(IngredientResponse.fromEntity(ingredient, usedInRecipe));
        resp.setCanDelete(canDelete);
        resp.setDeleteBlockReason(blockReason);

        // Danh sách các món đang dùng nguyên liệu này
        List<RecipeItem> recipeItems = recipeItemRepository.findAll().stream()
                .filter(r -> r.getIngredient().getId().equals(id))
                .toList();

        List<IngredientStockDetailResponse.UsedInDishSummary> dishSummaries = recipeItems.stream().map(r -> {
            String qtyStr = r.getQuantity().stripTrailingZeros().toPlainString() + " " + ingredient.getUnit();
            return new IngredientStockDetailResponse.UsedInDishSummary(
                    r.getDish().getId(),
                    r.getDish().getCode(),
                    r.getDish().getName(),
                    r.getDish().getStatus().name(),
                    qtyStr
            );
        }).toList();
        resp.setUsedInDishes(dishSummaries);

        // 10 biến động gần nhất của nguyên liệu này
        List<StockMovement> movements = stockMovementRepository.findTopByIngredientId(id, PageRequest.of(0, 10));
        resp.setRecentMovements(movements.stream().map(StockMovementResponse::fromEntity).toList());

        return resp;
    }

    @Transactional
    public void deleteIngredient(Long id) {
        Ingredient ingredient = ingredientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nguyên liệu với ID: " + id));

        if (recipeItemRepository.existsByIngredientId(id)) {
            throw new BusinessValidationException("Không thể xóa vĩnh viễn nguyên liệu đang được sử dụng trong công thức món ăn. Vui lòng chuyển sang trạng thái Tạm ẩn.");
        }
        if (stockMovementRepository.existsByIngredientId(id) || stockReceiptItemRepository.existsByIngredientId(id)) {
            throw new BusinessValidationException("Không thể xóa vĩnh viễn nguyên liệu đã có lịch sử biến động hoặc chứng từ nhập kho. Vui lòng chuyển sang trạng thái Tạm ẩn.");
        }

        ingredientRepository.delete(ingredient);
    }

    @Transactional
    public StockAdjustmentResponse adjustStock(StockAdjustmentRequest request, CustomUserDetails currentUserDetails) {
        return adjustStock(request, resolveUser(currentUserDetails));
    }

    @Transactional
    public StockAdjustmentResponse adjustStock(StockAdjustmentRequest request, User currentUser) {
        StockAdjustmentCategory category = request.getAdjustmentCategory() != null
                ? request.getAdjustmentCategory()
                : StockAdjustmentCategory.MANUAL_CORRECTION;

        if (category == StockAdjustmentCategory.RECEIPT_CANCEL_LOSS) {
            throw new BusinessValidationException("Loại điều chỉnh RECEIPT_CANCEL_LOSS chỉ được hệ thống tạo tự động khi hủy phiếu nhập kho.");
        }

        if (category == StockAdjustmentCategory.SPOILAGE) {
            return createSpoilageReportInternal(request, currentUser);
        }

        BigDecimal change = validateAndNormalizeQuantityChange(request.getQuantityChange());
        String reason = validateReason(request.getReason());
        String evidenceUrl = validateEvidenceImageUrl(request.getEvidenceImageUrl(), false);

        Ingredient ingredient = ingredientRepository.findByIdForUpdate(request.getIngredientId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nguyên liệu với ID: " + request.getIngredientId()));

        String adjCode = String.format("DC-%06d", stockAdjustmentRepository.getNextAdjustmentCodeSeq());
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);

        StockAdjustment adjustment = new StockAdjustment();
        adjustment.setCode(adjCode);
        adjustment.setIngredient(ingredient);
        adjustment.setQuantityChange(change);
        adjustment.setReason(reason);
        adjustment.setAdjustmentCategory(StockAdjustmentCategory.MANUAL_CORRECTION);
        adjustment.setEvidenceImageUrl(evidenceUrl);
        adjustment.setApprovalStatus(StockAdjustmentApprovalStatus.APPROVED);
        adjustment.setReviewedBy(currentUser);
        adjustment.setReviewedByName(resolveActorName(currentUser));
        adjustment.setReviewedAt(now);
        applyCreatedActor(adjustment, currentUser);

        applyApprovedStockChangeAndRecordMovement(adjustment, ingredient, change, currentUser);
        return StockAdjustmentResponse.fromEntity(adjustment);
    }

    @Transactional
    public StockAdjustmentResponse createEmployeeSpoilageReport(StockAdjustmentRequest request, CustomUserDetails currentUserDetails) {
        if (request.getAdjustmentCategory() != null && request.getAdjustmentCategory() != StockAdjustmentCategory.SPOILAGE) {
            throw new AccessDeniedException("Nhân viên chỉ được lập phiếu báo hỏng nguyên liệu (SPOILAGE), không được phép điều chỉnh kiểm kê thủ công.");
        }
        return createSpoilageReportInternal(request, resolveUser(currentUserDetails));
    }

    @Transactional
    public StockAdjustmentResponse approveAdjustment(Long adjustmentId, ReviewStockAdjustmentRequest request, CustomUserDetails currentUserDetails) {
        User currentUser = resolveUser(currentUserDetails);
        String reviewNote = normalizeOptionalNote(request != null ? request.getReviewNote() : null);

        StockAdjustment adjustment = stockAdjustmentRepository.findByIdForUpdate(adjustmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu điều chỉnh / báo hỏng với ID: " + adjustmentId));

        if (adjustment.getApprovalStatus() != StockAdjustmentApprovalStatus.PENDING) {
            throw new BusinessValidationException("Phiếu điều chỉnh/báo hỏng '" + adjustment.getCode()
                    + "' đã được xử lý trước đó (trạng thái: " + adjustment.getApprovalStatus() + ").");
        }

        Ingredient ingredient = ingredientRepository.findByIdForUpdate(adjustment.getIngredient().getId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nguyên liệu với ID: " + adjustment.getIngredient().getId()));

        BigDecimal change = adjustment.getQuantityChange().setScale(3, RoundingMode.HALF_UP);
        adjustment.setApprovalStatus(StockAdjustmentApprovalStatus.APPROVED);
        adjustment.setReviewedBy(currentUser);
        adjustment.setReviewedByName(resolveActorName(currentUser));
        adjustment.setReviewedAt(OffsetDateTime.now(VN_ZONE));
        adjustment.setReviewNote(reviewNote);

        applyApprovedStockChangeAndRecordMovement(adjustment, ingredient, change, currentUser);
        return StockAdjustmentResponse.fromEntity(adjustment);
    }

    @Transactional
    public StockAdjustmentResponse rejectAdjustment(Long adjustmentId, ReviewStockAdjustmentRequest request, CustomUserDetails currentUserDetails) {
        String reviewNote = request != null ? request.getReviewNote() : null;
        if (!StringUtils.hasText(reviewNote)) {
            throw new BusinessValidationException("Vui lòng nhập lý do từ chối phiếu báo hỏng.");
        }
        String trimmedNote = reviewNote.trim();
        if (trimmedNote.length() > 500) {
            throw new BusinessValidationException("Ghi chú từ chối không vượt quá 500 ký tự.");
        }

        StockAdjustment adjustment = stockAdjustmentRepository.findByIdForUpdate(adjustmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu điều chỉnh / báo hỏng với ID: " + adjustmentId));

        if (adjustment.getApprovalStatus() != StockAdjustmentApprovalStatus.PENDING) {
            throw new BusinessValidationException("Phiếu điều chỉnh/báo hỏng '" + adjustment.getCode()
                    + "' đã được xử lý trước đó (trạng thái: " + adjustment.getApprovalStatus() + ").");
        }

        User currentUser = resolveUser(currentUserDetails);
        adjustment.setApprovalStatus(StockAdjustmentApprovalStatus.REJECTED);
        adjustment.setReviewedBy(currentUser);
        adjustment.setReviewedByName(resolveActorName(currentUser));
        adjustment.setReviewedAt(OffsetDateTime.now(VN_ZONE));
        adjustment.setReviewNote(trimmedNote);

        StockAdjustment saved = stockAdjustmentRepository.save(adjustment);
        return StockAdjustmentResponse.fromEntity(saved);
    }

    @Transactional(readOnly = true)
    public List<StockAdjustmentResponse> searchAdjustments(
            StockAdjustmentCategory category,
            StockAdjustmentApprovalStatus approvalStatus,
            Long ingredientId
    ) {
        return stockAdjustmentRepository.searchAdjustments(category, approvalStatus, ingredientId)
                .stream()
                .map(StockAdjustmentResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<StockAdjustmentResponse> getSpoilageReports() {
        return searchAdjustments(StockAdjustmentCategory.SPOILAGE, null, null);
    }

    @Transactional(readOnly = true)
    public long countPendingAdjustments() {
        return stockAdjustmentRepository.countByApprovalStatus(StockAdjustmentApprovalStatus.PENDING);
    }

    private StockAdjustmentResponse createSpoilageReportInternal(StockAdjustmentRequest request, User currentUser) {
        BigDecimal change = validateAndNormalizeQuantityChange(request.getQuantityChange());
        if (change.compareTo(BigDecimal.ZERO) >= 0) {
            throw new BusinessValidationException("Báo cáo nguyên liệu hư hỏng bắt buộc phải có số lượng thay đổi âm (tối thiểu -0.001).");
        }
        String reason = validateReason(request.getReason());
        String evidenceUrl = validateEvidenceImageUrl(request.getEvidenceImageUrl(), true);

        Ingredient ingredient = ingredientRepository.findById(request.getIngredientId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nguyên liệu với ID: " + request.getIngredientId()));

        String adjCode = String.format("DC-%06d", stockAdjustmentRepository.getNextAdjustmentCodeSeq());

        StockAdjustment adjustment = new StockAdjustment();
        adjustment.setCode(adjCode);
        adjustment.setIngredient(ingredient);
        adjustment.setQuantityChange(change);
        adjustment.setReason(reason);
        adjustment.setAdjustmentCategory(StockAdjustmentCategory.SPOILAGE);
        adjustment.setEvidenceImageUrl(evidenceUrl);
        adjustment.setUnitCostSnapshot(null);
        adjustment.setApprovalStatus(StockAdjustmentApprovalStatus.PENDING);
        applyCreatedActor(adjustment, currentUser);

        StockAdjustment saved = stockAdjustmentRepository.save(adjustment);
        return StockAdjustmentResponse.fromEntity(saved);
    }

    private void applyApprovedStockChangeAndRecordMovement(
            StockAdjustment adjustment,
            Ingredient ingredient,
            BigDecimal change,
            User actor
    ) {
        BigDecimal currentStock = ingredient.getCurrentStock();
        BigDecimal newStock = currentStock.add(change).setScale(3, RoundingMode.HALF_UP);

        if (newStock.compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessValidationException(String.format(
                    "Không thể điều chỉnh làm tồn kho âm! Tồn hiện tại: %s %s, Lượng điều chỉnh: %s %s, Dự kiến sau điều chỉnh: %s %s",
                    currentStock.stripTrailingZeros().toPlainString(), ingredient.getUnit(),
                    change.stripTrailingZeros().toPlainString(), ingredient.getUnit(),
                    newStock.stripTrailingZeros().toPlainString(), ingredient.getUnit()
            ));
        }

        // Chỉ kiểm tra sàn giữ chỗ vật lý tuần hiện tại khi điều chỉnh giảm (< 0) để cho phép điều chỉnh dương sau chuyển giao tuần
        if (change.compareTo(BigDecimal.ZERO) < 0) {
            OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
            java.time.LocalDate currentWeekStart = com.banquethub.modules.reservations.entity.StockReservation.computeWeekStart(now);
            BigDecimal activeReserved = stockReservationRepository.getPhysicalActiveReservedQuantity(ingredient.getId(), currentWeekStart, now);
            if (activeReserved != null && newStock.compareTo(activeReserved) < 0) {
                throw new BusinessValidationException(String.format(
                        "Không thể điều chỉnh tồn kho xuống dưới lượng nguyên liệu đang được giữ cho các đơn tiệc còn hiệu lực! Tồn sau điều chỉnh: %s %s, nhưng hiện đang có %s %s được giữ bởi các đơn đặt tiệc.",
                        newStock.stripTrailingZeros().toPlainString(), ingredient.getUnit(),
                        activeReserved.stripTrailingZeros().toPlainString(), ingredient.getUnit()
                ));
            }
        }

        BigDecimal avgCostSnapshot = ingredient.getAvgUnitCost() != null
                ? ingredient.getAvgUnitCost().setScale(4, RoundingMode.HALF_UP)
                : BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP);
        adjustment.setUnitCostSnapshot(avgCostSnapshot);
        StockAdjustment savedAdjustment = stockAdjustmentRepository.save(adjustment);

        StockMovement movement = new StockMovement();
        movement.setIngredient(ingredient);
        movement.setMovementType(MovementType.ADJUSTMENT);
        movement.setQuantityChange(change);
        movement.setStockBefore(currentStock);
        movement.setStockAfter(newStock);
        movement.setUnitCost(avgCostSnapshot);
        movement.setAvgCostBefore(ingredient.getAvgUnitCost());
        movement.setAvgCostAfter(ingredient.getAvgUnitCost());
        movement.setReferenceType(ReferenceType.STOCK_ADJUSTMENT);
        movement.setReferenceId(savedAdjustment.getId());
        movement.setReferenceCode(savedAdjustment.getCode());
        movement.setNote(savedAdjustment.getReason());
        movement.setPerformedBy(actor);
        movement.setPerformedByName(resolveActorName(actor));
        stockMovementRepository.save(movement);

        ingredient.setCurrentStock(newStock);
        ingredientRepository.save(ingredient);
    }

    private BigDecimal validateAndNormalizeQuantityChange(BigDecimal quantityChange) {
        if (quantityChange == null || quantityChange.compareTo(BigDecimal.ZERO) == 0) {
            throw new BusinessValidationException("Số lượng điều chỉnh kho phải khác 0");
        }
        BigDecimal change = quantityChange.setScale(3, RoundingMode.HALF_UP);
        if (change.compareTo(BigDecimal.ZERO) == 0) {
            throw new BusinessValidationException("Số lượng điều chỉnh kho quá nhỏ hoặc bằng 0 (độ chính xác tối đa 3 chữ số thập phân, tối thiểu ±0.001)");
        }
        return change;
    }

    private String validateReason(String rawReason) {
        if (!StringUtils.hasText(rawReason)) {
            throw new BusinessValidationException("Lý do điều chỉnh tồn kho bắt buộc phải nhập");
        }
        String trimmed = rawReason.trim();
        if (trimmed.length() > 500) {
            throw new BusinessValidationException("Lý do điều chỉnh không vượt quá 500 ký tự");
        }
        return trimmed;
    }

    private String validateEvidenceImageUrl(String rawUrl, boolean required) {
        if (!StringUtils.hasText(rawUrl)) {
            if (required) {
                throw new BusinessValidationException("Báo cáo nguyên liệu hư hỏng bắt buộc phải đính kèm ảnh minh chứng.");
            }
            return null;
        }
        String trimmed = rawUrl.trim();
        if (trimmed.length() > 500) {
            throw new BusinessValidationException("Đường dẫn ảnh minh chứng không vượt quá 500 ký tự.");
        }
        if (trimmed.contains("..") || trimmed.chars().anyMatch(Character::isWhitespace)) {
            throw new BusinessValidationException("Đường dẫn ảnh minh chứng không hợp lệ.");
        }
        if (!(trimmed.startsWith("/uploads/") || trimmed.startsWith("http://") || trimmed.startsWith("https://"))) {
            throw new BusinessValidationException("Đường dẫn ảnh minh chứng phải bắt đầu bằng /uploads/ hoặc http(s)://.");
        }
        return trimmed;
    }

    private String normalizeOptionalNote(String rawNote) {
        if (!StringUtils.hasText(rawNote)) {
            return null;
        }
        String trimmed = rawNote.trim();
        if (trimmed.length() > 500) {
            throw new BusinessValidationException("Ghi chú duyệt không vượt quá 500 ký tự.");
        }
        return trimmed;
    }

    private User resolveUser(CustomUserDetails details) {
        if (details == null || details.getId() == null) {
            return null;
        }
        return userRepository.findById(details.getId()).orElse(null);
    }

    private void applyCreatedActor(StockAdjustment adjustment, User currentUser) {
        if (currentUser != null) {
            adjustment.setCreatedBy(currentUser);
            adjustment.setCreatedByName(currentUser.getFullName());
        } else {
            adjustment.setCreatedByName("ADMIN");
        }
    }

    private String resolveActorName(User actor) {
        return actor != null ? actor.getFullName() : "ADMIN";
    }

    @Transactional(readOnly = true)
    public org.springframework.data.domain.Page<StockMovementResponse> searchMovementsPaged(
            Long ingredientId,
            MovementType movementType,
            OffsetDateTime fromTime,
            OffsetDateTime toTime,
            int page,
            int size
    ) {
        int safePage = Math.max(page, 0);
        int safeSize = Math.min(Math.max(size, 1), 100);
        org.springframework.data.domain.Pageable pageable = org.springframework.data.domain.PageRequest.of(
                safePage,
                safeSize,
                org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "createdAt", "id"
                )
        );

        org.springframework.data.jpa.domain.Specification<StockMovement> spec = (root, query, cb) -> {
            java.util.List<jakarta.persistence.criteria.Predicate> predicates = new java.util.ArrayList<>();
            if (ingredientId != null) {
                predicates.add(cb.equal(root.get("ingredient").get("id"), ingredientId));
            }
            if (movementType != null) {
                predicates.add(cb.equal(root.get("movementType"), movementType));
            }
            if (fromTime != null) {
                predicates.add(cb.greaterThanOrEqualTo(root.get("createdAt"), fromTime));
            }
            if (toTime != null) {
                // Dùng mốc loại trừ strictly lessThan (< 00:00:00 của ngày kế tiếp) để không bỏ sót các bản ghi có phần lẻ microsecond cuối ngày
                predicates.add(cb.lessThan(root.get("createdAt"), toTime));
            }
            return cb.and(predicates.toArray(new jakarta.persistence.criteria.Predicate[0]));
        };

        org.springframework.data.domain.Page<StockMovement> pageResult = stockMovementRepository.findAll(spec, pageable);
        return pageResult.map(StockMovementResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public List<StockMovementResponse> searchMovements(
            Long ingredientId,
            MovementType movementType,
            OffsetDateTime fromTime,
            OffsetDateTime toTime,
            int limit
    ) {
        int safeLimit = Math.min(Math.max(limit, 1), 200);
        return searchMovementsPaged(ingredientId, movementType, fromTime, toTime, 0, safeLimit).getContent();
    }

    @Transactional(readOnly = true)
    public InventorySummaryResponse getInventorySummary() {
        InventorySummaryResponse resp = new InventorySummaryResponse();

        List<Ingredient> allIngredients = ingredientRepository.findAll();
        resp.setTotalIngredients(allIngredients.size());

        List<Ingredient> lowStockList = allIngredients.stream()
                .filter(i -> i.isActive() && i.getCurrentStock().compareTo(i.getMinStockThreshold()) <= 0)
                .toList();
        resp.setLowStockCount(lowStockList.size());

        Set<Long> usedIds = recipeItemRepository.findAllUsedIngredientIds();
        resp.setLowStockIngredients(lowStockList.stream()
                .map(i -> IngredientResponse.fromEntity(i, usedIds.contains(i.getId())))
                .toList());

        // Giá trị tồn kho ước tính = SUM(currentStock * avgUnitCost)
        BigDecimal stockValue = allIngredients.stream()
                .map(i -> i.getCurrentStock().multiply(i.getAvgUnitCost()))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);
        resp.setEstimatedStockValue(stockValue);

        // Tổng tiền nhập hàng trong tháng hiện tại
        YearMonth currentYm = YearMonth.now(VN_ZONE);
        LocalDate startOfMonth = currentYm.atDay(1);
        LocalDate endOfMonth = currentYm.atEndOfMonth();
        BigDecimal monthlyPurchased = stockReceiptRepository.sumConfirmedTotalBetweenDates(startOfMonth, endOfMonth);
        resp.setMonthlyPurchasedAmount(monthlyPurchased != null ? monthlyPurchased : BigDecimal.ZERO);

        // Tổng tiền nhập hàng toàn kỳ & thanh toán
        BigDecimal totalPurchased = stockReceiptRepository.sumAllConfirmedTotal();
        BigDecimal totalPaid = stockReceiptRepository.sumAllConfirmedPaid();
        resp.setTotalPurchasedAmount(totalPurchased != null ? totalPurchased : BigDecimal.ZERO);
        resp.setTotalPaidToSuppliers(totalPaid != null ? totalPaid : BigDecimal.ZERO);
        resp.setTotalRemainingToSuppliers(
                resp.getTotalPurchasedAmount().subtract(resp.getTotalPaidToSuppliers()).max(BigDecimal.ZERO)
        );

        // 5 phiếu nhập gần nhất
        List<StockReceipt> recentReceipts = stockReceiptRepository.findAll(
                PageRequest.of(0, 5, org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "receiptDate", "id"
                ))
        ).getContent();
        resp.setRecentReceipts(recentReceipts.stream().map(r -> StockReceiptResponse.fromEntity(r, false)).toList());

        // 10 biến động gần nhất
        List<StockMovement> recentMovements = stockMovementRepository.findAll(
                PageRequest.of(0, 10, org.springframework.data.domain.Sort.by(
                        org.springframework.data.domain.Sort.Direction.DESC, "createdAt", "id"
                ))
        ).getContent();
        resp.setRecentMovements(recentMovements.stream().map(StockMovementResponse::fromEntity).toList());

        return resp;
    }
}
