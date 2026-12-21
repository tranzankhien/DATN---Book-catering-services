package com.banquethub.modules.orders.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.modules.catalog.entity.Ingredient;
import com.banquethub.modules.catalog.repository.IngredientRepository;
import com.banquethub.modules.inventory.entity.MovementType;
import com.banquethub.modules.inventory.entity.ReferenceType;
import com.banquethub.modules.inventory.entity.StockExportRequest;
import com.banquethub.modules.inventory.entity.StockExportRequestStatus;
import com.banquethub.modules.inventory.entity.StockMovement;
import com.banquethub.modules.inventory.repository.StockExportRequestRepository;
import com.banquethub.modules.inventory.repository.StockMovementRepository;
import com.banquethub.modules.notifications.service.EmailOutboxService;
import com.banquethub.modules.orders.dto.AdminCancelAndRefundRequest;
import com.banquethub.modules.orders.dto.ApproveCancellationRequest;
import com.banquethub.modules.orders.dto.CancelOrderRequest;
import com.banquethub.modules.orders.dto.CancellationRequestResponse;
import com.banquethub.modules.orders.dto.CreateCancellationRequest;
import com.banquethub.modules.orders.dto.MarkRefundedRequest;
import com.banquethub.modules.orders.dto.OrderResponse;
import com.banquethub.modules.orders.dto.RejectCancellationRequest;
import com.banquethub.modules.orders.entity.CancellationRequestStatus;
import com.banquethub.modules.orders.entity.CancellationSource;
import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.orders.entity.OrderCancellationRequest;
import com.banquethub.modules.orders.entity.OrderStatus;
import com.banquethub.modules.orders.entity.OrderStatusHistory;
import com.banquethub.modules.orders.entity.PaymentStatus;
import com.banquethub.modules.orders.entity.RefundMethod;
import com.banquethub.modules.orders.entity.StockResolution;
import com.banquethub.modules.orders.repository.OrderCancellationRequestRepository;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.banquethub.modules.orders.repository.OrderStatusHistoryRepository;
import com.banquethub.modules.reservations.service.StockReservationService;
import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.vouchers.service.VoucherService;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class OrderCancellationService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final OrderRepository orderRepository;
    private final OrderCancellationRequestRepository cancellationRepository;
    private final OrderStatusHistoryRepository statusHistoryRepository;
    private final StockExportRequestRepository stockExportRequestRepository;
    private final IngredientRepository ingredientRepository;
    private final StockMovementRepository stockMovementRepository;
    private final StockReservationService reservationService;
    private final VoucherService voucherService;
    private final EmailOutboxService emailOutboxService;
    private final OrderService orderService;
    private final JdbcTemplate jdbcTemplate;
    private final TransactionTemplate transactionTemplate;

    public OrderCancellationService(
            OrderRepository orderRepository,
            OrderCancellationRequestRepository cancellationRepository,
            OrderStatusHistoryRepository statusHistoryRepository,
            StockExportRequestRepository stockExportRequestRepository,
            IngredientRepository ingredientRepository,
            StockMovementRepository stockMovementRepository,
            StockReservationService reservationService,
            VoucherService voucherService,
            EmailOutboxService emailOutboxService,
            OrderService orderService,
            JdbcTemplate jdbcTemplate,
            PlatformTransactionManager transactionManager
    ) {
        this.orderRepository = orderRepository;
        this.cancellationRepository = cancellationRepository;
        this.statusHistoryRepository = statusHistoryRepository;
        this.stockExportRequestRepository = stockExportRequestRepository;
        this.ingredientRepository = ingredientRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.reservationService = reservationService;
        this.voucherService = voucherService;
        this.emailOutboxService = emailOutboxService;
        this.orderService = orderService;
        this.jdbcTemplate = jdbcTemplate;
        this.transactionTemplate = new TransactionTemplate(transactionManager);
    }

    @Transactional
    public CancellationRequestResponse submitCustomerRequest(Long orderId, CreateCancellationRequest req, User actor) {
        if (actor == null || actor.getRole() != Role.ROLE_USER) {
            throw new AccessDeniedException("Chỉ khách hàng chủ đơn mới có thể gửi yêu cầu hủy đơn.");
        }
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng ID: " + orderId));
        if (order.getUser() == null || !order.getUser().getId().equals(actor.getId())) {
            throw new AccessDeniedException("Bạn không có quyền gửi yêu cầu hủy đơn hàng của người khác.");
        }
        if (order.getOrderStatus() != OrderStatus.PAID && order.getOrderStatus() != OrderStatus.PREPARING) {
            throw new BusinessValidationException("Chỉ có thể gửi yêu cầu hủy khi đơn đang ở trạng thái Đã thanh toán hoặc Đang chuẩn bị.");
        }
        if (order.getPaymentStatus() != PaymentStatus.PAID) {
            throw new BusinessValidationException("Đơn hàng chưa ở trạng thái thanh toán hợp lệ để yêu cầu hoàn tiền.");
        }
        if (cancellationRepository.existsByOrderIdAndStatusIn(orderId,
                List.of(CancellationRequestStatus.PENDING_REVIEW, CancellationRequestStatus.APPROVED_REFUND_PENDING))) {
            throw new DataIntegrityViolationException("Đơn hàng đã có yêu cầu hủy đang chờ xử lý.");
        }

        OrderCancellationRequest ocr = new OrderCancellationRequest();
        ocr.setOrder(order);
        ocr.setRequestedBy(actor);
        ocr.setSource(CancellationSource.CUSTOMER);
        ocr.setStatus(CancellationRequestStatus.PENDING_REVIEW);
        ocr.setReason(req.getReason().trim());
        ocr.setStockResolution(StockResolution.NONE);
        ocr.setRefundAmount(order.getTotalAmount());
        ocr.setRefundRequestId("RF-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase());

        OrderCancellationRequest saved = cancellationRepository.saveAndFlush(ocr);
        boolean hasExports = !stockExportRequestRepository.findByOrderId(orderId).isEmpty();
        return CancellationRequestResponse.fromEntity(saved, hasExports);
    }

    @Transactional(readOnly = true)
    public List<CancellationRequestResponse> getOrderRequests(Long orderId, User actor) {
        if (actor == null) {
            throw new AccessDeniedException("Vui lòng đăng nhập.");
        }
        Order order = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng ID: " + orderId));
        if (actor.getRole() == Role.ROLE_USER) {
            if (order.getUser() == null || !order.getUser().getId().equals(actor.getId())) {
                throw new AccessDeniedException("Bạn không có quyền xem yêu cầu hủy của đơn hàng khác.");
            }
        } else if (actor.getRole() != Role.ROLE_ADMIN && actor.getRole() != Role.ROLE_EMPLOYEE) {
            throw new AccessDeniedException("Không có quyền truy cập.");
        }
        boolean hasExports = !stockExportRequestRepository.findByOrderId(orderId).isEmpty();
        return cancellationRepository.findByOrderIdOrderByCreatedAtDesc(orderId).stream()
                .map(r -> CancellationRequestResponse.fromEntity(r, hasExports))
                .toList();
    }

    @Transactional(readOnly = true)
    public Page<CancellationRequestResponse> searchAdmin(CancellationRequestStatus status, Pageable pageable) {
        return cancellationRepository.searchAdmin(status, pageable)
                .map(r -> {
                    boolean hasExports = r.getOrder() != null && !stockExportRequestRepository.findByOrderId(r.getOrder().getId()).isEmpty();
                    return CancellationRequestResponse.fromEntity(r, hasExports);
                });
    }

    @Transactional
    public CancellationRequestResponse approveRequest(Long reqId, ApproveCancellationRequest dto, User admin) {
        if (admin == null || admin.getRole() != Role.ROLE_ADMIN) {
            throw new AccessDeniedException("Chỉ Quản trị viên mới có quyền duyệt yêu cầu hủy đơn.");
        }
        Long orderId = jdbcTemplate.query("SELECT order_id FROM order_cancellation_requests WHERE id = ?",
                        (rs, n) -> rs.getLong(1), reqId).stream().findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hủy ID: " + reqId));

        // LK-02: Luôn khóa orders trước order_cancellation_requests
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng ID: " + orderId));
        OrderCancellationRequest ocr = cancellationRepository.findByIdForUpdate(reqId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hủy ID: " + reqId));

        if (ocr.getStatus() != CancellationRequestStatus.PENDING_REVIEW) {
            throw new DataIntegrityViolationException("Yêu cầu hủy này đã được xử lý trước đó.");
        }

        return executeApproveAndCancel(order, ocr, dto.getDecisionNote(), dto.getStockResolution(),
                dto.getRefundAmount(), dto.isRefundNow(), dto.getRefundMethod(), dto.getRefundReference(), admin);
    }

    @Transactional
    public CancellationRequestResponse rejectRequest(Long reqId, RejectCancellationRequest dto, User admin) {
        if (admin == null || admin.getRole() != Role.ROLE_ADMIN) {
            throw new AccessDeniedException("Chỉ Quản trị viên mới có quyền từ chối yêu cầu hủy đơn.");
        }
        Long orderId = jdbcTemplate.query("SELECT order_id FROM order_cancellation_requests WHERE id = ?",
                        (rs, n) -> rs.getLong(1), reqId).stream().findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hủy ID: " + reqId));

        // LK-02: Khóa orders trước order_cancellation_requests
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng ID: " + orderId));
        OrderCancellationRequest ocr = cancellationRepository.findByIdForUpdate(reqId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hủy ID: " + reqId));

        if (ocr.getStatus() != CancellationRequestStatus.PENDING_REVIEW) {
            throw new DataIntegrityViolationException("Yêu cầu hủy này không còn ở trạng thái Chờ duyệt.");
        }

        ocr.setStatus(CancellationRequestStatus.REJECTED);
        ocr.setDecisionNote(dto.getDecisionNote().trim());
        ocr.setHandledBy(admin);
        OrderCancellationRequest saved = cancellationRepository.saveAndFlush(ocr);

        emailOutboxService.enqueueForCancellation(order, saved, "CANCELLATION_REJECTED");
        boolean hasExports = !stockExportRequestRepository.findByOrderId(orderId).isEmpty();
        return CancellationRequestResponse.fromEntity(saved, hasExports);
    }

    @Transactional
    public CancellationRequestResponse markRefunded(Long reqId, MarkRefundedRequest dto, User admin) {
        if (admin == null || admin.getRole() != Role.ROLE_ADMIN) {
            throw new AccessDeniedException("Chỉ Quản trị viên mới có quyền xác nhận hoàn tiền.");
        }
        Long orderId = jdbcTemplate.query("SELECT order_id FROM order_cancellation_requests WHERE id = ?",
                        (rs, n) -> rs.getLong(1), reqId).stream().findFirst()
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hủy ID: " + reqId));

        // LK-02: Khóa orders trước order_cancellation_requests
        Order order = orderRepository.findByIdForUpdate(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng ID: " + orderId));
        OrderCancellationRequest ocr = cancellationRepository.findByIdForUpdate(reqId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy yêu cầu hủy ID: " + reqId));

        if (ocr.getStatus() != CancellationRequestStatus.APPROVED_REFUND_PENDING) {
            throw new BusinessValidationException("Chỉ xác nhận hoàn tiền được cho yêu cầu đang ở trạng thái Chờ hoàn tiền.");
        }

        if (dto.getRefundMethod() == RefundMethod.BANK_TRANSFER
                && ocr.getRefundAmount().compareTo(BigDecimal.ZERO) > 0
                && (dto.getRefundReference() == null || dto.getRefundReference().isBlank())) {
            throw new BusinessValidationException("Vui lòng nhập mã tham chiếu giao dịch chuyển khoản hoàn tiền.");
        }

        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        ocr.setStatus(CancellationRequestStatus.REFUNDED);
        ocr.setRefundMethod(dto.getRefundMethod());
        ocr.setRefundReference(dto.getRefundReference() != null ? dto.getRefundReference().trim() : null);
        if (dto.getDecisionNote() != null && !dto.getDecisionNote().isBlank()) {
            ocr.setDecisionNote(dto.getDecisionNote().trim());
        }
        ocr.setHandledBy(admin);
        ocr.setRefundedAt(now);
        OrderCancellationRequest saved = cancellationRepository.saveAndFlush(ocr);

        order.setPaymentStatus(PaymentStatus.REFUNDED);
        orderRepository.save(order);
        statusHistoryRepository.save(new OrderStatusHistory(
                order, OrderStatus.CANCELLED, OrderStatus.CANCELLED, admin, admin.getFullName(),
                "Đã xác nhận hoàn tiền " + ocr.getRefundAmount() + " VNĐ (" + dto.getRefundMethod() + ")"
        ));

        emailOutboxService.enqueueForCancellation(order, saved, "REFUND_CONFIRMED");
        boolean hasExports = !stockExportRequestRepository.findByOrderId(orderId).isEmpty();
        return CancellationRequestResponse.fromEntity(saved, hasExports);
    }

    public CancellationRequestResponse adminCancelAndRefund(Long orderId, AdminCancelAndRefundRequest dto, User admin) {
        if (admin == null || admin.getRole() != Role.ROLE_ADMIN) {
            throw new AccessDeniedException("Chỉ Quản trị viên mới có quyền hủy và hoàn tiền đơn hàng.");
        }
        Order preOrder = orderRepository.findById(orderId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng ID: " + orderId));
        if (preOrder.getOrderStatus() == OrderStatus.PENDING_PAYMENT) {
            CancelOrderRequest cancelReq = new CancelOrderRequest();
            cancelReq.setReason(dto.getReason());
            OrderResponse cancelled = orderService.cancelOrder(orderId, cancelReq, admin);
            return CancellationRequestResponse.fromDirectPendingCancel(cancelled, admin, dto.getReason());
        }

        return transactionTemplate.execute(status -> {
            Order order = orderRepository.findByIdForUpdate(orderId)
                    .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy đơn hàng ID: " + orderId));
            if (order.getOrderStatus() != OrderStatus.PAID && order.getOrderStatus() != OrderStatus.PREPARING) {
                throw new BusinessValidationException("Không thể hủy và hoàn tiền đơn ở trạng thái: " + order.getOrderStatus());
            }
            if (cancellationRepository.existsByOrderIdAndStatusIn(orderId,
                    List.of(CancellationRequestStatus.PENDING_REVIEW, CancellationRequestStatus.APPROVED_REFUND_PENDING))) {
                throw new DataIntegrityViolationException("Đơn hàng đã có yêu cầu hủy đang mở.");
            }

            BigDecimal refundAmount = dto.getRefundAmount() != null ? dto.getRefundAmount() : order.getTotalAmount();
            StockResolution resolution = dto.getStockResolution() != null ? dto.getStockResolution() : StockResolution.RESTOCK_INGREDIENTS;

            OrderCancellationRequest ocr = new OrderCancellationRequest();
            ocr.setOrder(order);
            ocr.setRequestedBy(admin);
            ocr.setHandledBy(admin);
            ocr.setSource(CancellationSource.ADMIN);
            ocr.setStatus(CancellationRequestStatus.PENDING_REVIEW);
            ocr.setReason(dto.getReason().trim());
            ocr.setRefundRequestId("RF-" + UUID.randomUUID().toString().replace("-", "").substring(0, 16).toUpperCase());
            ocr = cancellationRepository.saveAndFlush(ocr);

            return executeApproveAndCancel(order, ocr, dto.getDecisionNote(), resolution,
                    refundAmount, dto.isRefundNow(), dto.getRefundMethod(), dto.getRefundReference(), admin);
        });
    }

    private CancellationRequestResponse executeApproveAndCancel(
            Order order,
            OrderCancellationRequest ocr,
            String decisionNote,
            StockResolution resolution,
            BigDecimal refundAmount,
            boolean refundNow,
            RefundMethod refundMethod,
            String refundReference,
            User admin
    ) {
        if (refundAmount == null || refundAmount.compareTo(BigDecimal.ZERO) < 0
                || refundAmount.compareTo(order.getTotalAmount()) > 0) {
            throw new BusinessValidationException("Số tiền hoàn phải nằm trong khoảng từ 0 đến tổng tiền đơn hàng (" + order.getTotalAmount() + ").");
        }
        if (resolution != StockResolution.RESTOCK_INGREDIENTS && resolution != StockResolution.ABSORB_COST) {
            throw new BusinessValidationException("Phương án xử lý kho phải là RESTOCK_INGREDIENTS hoặc ABSORB_COST.");
        }
        boolean immediateRefund = refundNow || refundAmount.compareTo(BigDecimal.ZERO) == 0;
        if (immediateRefund && refundAmount.compareTo(BigDecimal.ZERO) > 0
                && refundMethod == RefundMethod.BANK_TRANSFER
                && (refundReference == null || refundReference.isBlank())) {
            throw new BusinessValidationException("Vui lòng nhập mã tham chiếu chuyển khoản khi hoàn tiền ngay.");
        }

        // LK-04: Rollback voucher trước khi khóa ingredients
        voucherService.rollbackVoucherUsage(order);

        // Đóng các phiếu xuất kho còn mở cho cả hai nhánh RESTOCK_INGREDIENTS & ABSORB_COST
        List<StockExportRequest> exportRequests = stockExportRequestRepository.findByOrderId(order.getId());
        for (StockExportRequest ser : exportRequests) {
            if (ser.getStatus() == StockExportRequestStatus.PENDING) {
                ser.setStatus(StockExportRequestStatus.REJECTED);
                ser.setRejectedReason("Đơn tiệc đã được duyệt hủy.");
                stockExportRequestRepository.save(ser);
            } else if (ser.getStatus() == StockExportRequestStatus.IN_PROGRESS) {
                ser.setStatus(StockExportRequestStatus.CANCELLED);
                ser.setRejectedReason("Đơn tiệc đã được duyệt hủy giữa các đợt xuất kho.");
                stockExportRequestRepository.save(ser);
            }
        }

        // Hoàn trả tồn kho nếu chọn RESTOCK_INGREDIENTS
        if (resolution == StockResolution.RESTOCK_INGREDIENTS) {
            restockOrderConsumptions(order, admin);
            reservationService.releaseReservationForOrder(order.getId());
        } else {
            reservationService.releaseReservationForOrder(order.getId());
        }

        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        OrderStatus previousStatus = order.getOrderStatus();
        order.setOrderStatus(OrderStatus.CANCELLED);
        order.setCancellationReason(ocr.getReason());
        order.setCancelledAt(now);
        order.setCancelledBy(admin);
        if (immediateRefund) {
            order.setPaymentStatus(PaymentStatus.REFUNDED);
        }
        orderRepository.save(order);

        statusHistoryRepository.save(new OrderStatusHistory(
                order, previousStatus, OrderStatus.CANCELLED, admin, admin.getFullName(),
                "Duyệt hủy đơn (" + resolution + ")" + (immediateRefund ? " & hoàn tiền " + refundAmount + " VNĐ" : " - chờ hoàn tiền")
        ));

        ocr.setStatus(immediateRefund ? CancellationRequestStatus.REFUNDED : CancellationRequestStatus.APPROVED_REFUND_PENDING);
        ocr.setDecisionNote(decisionNote != null && !decisionNote.isBlank() ? decisionNote.trim() : null);
        ocr.setStockResolution(resolution);
        ocr.setRefundAmount(refundAmount);
        ocr.setRefundMethod(refundMethod);
        ocr.setRefundReference(refundReference != null && !refundReference.isBlank() ? refundReference.trim() : null);
        ocr.setHandledBy(admin);
        ocr.setRefundRequestedAt(now);
        if (immediateRefund) {
            ocr.setRefundedAt(now);
        }
        OrderCancellationRequest saved = cancellationRepository.saveAndFlush(ocr);

        emailOutboxService.enqueueForCancellation(order, saved, immediateRefund ? "REFUND_CONFIRMED" : "ORDER_CANCELLED");
        return CancellationRequestResponse.fromEntity(saved, !exportRequests.isEmpty());
    }

    private void restockOrderConsumptions(Order order, User admin) {
        List<Map<String, Object>> rows = jdbcTemplate.queryForList(
                "SELECT id, ingredient_id, quantity_used, unit_cost_snapshot FROM order_ingredient_consumptions WHERE order_id = ? AND restocked = FALSE ORDER BY ingredient_id ASC",
                order.getId()
        );
        if (rows.isEmpty()) {
            return;
        }
        Set<Long> ingredientIds = rows.stream()
                .map(r -> ((Number) r.get("ingredient_id")).longValue())
                .collect(Collectors.toSet());
        // LK-04: Khóa ingredients tăng dần theo ID
        Map<Long, Ingredient> lockedIngredients = ingredientRepository.findAllByIdInForUpdate(ingredientIds).stream()
                .collect(Collectors.toMap(Ingredient::getId, Function.identity()));

        for (Map<String, Object> row : rows) {
            Long oicId = ((Number) row.get("id")).longValue();
            Long ingId = ((Number) row.get("ingredient_id")).longValue();
            BigDecimal restockQty = new BigDecimal(row.get("quantity_used").toString());
            BigDecimal unitCostSnapshot = new BigDecimal(row.get("unit_cost_snapshot").toString());

            Ingredient ing = lockedIngredients.get(ingId);
            if (ing == null || restockQty.compareTo(BigDecimal.ZERO) <= 0) {
                continue;
            }
            BigDecimal oldStock = ing.getCurrentStock() != null ? ing.getCurrentStock() : BigDecimal.ZERO;
            BigDecimal oldAvg = ing.getAvgUnitCost() != null ? ing.getAvgUnitCost() : BigDecimal.ZERO;
            BigDecimal newStock = oldStock.add(restockQty).setScale(3, RoundingMode.HALF_UP);
            BigDecimal newAvg = newStock.compareTo(BigDecimal.ZERO) > 0
                    ? oldStock.multiply(oldAvg).add(restockQty.multiply(unitCostSnapshot))
                        .divide(newStock, 4, RoundingMode.HALF_UP)
                    : BigDecimal.ZERO.setScale(4, RoundingMode.HALF_UP);

            ing.setCurrentStock(newStock);
            ing.setAvgUnitCost(newAvg);
            ingredientRepository.save(ing);

            StockMovement movement = new StockMovement();
            movement.setIngredient(ing);
            movement.setMovementType(MovementType.ADJUSTMENT);
            movement.setQuantityChange(restockQty);
            movement.setStockBefore(oldStock);
            movement.setStockAfter(newStock);
            movement.setUnitCost(unitCostSnapshot);
            movement.setAvgCostBefore(oldAvg);
            movement.setAvgCostAfter(newAvg);
            movement.setReferenceType(ReferenceType.ORDER_CANCELLATION);
            movement.setReferenceId(order.getId());
            movement.setReferenceCode(order.getOrderCode());
            movement.setNote("Hoàn trả tồn kho khi hủy đơn " + order.getOrderCode());
            movement.setPerformedBy(admin);
            movement.setPerformedByName(admin.getFullName());
            stockMovementRepository.save(movement);

            jdbcTemplate.update("UPDATE order_ingredient_consumptions SET restocked = TRUE WHERE id = ?", oicId);
        }
    }
}
