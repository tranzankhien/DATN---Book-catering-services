package com.banquethub.modules.inventory.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.catalog.entity.Ingredient;
import com.banquethub.modules.catalog.repository.IngredientRepository;
import com.banquethub.modules.inventory.dto.CompleteStockExportDto;
import com.banquethub.modules.inventory.dto.CreateStockExportRequestDto;
import com.banquethub.modules.inventory.dto.EmployeeConfirmStockExportDto;
import com.banquethub.modules.inventory.dto.IssueStockExportBatchDto;
import com.banquethub.modules.inventory.dto.StockExportRequestResponse;
import com.banquethub.modules.inventory.entity.*;
import com.banquethub.modules.inventory.repository.StockExportRequestRepository;
import com.banquethub.modules.inventory.repository.StockMovementRepository;
import com.banquethub.modules.orders.entity.CancellationRequestStatus;
import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.orders.entity.OrderStatus;
import com.banquethub.modules.orders.repository.OrderCancellationRequestRepository;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.banquethub.modules.reservations.entity.ReservationStatus;
import com.banquethub.modules.reservations.entity.StockReservation;
import com.banquethub.modules.reservations.repository.StockReservationRepository;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class StockExportRequestService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final StockExportRequestRepository requestRepository;
    private final IngredientRepository ingredientRepository;
    private final StockMovementRepository stockMovementRepository;
    private final OrderRepository orderRepository;
    private final UserRepository userRepository;
    private final OrderCancellationRequestRepository cancellationRequestRepository;
    private final StockReservationRepository stockReservationRepository;
    private final JdbcTemplate jdbcTemplate;

    public StockExportRequestService(
            StockExportRequestRepository requestRepository,
            IngredientRepository ingredientRepository,
            StockMovementRepository stockMovementRepository,
            OrderRepository orderRepository,
            UserRepository userRepository,
            OrderCancellationRequestRepository cancellationRequestRepository,
            StockReservationRepository stockReservationRepository,
            JdbcTemplate jdbcTemplate
    ) {
        this.requestRepository = requestRepository;
        this.ingredientRepository = ingredientRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.orderRepository = orderRepository;
        this.userRepository = userRepository;
        this.cancellationRequestRepository = cancellationRequestRepository;
        this.stockReservationRepository = stockReservationRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public List<StockExportRequestResponse> listRequests(StockExportRequestStatus status, String keyword) {
        List<StockExportRequest> list = requestRepository.findAllWithItems(status);
        if (StringUtils.hasText(keyword)) {
            String kw = keyword.trim().toLowerCase();
            list = list.stream()
                    .filter(r -> (r.getCode() != null && r.getCode().toLowerCase().contains(kw))
                            || (r.getRecipientName() != null && r.getRecipientName().toLowerCase().contains(kw))
                            || (r.getPurpose() != null && r.getPurpose().toLowerCase().contains(kw))
                            || (r.getOrderCodeSnapshot() != null && r.getOrderCodeSnapshot().toLowerCase().contains(kw)))
                    .toList();
        }
        return list.stream().map(r -> StockExportRequestResponse.fromEntity(r, true)).toList();
    }

    @Transactional(readOnly = true)
    public StockExportRequestResponse getById(Long id) {
        StockExportRequest req = requestRepository.findDetailById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu yêu cầu xuất kho ID: " + id));
        return StockExportRequestResponse.fromEntity(req, true);
    }

    @Transactional
    public StockExportRequestResponse createRequest(CreateStockExportRequestDto dto, CustomUserDetails actor) {
        User requester = resolveUser(actor);
        String requesterName = actor != null ? actor.getFullName() : "Nhân sự vận hành";

        StockExportRequest req = new StockExportRequest();
        req.setCode(String.format("PXK-%06d", requestRepository.getNextCodeSeq()));

        if (dto.getOrderId() != null) {
            Order order = orderRepository.findById(dto.getOrderId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn đặt tiệc ID: " + dto.getOrderId()));
            if (order.getOrderStatus() == OrderStatus.CANCELLED) {
                throw new BusinessValidationException("Đơn đặt tiệc đã hủy, không thể lập phiếu xuất kho.");
            }
            if (cancellationRequestRepository.existsByOrderIdAndStatusIn(order.getId(),
                    List.of(CancellationRequestStatus.PENDING_REVIEW, CancellationRequestStatus.APPROVED_REFUND_PENDING))) {
                throw new BusinessValidationException("Đơn đặt tiệc đang có yêu cầu hủy chờ duyệt, tạm khóa lập phiếu xuất kho.");
            }
            req.setOrder(order);
            req.setOrderCodeSnapshot(order.getOrderCode());
        }

        if (dto.getRecipientUserId() != null) {
            userRepository.findById(dto.getRecipientUserId()).ifPresent(req::setRecipientUser);
        }

        req.setRecipientName(dto.getRecipientName().trim());
        req.setRecipientRole(StringUtils.hasText(dto.getRecipientRole()) ? dto.getRecipientRole().trim() : null);
        req.setPurpose(dto.getPurpose().trim());
        req.setNeededAt(dto.getNeededAt());
        req.setStatus(StockExportRequestStatus.PENDING);
        req.setExportBatchCount(0);
        req.setRequestedBy(requester);
        req.setRequestedByName(requesterName);

        Set<Long> seenIngredients = new HashSet<>();
        for (CreateStockExportRequestDto.ItemRequest itemDto : dto.getItems()) {
            if (!seenIngredients.add(itemDto.getIngredientId())) {
                throw new BusinessValidationException("Không được chọn trùng nguyên liệu trong cùng một phiếu yêu cầu xuất kho.");
            }
            Ingredient ing = ingredientRepository.findById(itemDto.getIngredientId())
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nguyên liệu ID: " + itemDto.getIngredientId()));

            StockExportRequestItem item = new StockExportRequestItem();
            item.setRequest(req);
            item.setIngredient(ing);
            item.setUnit(ing.getUnit());
            item.setRequestedQuantity(itemDto.getRequestedQuantity().setScale(3, RoundingMode.HALF_UP));
            item.setIssuedQuantity(BigDecimal.ZERO.setScale(3, RoundingMode.HALF_UP));
            item.setNote(StringUtils.hasText(itemDto.getNote()) ? itemDto.getNote().trim() : null);
            req.getItems().add(item);
        }

        StockExportRequest saved = requestRepository.save(req);
        return StockExportRequestResponse.fromEntity(saved, true);
    }

    @Transactional
    public StockExportRequestResponse issueBatch(Long requestId, IssueStockExportBatchDto dto, CustomUserDetails adminActor) {
        StockExportRequest req = requestRepository.findDetailById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu yêu cầu xuất kho ID: " + requestId));

        if (req.getStatus() != StockExportRequestStatus.PENDING && req.getStatus() != StockExportRequestStatus.IN_PROGRESS) {
            throw new BusinessValidationException("Chỉ có thể xuất kho thêm đợt mới khi phiếu đang ở trạng thái Chờ xuất hoặc Đang xuất nhiều đợt.");
        }
        if (req.getOrder() != null) {
            // LK-01..LK-06: Khóa orders trước rồi kiểm tra hủy & giữ kho
            Order lockedOrder = orderRepository.findByIdForUpdate(req.getOrder().getId())
                    .orElse(req.getOrder());
            if (lockedOrder.getOrderStatus() == OrderStatus.CANCELLED) {
                throw new BusinessValidationException("Đơn đặt tiệc đã bị hủy, không thể xuất kho.");
            }
            if (cancellationRequestRepository.existsByOrderIdAndStatusIn(lockedOrder.getId(),
                    List.of(CancellationRequestStatus.PENDING_REVIEW, CancellationRequestStatus.APPROVED_REFUND_PENDING))) {
                throw new BusinessValidationException("Đơn đặt tiệc đang có yêu cầu hủy chờ duyệt, tạm khóa xuất kho.");
            }
            stockReservationRepository.findByOrderIdForUpdate(lockedOrder.getId());
        }

        User adminUser = resolveUser(adminActor);
        String adminName = adminActor != null ? adminActor.getFullName() : "Admin";

        Map<Long, StockExportRequestItem> reqItemMap = req.getItems().stream()
                .collect(Collectors.toMap(i -> i.getIngredient().getId(), Function.identity()));

        Set<Long> seenBatchIng = new HashSet<>();
        for (IssueStockExportBatchDto.BatchItemRequest bItemDto : dto.getItems()) {
            if (!seenBatchIng.add(bItemDto.getIngredientId())) {
                throw new BusinessValidationException("Nguyên liệu bị trùng lặp trong cùng một đợt xuất kho.");
            }
            if (!reqItemMap.containsKey(bItemDto.getIngredientId())) {
                throw new BusinessValidationException("Nguyên liệu ID " + bItemDto.getIngredientId() + " không thuộc phiếu yêu cầu xuất kho này.");
            }
        }

        // LK-06: Khóa ingredients theo thứ tự ID tăng dần trước khi kiểm tra & trừ kho
        List<Long> sortedIngIds = seenBatchIng.stream().sorted().toList();
        Map<Long, Ingredient> lockedIngredients = ingredientRepository.findAllByIdInForUpdate(sortedIngIds).stream()
                .collect(Collectors.toMap(Ingredient::getId, Function.identity()));

        int nextBatchNo = (req.getExportBatchCount() != null ? req.getExportBatchCount() : 0) + 1;
        StockExportBatch batch = new StockExportBatch();
        batch.setRequest(req);
        batch.setBatchNo(nextBatchNo);
        batch.setHandedOverTo(dto.getHandedOverTo().trim());
        batch.setNote(StringUtils.hasText(dto.getNote()) ? dto.getNote().trim() : null);
        batch.setIssuedBy(adminUser);
        batch.setIssuedByName(adminName);

        for (IssueStockExportBatchDto.BatchItemRequest bItemDto : dto.getItems()) {
            StockExportRequestItem reqItem = reqItemMap.get(bItemDto.getIngredientId());
            Ingredient ing = lockedIngredients.get(bItemDto.getIngredientId());
            if (ing == null) {
                throw new ResourceNotFoundException("Không tìm thấy nguyên liệu ID: " + bItemDto.getIngredientId());
            }
            BigDecimal qtyToIssue = bItemDto.getQuantity().setScale(3, RoundingMode.HALF_UP);
            BigDecimal oldStock = ing.getCurrentStock();

            if (oldStock.compareTo(qtyToIssue) < 0) {
                throw new BusinessValidationException(String.format(
                        "Tồn kho '%s' không đủ để xuất đợt %d (yêu cầu xuất %s %s, tồn hiện tại %s %s).",
                        ing.getName(), nextBatchNo,
                        qtyToIssue.stripTrailingZeros().toPlainString(), ing.getUnit(),
                        oldStock.stripTrailingZeros().toPlainString(), ing.getUnit()
                ));
            }

            BigDecimal newStock = oldStock.subtract(qtyToIssue).setScale(3, RoundingMode.HALF_UP);
            ing.setCurrentStock(newStock);
            ingredientRepository.save(ing);

            reqItem.setIssuedQuantity(reqItem.getIssuedQuantity().add(qtyToIssue).setScale(3, RoundingMode.HALF_UP));

            BigDecimal unitCost = ing.getAvgUnitCost() != null ? ing.getAvgUnitCost() : BigDecimal.ZERO;
            StockExportBatchItem batchItem = new StockExportBatchItem();
            batchItem.setBatch(batch);
            batchItem.setIngredient(ing);
            batchItem.setUnit(ing.getUnit());
            batchItem.setQuantity(qtyToIssue);
            batchItem.setUnitCostSnapshot(unitCost);
            batch.getItems().add(batchItem);

            StockMovement movement = new StockMovement();
            movement.setIngredient(ing);
            movement.setMovementType(MovementType.EXPORT);
            movement.setQuantityChange(qtyToIssue.negate());
            movement.setStockBefore(oldStock);
            movement.setStockAfter(newStock);
            movement.setUnitCost(unitCost);
            movement.setAvgCostBefore(unitCost);
            movement.setAvgCostAfter(unitCost);
            movement.setReferenceType(ReferenceType.STOCK_EXPORT_REQUEST);
            movement.setReferenceId(req.getId());
            movement.setReferenceCode(req.getCode() + "-L" + nextBatchNo);
            movement.setPerformedBy(adminUser);
            movement.setPerformedByName(adminName);
            movement.setNote(String.format("Xuất kho đợt %d phiếu %s giao cho %s", nextBatchNo, req.getCode(), dto.getHandedOverTo().trim()));
            stockMovementRepository.save(movement);

            if (req.getOrder() != null) {
                BigDecimal lineCost = qtyToIssue.multiply(unitCost).setScale(4, RoundingMode.HALF_UP);
                jdbcTemplate.update(
                        "INSERT INTO order_ingredient_consumptions (order_id, ingredient_id, quantity_used, unit_cost_snapshot, total_cost, restocked) " +
                        "VALUES (?, ?, ?, ?, ?, FALSE) " +
                        "ON CONFLICT (order_id, ingredient_id) DO UPDATE SET " +
                        "quantity_used = CASE WHEN order_ingredient_consumptions.restocked THEN EXCLUDED.quantity_used ELSE order_ingredient_consumptions.quantity_used + EXCLUDED.quantity_used END, " +
                        "total_cost = CASE WHEN order_ingredient_consumptions.restocked THEN EXCLUDED.total_cost ELSE order_ingredient_consumptions.total_cost + EXCLUDED.total_cost END, " +
                        "unit_cost_snapshot = ROUND(CASE WHEN order_ingredient_consumptions.restocked THEN EXCLUDED.total_cost ELSE order_ingredient_consumptions.total_cost + EXCLUDED.total_cost END / NULLIF(CASE WHEN order_ingredient_consumptions.restocked THEN EXCLUDED.quantity_used ELSE order_ingredient_consumptions.quantity_used + EXCLUDED.quantity_used END, 0), 4), " +
                        "restocked = FALSE, " +
                        "recorded_at = CURRENT_TIMESTAMP",
                        req.getOrder().getId(), ing.getId(), qtyToIssue, unitCost, lineCost
                );
            }
        }

        req.getBatches().add(batch);
        req.setExportBatchCount(nextBatchNo);
        req.setStatus(StockExportRequestStatus.IN_PROGRESS);

        if (Boolean.TRUE.equals(dto.getFinalizeAfterBatch())) {
            applyCompletionState(req, dto.getNote(), dto.getShortageReason(), adminUser, adminName);
        }

        StockExportRequest saved = requestRepository.save(req);
        return StockExportRequestResponse.fromEntity(saved, true);
    }

    @Transactional
    public StockExportRequestResponse completeIssuance(Long requestId, CompleteStockExportDto dto, CustomUserDetails adminActor) {
        StockExportRequest req = requestRepository.findDetailById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu yêu cầu xuất kho ID: " + requestId));

        if (req.getStatus() != StockExportRequestStatus.IN_PROGRESS && req.getStatus() != StockExportRequestStatus.PENDING) {
            throw new BusinessValidationException("Phiếu yêu cầu xuất kho đã được chốt hoặc từ chối trước đó.");
        }
        if (req.getExportBatchCount() == null || req.getExportBatchCount() <= 0) {
            throw new BusinessValidationException("Chưa có đợt xuất kho nào được thực hiện. Vui lòng xuất ít nhất 1 đợt hoặc chọn Từ chối phiếu.");
        }

        User adminUser = resolveUser(adminActor);
        String adminName = adminActor != null ? adminActor.getFullName() : "Admin";
        applyCompletionState(
                req,
                dto != null ? dto.getFulfillmentNote() : null,
                dto != null ? dto.getShortageReason() : null,
                adminUser,
                adminName
        );

        StockExportRequest saved = requestRepository.save(req);
        return StockExportRequestResponse.fromEntity(saved, true);
    }

    @Transactional
    public StockExportRequestResponse rejectRequest(Long requestId, String reason, CustomUserDetails adminActor) {
        StockExportRequest req = requestRepository.findDetailById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu yêu cầu xuất kho ID: " + requestId));

        if (req.getStatus() != StockExportRequestStatus.PENDING || (req.getExportBatchCount() != null && req.getExportBatchCount() > 0)) {
            throw new BusinessValidationException("Chỉ có thể từ chối phiếu xuất kho khi chưa thực hiện xuất đợt nào.");
        }
        if (!StringUtils.hasText(reason)) {
            throw new BusinessValidationException("Vui lòng nhập lý do từ chối phiếu yêu cầu xuất kho.");
        }

        User adminUser = resolveUser(adminActor);
        req.setStatus(StockExportRequestStatus.REJECTED);
        req.setRejectedReason(reason.trim());
        req.setCompletedBy(adminUser);
        req.setCompletedByName(adminActor != null ? adminActor.getFullName() : "Admin");
        req.setCompletedAt(OffsetDateTime.now(VN_ZONE));

        return StockExportRequestResponse.fromEntity(requestRepository.save(req), true);
    }

    @Transactional
    public StockExportRequestResponse confirmReceiptByStaff(Long requestId, EmployeeConfirmStockExportDto dto, CustomUserDetails staffActor) {
        StockExportRequest req = requestRepository.findDetailById(requestId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phiếu yêu cầu xuất kho ID: " + requestId));

        if (req.getStatus() != StockExportRequestStatus.ISSUED_FULL
                && req.getStatus() != StockExportRequestStatus.ISSUED_SHORT
                && req.getStatus() != StockExportRequestStatus.CONFIRMED_SHORT) {
            throw new BusinessValidationException("Chỉ có thể xác nhận nhận hàng sau khi Thủ kho/Admin đã chốt hoàn tất đợt xuất.");
        }

        String statusStr = dto.getConfirmedStatus().trim().toUpperCase();
        if (!"CONFIRMED_FULL".equals(statusStr) && !"CONFIRMED_SHORT".equals(statusStr)) {
            throw new BusinessValidationException("Trạng thái xác nhận không hợp lệ (chỉ chấp nhận CONFIRMED_FULL hoặc CONFIRMED_SHORT).");
        }
        if ("CONFIRMED_SHORT".equals(statusStr) && !StringUtils.hasText(dto.getConfirmNote())) {
            throw new BusinessValidationException("Khi báo nhận thiếu, vui lòng nhập ghi chú cụ thể phần nguyên liệu bị thiếu.");
        }

        User staffUser = resolveUser(staffActor);
        req.setEmployeeConfirmedStatus(statusStr);
        req.setEmployeeConfirmNote(StringUtils.hasText(dto.getConfirmNote()) ? dto.getConfirmNote().trim() : null);
        req.setEmployeeConfirmedBy(staffUser);
        req.setEmployeeConfirmedByName(staffActor != null ? staffActor.getFullName() : "Nhân sự");
        req.setEmployeeConfirmedAt(OffsetDateTime.now(VN_ZONE));
        req.setStatus(StockExportRequestStatus.valueOf(statusStr));

        return StockExportRequestResponse.fromEntity(requestRepository.save(req), true);
    }

    private void applyCompletionState(
            StockExportRequest req,
            String fulfillmentNote,
            String shortageReason,
            User adminUser,
            String adminName
    ) {
        boolean hasShortage = req.getItems().stream()
                .anyMatch(item -> item.getIssuedQuantity().compareTo(item.getRequestedQuantity()) < 0);

        if (hasShortage) {
            if (!StringUtils.hasText(shortageReason)) {
                throw new BusinessValidationException("Số lượng thực xuất chưa đủ so với yêu cầu. Vui lòng nhập rõ lý do xuất thiếu.");
            }
            req.setStatus(StockExportRequestStatus.ISSUED_SHORT);
            req.setShortageReason(shortageReason.trim());
        } else {
            req.setStatus(StockExportRequestStatus.ISSUED_FULL);
            req.setShortageReason(null);
        }

        req.setAdminFulfillmentNote(StringUtils.hasText(fulfillmentNote) ? fulfillmentNote.trim() : null);
        req.setCompletedBy(adminUser);
        req.setCompletedByName(adminName);
        req.setCompletedAt(OffsetDateTime.now(VN_ZONE));

        if (req.getOrder() != null) {
            stockReservationRepository.findByOrderIdForUpdate(req.getOrder().getId()).ifPresent(res -> {
                if (res.getStatus() == ReservationStatus.WEEKLY_COMMITTED) {
                    res.fulfill();
                    stockReservationRepository.save(res);
                }
            });
        }
    }

    private User resolveUser(CustomUserDetails actor) {
        if (actor == null || actor.getId() == null) return null;
        return userRepository.findById(actor.getId()).orElse(null);
    }
}
