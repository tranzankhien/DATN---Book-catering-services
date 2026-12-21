package com.banquethub.modules.reservations.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.catalog.entity.Ingredient;
import com.banquethub.modules.catalog.repository.IngredientRepository;
import com.banquethub.modules.inventory.dto.StockReceiptCreateRequest;
import com.banquethub.modules.inventory.dto.StockReceiptItemRequest;
import com.banquethub.modules.inventory.dto.StockReceiptResponse;
import com.banquethub.modules.inventory.repository.StockReceiptItemRepository;
import com.banquethub.modules.inventory.service.StockReceiptService;
import com.banquethub.modules.orders.entity.Order;
import com.banquethub.modules.reservations.dto.StockAvailabilityResponse;
import com.banquethub.modules.reservations.dto.StockReservationResponse;
import com.banquethub.modules.reservations.dto.WeeklyPurchaseScheduleRequest;
import com.banquethub.modules.reservations.entity.ReservationStatus;
import com.banquethub.modules.reservations.entity.StockReservation;
import com.banquethub.modules.reservations.entity.StockReservationItem;
import com.banquethub.modules.reservations.repository.StockReservationRepository;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.sql.Array;
import java.sql.PreparedStatement;
import java.sql.Timestamp;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.Collection;
import java.util.Collections;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class StockReservationService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");

    private final StockReservationRepository reservationRepository;
    private final IngredientRepository ingredientRepository;
    private final StockReceiptItemRepository stockReceiptItemRepository;
    private final StockReceiptService stockReceiptService;
    private final UserRepository userRepository;
    private final JdbcTemplate jdbcTemplate;

    public StockReservationService(
            StockReservationRepository reservationRepository,
            IngredientRepository ingredientRepository,
            StockReceiptItemRepository stockReceiptItemRepository,
            StockReceiptService stockReceiptService,
            UserRepository userRepository,
            JdbcTemplate jdbcTemplate
    ) {
        this.reservationRepository = reservationRepository;
        this.ingredientRepository = ingredientRepository;
        this.stockReceiptItemRepository = stockReceiptItemRepository;
        this.stockReceiptService = stockReceiptService;
        this.userRepository = userRepository;
        this.jdbcTemplate = jdbcTemplate;
    }

    @Transactional(readOnly = true)
    public BigDecimal getAvailableStock(Long ingredientId) {
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        LocalDate currentWeekStart = StockReservation.computeWeekStart(now);
        Ingredient ingredient = ingredientRepository.findById(ingredientId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nguyên liệu ID: " + ingredientId));
        BigDecimal physicalStock = ingredient.getCurrentStock();
        BigDecimal reservedStock = queryRemainingReservedByIds(
                List.of(ingredientId), currentWeekStart, "<=", now
        ).getOrDefault(ingredientId, BigDecimal.ZERO);
        BigDecimal available = physicalStock.subtract(reservedStock);
        return available.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : available;
    }

    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> getAvailableStocks(List<Long> ingredientIds) {
        return getAvailableStocks(ingredientIds, null);
    }

    @Transactional(readOnly = true)
    public Map<Long, BigDecimal> getAvailableStocks(List<Long> ingredientIds, OffsetDateTime eventDateTime) {
        if (ingredientIds == null || ingredientIds.isEmpty()) {
            return Collections.emptyMap();
        }
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        LocalDate currentWeekStart = StockReservation.computeWeekStart(now);
        LocalDate targetWeekStart = eventDateTime != null
                ? StockReservation.computeWeekStart(eventDateTime)
                : currentWeekStart;

        List<Ingredient> ingredients = ingredientRepository.findAllById(ingredientIds);
        if (!targetWeekStart.isAfter(currentWeekStart)) {
            Map<Long, BigDecimal> reservedMap = queryRemainingReservedByIds(
                    ingredientIds, currentWeekStart, "<=", now
            );
            Map<Long, BigDecimal> availableMap = new HashMap<>();
            for (Ingredient ing : ingredients) {
                BigDecimal physical = ing.getCurrentStock();
                BigDecimal reserved = reservedMap.getOrDefault(ing.getId(), BigDecimal.ZERO);
                BigDecimal available = physical.subtract(reserved);
                availableMap.put(ing.getId(), available.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : available);
            }
            return availableMap;
        }

        // Tuần tương lai: không trừ tồn kho vật lý tuần hiện tại; kiểm tra theo weeklySupplyCapacity (null = không giới hạn)
        Map<Long, BigDecimal> weekReservedMap = queryRemainingReservedByIds(
                ingredientIds, targetWeekStart, "=", now
        );
        Map<Long, BigDecimal> availableMap = new HashMap<>();
        for (Ingredient ing : ingredients) {
            if (ing.getWeeklySupplyCapacity() == null) {
                availableMap.put(ing.getId(), new BigDecimal("999999.000"));
            } else {
                BigDecimal used = weekReservedMap.getOrDefault(ing.getId(), BigDecimal.ZERO);
                BigDecimal rem = ing.getWeeklySupplyCapacity().subtract(used);
                availableMap.put(ing.getId(), rem.compareTo(BigDecimal.ZERO) < 0 ? BigDecimal.ZERO : rem);
            }
        }
        return availableMap;
    }

    @Transactional(readOnly = true)
    public List<StockAvailabilityResponse> getStockAvailabilityList() {
        return getStockAvailabilityList(null);
    }

    @Transactional(readOnly = true)
    public List<StockAvailabilityResponse> getStockAvailabilityList(LocalDate weekStartParam) {
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        LocalDate currentWeekStart = StockReservation.computeWeekStart(now);
        LocalDate selectedWeekStart = weekStartParam != null
                ? weekStartParam.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY))
                : currentWeekStart;
        LocalDate selectedWeekEnd = StockReservation.computeWeekEnd(selectedWeekStart);

        List<Ingredient> ingredients = ingredientRepository.findByActiveTrueOrderByNameAsc();
        if (ingredients.isEmpty()) {
            return Collections.emptyList();
        }

        List<Long> ids = ingredients.stream().map(Ingredient::getId).toList();
        Map<Long, BigDecimal> currentWeekMap = queryRemainingReservedByIds(ids, currentWeekStart, "<=", now);
        Map<Long, BigDecimal> futureWeeksMap = queryRemainingReservedByIds(ids, currentWeekStart, ">", now);
        Map<Long, BigDecimal> selectedWeekMap = !selectedWeekStart.isAfter(currentWeekStart)
                ? currentWeekMap
                : queryRemainingReservedByIds(ids, selectedWeekStart, "=", now);
        Map<Long, BigDecimal> priorFutureWeeksMap = selectedWeekStart.isAfter(currentWeekStart.plusWeeks(1))
                ? queryRemainingReservedBetweenWeeks(ids, currentWeekStart, selectedWeekStart, now)
                : Collections.emptyMap();

        Map<Long, BigDecimal> plannedMap = toBigDecimalMap(
                stockReceiptItemRepository.getPlannedDraftQuantitiesForWeek(ids, selectedWeekStart, selectedWeekEnd)
        );

        List<StockAvailabilityResponse> result = new ArrayList<>();
        for (Ingredient ing : ingredients) {
            BigDecimal physical = ing.getCurrentStock();
            BigDecimal curReserved = currentWeekMap.getOrDefault(ing.getId(), BigDecimal.ZERO);
            BigDecimal futureReserved = futureWeeksMap.getOrDefault(ing.getId(), BigDecimal.ZERO);
            BigDecimal selectedReserved = selectedWeekMap.getOrDefault(ing.getId(), BigDecimal.ZERO);
            BigDecimal plannedQty = plannedMap.getOrDefault(ing.getId(), BigDecimal.ZERO);

            BigDecimal available;
            BigDecimal needToPurchase;
            if (!selectedWeekStart.isAfter(currentWeekStart)) {
                available = physical.subtract(curReserved).max(BigDecimal.ZERO);
                needToPurchase = curReserved.subtract(physical).subtract(plannedQty).max(BigDecimal.ZERO);
            } else {
                available = ing.getWeeklySupplyCapacity() != null
                        ? ing.getWeeklySupplyCapacity().subtract(selectedReserved).max(BigDecimal.ZERO)
                        : physical.subtract(curReserved).max(BigDecimal.ZERO);
                BigDecimal priorFuture = priorFutureWeeksMap.getOrDefault(ing.getId(), BigDecimal.ZERO);
                BigDecimal carryOverPhysical = physical.subtract(curReserved).subtract(priorFuture).max(BigDecimal.ZERO);
                needToPurchase = selectedReserved.subtract(carryOverPhysical).subtract(plannedQty).max(BigDecimal.ZERO);
            }

            boolean isLow = available.compareTo(ing.getMinStockThreshold()) <= 0;

            StockAvailabilityResponse dto = new StockAvailabilityResponse(
                    ing.getId(),
                    ing.getCode(),
                    ing.getName(),
                    ing.getUnit(),
                    physical,
                    selectedReserved,
                    available,
                    ing.getMinStockThreshold(),
                    isLow
            );
            dto.setWeeklySupplyCapacity(ing.getWeeklySupplyCapacity());
            dto.setCurrentWeekReserved(curReserved);
            dto.setFutureWeeksReserved(futureReserved);
            dto.setPlannedReceiptQty(plannedQty);
            dto.setNeedToPurchase(needToPurchase.setScale(3, RoundingMode.HALF_UP));
            dto.setWeekStart(selectedWeekStart);
            dto.setWeekEnd(selectedWeekEnd);
            result.add(dto);
        }
        return result;
    }

    @Transactional
    public StockReceiptResponse schedulePurchaseForWeek(WeeklyPurchaseScheduleRequest request, CustomUserDetails actor) {
        LocalDate weekStart = request.getWeekStart().with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        LocalDate weekEnd = StockReservation.computeWeekEnd(weekStart);

        List<StockReceiptItemRequest> receiptItems = new ArrayList<>();
        if (request.getItems() != null && !request.getItems().isEmpty()) {
            List<Long> ingIds = request.getItems().stream().map(WeeklyPurchaseScheduleRequest.PurchaseItem::getIngredientId).toList();
            Map<Long, Ingredient> ingMap = ingredientRepository.findAllById(ingIds).stream()
                    .collect(Collectors.toMap(Ingredient::getId, Function.identity()));
            for (WeeklyPurchaseScheduleRequest.PurchaseItem pItem : request.getItems()) {
                Ingredient ing = ingMap.get(pItem.getIngredientId());
                if (ing == null) {
                    throw new ResourceNotFoundException("Không tìm thấy nguyên liệu ID: " + pItem.getIngredientId());
                }
                StockReceiptItemRequest itemReq = new StockReceiptItemRequest();
                itemReq.setIngredientId(ing.getId());
                itemReq.setQuantity(pItem.getQuantity());
                itemReq.setUnitPrice(pItem.getUnitPrice() != null
                        ? pItem.getUnitPrice()
                        : (ing.getAvgUnitCost() != null ? ing.getAvgUnitCost() : BigDecimal.ZERO));
                receiptItems.add(itemReq);
            }
        } else {
            List<StockAvailabilityResponse> availability = getStockAvailabilityList(weekStart);
            Map<Long, Ingredient> ingMap = ingredientRepository.findByActiveTrueOrderByNameAsc().stream()
                    .collect(Collectors.toMap(Ingredient::getId, Function.identity()));
            for (StockAvailabilityResponse row : availability) {
                if (row.getNeedToPurchase() != null && row.getNeedToPurchase().compareTo(BigDecimal.ZERO) > 0) {
                    Ingredient ing = ingMap.get(row.getIngredientId());
                    StockReceiptItemRequest itemReq = new StockReceiptItemRequest();
                    itemReq.setIngredientId(row.getIngredientId());
                    itemReq.setQuantity(row.getNeedToPurchase());
                    itemReq.setUnitPrice(ing != null && ing.getAvgUnitCost() != null ? ing.getAvgUnitCost() : BigDecimal.ZERO);
                    receiptItems.add(itemReq);
                }
            }
        }

        if (receiptItems.isEmpty()) {
            throw new BusinessValidationException("Tuần " + weekStart + " không có nguyên liệu nào thiếu cần lập phiếu nhập.");
        }

        StockReceiptCreateRequest createReq = new StockReceiptCreateRequest();
        createReq.setSupplierId(request.getSupplierId());
        LocalDate planned = request.getPlannedReceiptDate() != null ? request.getPlannedReceiptDate() : weekStart;
        createReq.setReceiptDate(planned);
        createReq.setPlannedReceiptDate(planned);
        createReq.setConfirmImmediately(false);
        createReq.setNote(StringUtils.hasText(request.getNote())
                ? request.getNote().trim()
                : String.format("Phiếu nhập dự kiến tuần (%s - %s)", weekStart, weekEnd));
        createReq.setItems(receiptItems);

        User currentUser = (actor != null && actor.getId() != null)
                ? userRepository.findById(actor.getId()).orElse(null)
                : null;
        return stockReceiptService.createReceipt(createReq, currentUser);
    }

    @Transactional
    public StockReservation checkAndReserveStock(Order order, Map<Long, BigDecimal> requiredIngredients) {
        if (requiredIngredients == null || requiredIngredients.isEmpty()) {
            return null;
        }

        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        LocalDate currentWeekStart = StockReservation.computeWeekStart(now);
        LocalDate orderWeekStart = StockReservation.computeWeekStart(order.getEventDateTime());
        LocalDate orderWeekEnd = StockReservation.computeWeekEnd(orderWeekStart);
        List<Long> sortedIds = requiredIngredients.keySet().stream().sorted().toList();

        // 1. Lock ingredients row-by-row in ascending order (PESSIMISTIC_WRITE) - LK-06 / BR-14
        List<Ingredient> lockedIngredients = ingredientRepository.findAllByIdInForUpdate(sortedIds);
        Map<Long, Ingredient> ingredientMap = lockedIngredients.stream()
                .collect(Collectors.toMap(Ingredient::getId, Function.identity()));

        boolean futureWeek = orderWeekStart.isAfter(currentWeekStart);

        if (!futureWeek) {
            // Tuần hiện tại: kiểm tra tồn kho vật lý trừ phần đang giữ vật lý tuần hiện tại
            Map<Long, BigDecimal> currentReservedMap = queryRemainingReservedByIds(sortedIds, currentWeekStart, "<=", now);
            List<String> shortages = new ArrayList<>();
            for (Long ingId : sortedIds) {
                Ingredient ing = ingredientMap.get(ingId);
                if (ing == null) {
                    throw new ResourceNotFoundException("Không tìm thấy nguyên liệu ID: " + ingId);
                }
                BigDecimal required = requiredIngredients.get(ingId);
                BigDecimal physical = ing.getCurrentStock();
                BigDecimal currentReserved = currentReservedMap.getOrDefault(ingId, BigDecimal.ZERO);
                BigDecimal available = physical.subtract(currentReserved);

                if (available.compareTo(required) < 0) {
                    shortages.add(String.format("- %s (%s): Cần %s %s, tồn khả dụng còn %s %s (tồn thực tế: %s, đang giữ: %s)",
                            ing.getName(), ing.getCode(),
                            required.stripTrailingZeros().toPlainString(), ing.getUnit(),
                            available.compareTo(BigDecimal.ZERO) < 0 ? "0" : available.stripTrailingZeros().toPlainString(), ing.getUnit(),
                            physical.stripTrailingZeros().toPlainString(),
                            currentReserved.stripTrailingZeros().toPlainString()
                    ));
                }
            }
            if (!shortages.isEmpty()) {
                throw new BusinessValidationException(
                        "Không thể tạo đơn đặt tiệc vì kho không đủ nguyên liệu khả dụng:\n" +
                        String.join("\n", shortages)
                );
            }
        } else {
            // Tuần tương lai: không chặn bởi current_stock; chỉ chặn nếu vượt weekly_supply_capacity (khi được cấu hình)
            Map<Long, BigDecimal> weekReservedMap = queryRemainingReservedByIds(sortedIds, orderWeekStart, "=", now);
            List<String> capacityErrors = new ArrayList<>();
            for (Long ingId : sortedIds) {
                Ingredient ing = ingredientMap.get(ingId);
                if (ing == null) {
                    throw new ResourceNotFoundException("Không tìm thấy nguyên liệu ID: " + ingId);
                }
                BigDecimal required = requiredIngredients.get(ingId);
                if (ing.getWeeklySupplyCapacity() != null) {
                    BigDecimal reservedInWeek = weekReservedMap.getOrDefault(ingId, BigDecimal.ZERO);
                    BigDecimal remainingCap = ing.getWeeklySupplyCapacity().subtract(reservedInWeek);
                    if (remainingCap.compareTo(required) < 0) {
                        capacityErrors.add(String.format(
                                "- %s (%s): Cần %s %s cho tuần %s -> %s, nhưng hạn mức tuần còn %s / %s %s (đã giữ: %s)",
                                ing.getName(), ing.getCode(),
                                required.stripTrailingZeros().toPlainString(), ing.getUnit(),
                                orderWeekStart, orderWeekEnd,
                                remainingCap.max(BigDecimal.ZERO).stripTrailingZeros().toPlainString(),
                                ing.getWeeklySupplyCapacity().stripTrailingZeros().toPlainString(),
                                ing.getUnit(),
                                reservedInWeek.stripTrailingZeros().toPlainString()
                        ));
                    }
                }
            }
            if (!capacityErrors.isEmpty()) {
                throw new BusinessValidationException(
                        "Không thể tạo đơn đặt tiệc vì vượt hạn mức cung ứng nguyên liệu theo tuần:\n" +
                        String.join("\n", capacityErrors)
                );
            }
        }

        // 4. Create StockReservation with weekly window
        StockReservation reservation = new StockReservation();
        reservation.setOrder(order);
        reservation.setStatus(ReservationStatus.ACTIVE);
        reservation.setExpiresAt(order.getPaymentExpiresAt());
        reservation.setEventWeekStart(orderWeekStart);
        reservation.setEventWeekEnd(orderWeekEnd);

        for (Long ingId : sortedIds) {
            Ingredient ing = ingredientMap.get(ingId);
            BigDecimal reqQty = requiredIngredients.get(ingId);
            StockReservationItem item = new StockReservationItem(reservation, ing, reqQty, ing.getUnit());
            reservation.addItem(item);
        }

        return reservationRepository.save(reservation);
    }

    @Transactional
    public void releaseReservationForOrder(Long orderId) {
        Optional<StockReservation> opt = reservationRepository.findByOrderId(orderId);
        if (opt.isPresent()) {
            StockReservation res = opt.get();
            if (res.getStatus() == ReservationStatus.ACTIVE || res.getStatus() == ReservationStatus.WEEKLY_COMMITTED) {
                res.release();
                reservationRepository.save(res);
            }
        }
    }

    @Transactional
    public void expireReservationForOrder(Long orderId) {
        Optional<StockReservation> opt = reservationRepository.findByOrderId(orderId);
        if (opt.isPresent()) {
            StockReservation res = opt.get();
            if (res.getStatus() == ReservationStatus.ACTIVE) {
                res.expire();
                reservationRepository.save(res);
            }
        }
    }

    @Transactional(readOnly = true)
    public Page<StockReservationResponse> searchAdminReservations(String keyword, ReservationStatus status, Pageable pageable) {
        return searchAdminReservations(keyword, status, null, pageable);
    }

    @Transactional(readOnly = true)
    public Page<StockReservationResponse> searchAdminReservations(
            String keyword,
            ReservationStatus status,
            LocalDate weekStart,
            Pageable pageable
    ) {
        String kw = (keyword != null && !keyword.trim().isEmpty()) ? keyword.trim() : null;
        return reservationRepository.searchReservations(kw, status, weekStart, pageable)
                .map(StockReservationResponse::fromEntity);
    }

    @Transactional(readOnly = true)
    public Optional<StockReservationResponse> getReservationByOrderId(Long orderId) {
        return reservationRepository.findByOrderId(orderId)
                .map(StockReservationResponse::fromEntity);
    }

    public Map<Long, BigDecimal> queryRemainingReservedByIds(
            Collection<Long> ids,
            LocalDate weekBoundary,
            String weekOperator,
            OffsetDateTime now
    ) {
        if (ids == null || ids.isEmpty()) {
            return Collections.emptyMap();
        }
        String op = switch (weekOperator) {
            case "=", "<=", ">", "<" -> weekOperator;
            default -> throw new IllegalArgumentException("Invalid operator: " + weekOperator);
        };
        String sql = "SELECT sri.ingredient_id, " +
                "COALESCE(SUM(GREATEST(sri.reserved_quantity - COALESCE(oic.qty, 0), 0)), 0) AS rem " +
                "FROM stock_reservation_items sri " +
                "JOIN stock_reservations sr ON sr.id = sri.reservation_id " +
                "LEFT JOIN ( " +
                "    SELECT order_id, ingredient_id, COALESCE(SUM(quantity_used), 0) AS qty " +
                "    FROM order_ingredient_consumptions " +
                "    WHERE restocked = FALSE " +
                "    GROUP BY order_id, ingredient_id " +
                ") oic ON oic.order_id = sr.order_id AND oic.ingredient_id = sri.ingredient_id " +
                "WHERE sr.event_week_start " + op + " ? " +
                "  AND (sr.status = 'WEEKLY_COMMITTED' OR (sr.status = 'ACTIVE' AND sr.expires_at > ?)) " +
                "  AND sri.ingredient_id = ANY(?) " +
                "GROUP BY sri.ingredient_id";
        Long[] idArr = ids.toArray(new Long[0]);
        Map<Long, BigDecimal> result = new HashMap<>();
        jdbcTemplate.query(con -> {
            PreparedStatement ps = con.prepareStatement(sql);
            ps.setObject(1, weekBoundary);
            ps.setTimestamp(2, Timestamp.from(now.toInstant()));
            Array sqlArray = con.createArrayOf("bigint", idArr);
            ps.setArray(3, sqlArray);
            return ps;
        }, rs -> {
            long ingId = rs.getLong(1);
            BigDecimal qty = rs.getBigDecimal(2);
            result.put(ingId, qty != null ? qty : BigDecimal.ZERO);
        });
        return result;
    }

    private Map<Long, BigDecimal> queryRemainingReservedBetweenWeeks(
            Collection<Long> ids,
            LocalDate afterExclusive,
            LocalDate beforeExclusive,
            OffsetDateTime now
    ) {
        if (ids == null || ids.isEmpty()) {
            return Collections.emptyMap();
        }
        String sql = "SELECT sri.ingredient_id, " +
                "COALESCE(SUM(GREATEST(sri.reserved_quantity - COALESCE(oic.qty, 0), 0)), 0) AS rem " +
                "FROM stock_reservation_items sri " +
                "JOIN stock_reservations sr ON sr.id = sri.reservation_id " +
                "LEFT JOIN ( " +
                "    SELECT order_id, ingredient_id, COALESCE(SUM(quantity_used), 0) AS qty " +
                "    FROM order_ingredient_consumptions " +
                "    WHERE restocked = FALSE " +
                "    GROUP BY order_id, ingredient_id " +
                ") oic ON oic.order_id = sr.order_id AND oic.ingredient_id = sri.ingredient_id " +
                "WHERE sr.event_week_start > ? AND sr.event_week_start < ? " +
                "  AND (sr.status = 'WEEKLY_COMMITTED' OR (sr.status = 'ACTIVE' AND sr.expires_at > ?)) " +
                "  AND sri.ingredient_id = ANY(?) " +
                "GROUP BY sri.ingredient_id";
        Long[] idArr = ids.toArray(new Long[0]);
        Map<Long, BigDecimal> result = new HashMap<>();
        jdbcTemplate.query(con -> {
            PreparedStatement ps = con.prepareStatement(sql);
            ps.setObject(1, afterExclusive);
            ps.setObject(2, beforeExclusive);
            ps.setTimestamp(3, Timestamp.from(now.toInstant()));
            Array sqlArray = con.createArrayOf("bigint", idArr);
            ps.setArray(4, sqlArray);
            return ps;
        }, rs -> {
            long ingId = rs.getLong(1);
            BigDecimal qty = rs.getBigDecimal(2);
            result.put(ingId, qty != null ? qty : BigDecimal.ZERO);
        });
        return result;
    }

    private Map<Long, BigDecimal> toBigDecimalMap(List<Object[]> rows) {
        Map<Long, BigDecimal> map = new HashMap<>();
        if (rows == null) return map;
        for (Object[] row : rows) {
            if (row != null && row.length >= 2 && row[0] != null) {
                Long ingId = row[0] instanceof Number ? ((Number) row[0]).longValue() : Long.valueOf(row[0].toString());
                BigDecimal val = BigDecimal.ZERO;
                if (row[1] instanceof BigDecimal bd) {
                    val = bd;
                } else if (row[1] instanceof Number num) {
                    val = BigDecimal.valueOf(num.doubleValue());
                }
                map.put(ingId, val);
            }
        }
        return map;
    }
}
