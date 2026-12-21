package com.banquethub.modules.savedmenus.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.entity.DishStatus;
import com.banquethub.modules.catalog.repository.DishRepository;
import com.banquethub.modules.orders.service.BookingSettingsService;
import com.banquethub.modules.orders.service.TableScalingUtils;
import com.banquethub.modules.savedmenus.dto.SavedMenuItemRequest;
import com.banquethub.modules.savedmenus.dto.SavedMenuItemResponse;
import com.banquethub.modules.savedmenus.dto.SavedMenuResponse;
import com.banquethub.modules.savedmenus.dto.UpsertSavedMenuRequest;
import com.banquethub.modules.savedmenus.entity.CustomerSavedMenu;
import com.banquethub.modules.savedmenus.entity.CustomerSavedMenuItem;
import com.banquethub.modules.savedmenus.repository.CustomerSavedMenuRepository;
import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CustomerSavedMenuService {

    private final CustomerSavedMenuRepository savedMenuRepository;
    private final DishRepository dishRepository;
    private final UserRepository userRepository;
    private BookingSettingsService bookingSettingsService;

    @Autowired(required = false)
    public void setBookingSettingsService(BookingSettingsService bookingSettingsService) {
        this.bookingSettingsService = bookingSettingsService;
    }

    public CustomerSavedMenuService(
            CustomerSavedMenuRepository savedMenuRepository,
            DishRepository dishRepository,
            UserRepository userRepository
    ) {
        this.savedMenuRepository = savedMenuRepository;
        this.dishRepository = dishRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<SavedMenuResponse> getMySavedMenus(Long userId) {
        return savedMenuRepository.findByUserIdOrderByUpdatedAtDesc(userId).stream()
                .map(this::toResponse)
                .toList();
    }

    @Transactional(readOnly = true)
    public SavedMenuResponse getMySavedMenuById(Long id, Long userId) {
        CustomerSavedMenu menu = findOwnedMenu(id, userId);
        return toResponse(menu);
    }

    @Transactional
    public SavedMenuResponse createSavedMenu(UpsertSavedMenuRequest request, Long userId) {
        User owner = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản người dùng."));
        if (owner.getRole() != Role.ROLE_USER) {
            throw new AccessDeniedException("Chỉ tài khoản Khách hàng mới có quyền lưu thực đơn cá nhân.");
        }

        int resolvedTables = request.getDefaultTableCount() != null ? request.getDefaultTableCount() : 5;
        Integer rawGuestsPerTable = request.getDefaultGuestsPerTable();
        int resolvedGuestsPerTable = TableScalingUtils.normalizeGuestsPerTable(rawGuestsPerTable);
        int resolvedGuests = request.getDefaultGuestCount() != null
                ? request.getDefaultGuestCount()
                : resolvedTables * resolvedGuestsPerTable;
        TableScalingUtils.validateGuestCount(resolvedTables, rawGuestsPerTable, resolvedGuests);
        validateItems(request.getItems());

        CustomerSavedMenu menu = new CustomerSavedMenu();
        menu.setUser(owner);
        menu.setName(request.getName().trim());
        menu.setNote(request.getNote() != null ? request.getNote().trim() : null);
        menu.setDefaultTableCount(resolvedTables);
        menu.setDefaultGuestCount(resolvedGuests);
        menu.setDefaultGuestsPerTable(resolvedGuestsPerTable);
        menu.setSource(request.getSource() != null ? request.getSource() : "MANUAL");

        populateItems(menu, request.getItems(), Set.of());

        CustomerSavedMenu saved = savedMenuRepository.save(menu);
        return toResponse(saved);
    }

    @Transactional
    public SavedMenuResponse updateSavedMenu(Long id, UpsertSavedMenuRequest request, Long userId) {
        CustomerSavedMenu menu = findOwnedMenu(id, userId);
        int prevTables = menu.getDefaultTableCount() != null ? menu.getDefaultTableCount() : 5;
        int prevGuestsPerTable = menu.getDefaultGuestsPerTable() != null ? menu.getDefaultGuestsPerTable() : 6;
        int resolvedTables = request.getDefaultTableCount() != null
                ? request.getDefaultTableCount()
                : prevTables;
        Integer rawGuestsPerTable = request.getDefaultGuestsPerTable();
        int resolvedGuestsPerTable;
        if (rawGuestsPerTable != null) {
            resolvedGuestsPerTable = TableScalingUtils.normalizeGuestsPerTable(rawGuestsPerTable);
        } else if (prevGuestsPerTable != 10
                && request.getDefaultGuestCount() != null
                && request.getDefaultGuestCount() >= resolvedTables * 8
                && request.getDefaultGuestCount() <= resolvedTables * 12) {
            resolvedGuestsPerTable = 10;
        } else {
            resolvedGuestsPerTable = prevGuestsPerTable;
        }
        boolean tableConfigChanged = resolvedTables != prevTables || resolvedGuestsPerTable != prevGuestsPerTable;
        int resolvedGuests;
        if (request.getDefaultGuestCount() != null) {
            resolvedGuests = request.getDefaultGuestCount();
        } else if (tableConfigChanged || menu.getDefaultGuestCount() == null) {
            resolvedGuests = resolvedTables * resolvedGuestsPerTable;
        } else {
            resolvedGuests = menu.getDefaultGuestCount();
        }
        TableScalingUtils.validateGuestCount(resolvedTables, resolvedGuestsPerTable, resolvedGuests);
        validateItems(request.getItems());

        Set<Long> existingDishIds = menu.getItems().stream()
                .map(i -> i.getDish() != null ? i.getDish().getId() : null)
                .filter(java.util.Objects::nonNull)
                .collect(Collectors.toSet());

        menu.setName(request.getName().trim());
        menu.setNote(request.getNote() != null ? request.getNote().trim() : null);
        menu.setDefaultTableCount(resolvedTables);
        menu.setDefaultGuestCount(resolvedGuests);
        menu.setDefaultGuestsPerTable(resolvedGuestsPerTable);

        menu.clearItems();
        savedMenuRepository.flush();
        populateItems(menu, request.getItems(), existingDishIds);

        CustomerSavedMenu saved = savedMenuRepository.save(menu);
        return toResponse(saved);
    }

    @Transactional
    public void deleteSavedMenu(Long id, Long userId) {
        CustomerSavedMenu menu = findOwnedMenu(id, userId);
        savedMenuRepository.delete(menu);
    }

    private CustomerSavedMenu findOwnedMenu(Long id, Long userId) {
        CustomerSavedMenu menu = savedMenuRepository.findWithItemsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy thực đơn cá nhân với ID: " + id));
        if (!menu.getUser().getId().equals(userId)) {
            throw new AccessDeniedException("Bạn không có quyền truy cập thực đơn cá nhân của người dùng khác.");
        }
        return menu;
    }

    private void validateTableAndGuest(Integer tableCount, Integer guestCount) {
        if (tableCount != null && guestCount != null) {
            int minGuests = tableCount * 4;
            int maxGuests = tableCount * 15;
            if (guestCount < minGuests || guestCount > maxGuests) {
                throw new BusinessValidationException(String.format(
                        "Số lượng khách (%d khách) không phù hợp với %d bàn (quy chuẩn từ %d đến %d khách).",
                        guestCount, tableCount, minGuests, maxGuests
                ));
            }
        }
    }

    private void validateItems(List<SavedMenuItemRequest> items) {
        if (items == null || items.isEmpty()) {
            throw new BusinessValidationException("Thực đơn cá nhân phải có ít nhất 01 món ăn.");
        }
        Set<Long> dishIds = new HashSet<>();
        for (SavedMenuItemRequest item : items) {
            if (item.getDishId() == null) {
                throw new BusinessValidationException("Món ăn không được để trống.");
            }
            if (item.getQuantityPerTable() == null || item.getQuantityPerTable() <= 0) {
                throw new BusinessValidationException("Số lượng món mỗi bàn phải từ 1 trở lên.");
            }
            if (!dishIds.add(item.getDishId())) {
                throw new BusinessValidationException("Món ăn không được trùng lặp trong thực đơn cá nhân.");
            }
        }
    }

    private void populateItems(CustomerSavedMenu menu, List<SavedMenuItemRequest> items, Set<Long> existingDishIds) {
        List<Long> dishIds = items.stream().map(SavedMenuItemRequest::getDishId).toList();
        Map<Long, Dish> dishMap = dishRepository.findAllById(dishIds).stream()
                .collect(Collectors.toMap(Dish::getId, Function.identity()));

        int order = 1;
        for (SavedMenuItemRequest req : items) {
            Dish dish = dishMap.get(req.getDishId());
            if (dish == null) {
                throw new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + req.getDishId());
            }
            boolean dishAvailable = dish.getStatus() == DishStatus.ACTIVE
                    && dish.getCategory() != null
                    && dish.getCategory().isActive();
            if (!dishAvailable && !existingDishIds.contains(dish.getId())) {
                throw new BusinessValidationException("Món '" + dish.getName() + "' hiện đang ngừng phục vụ hoặc thuộc danh mục đã ẩn, không thể lưu mới vào thực đơn.");
            }

            CustomerSavedMenuItem item = new CustomerSavedMenuItem();
            item.setDish(dish);
            item.setQuantityPerTable(req.getQuantityPerTable());
            item.setDisplayOrder(req.getDisplayOrder() != null && req.getDisplayOrder() > 0 ? req.getDisplayOrder() : order++);
            menu.addItem(item);
        }
    }

    private SavedMenuResponse toResponse(CustomerSavedMenu menu) {
        SavedMenuResponse resp = new SavedMenuResponse();
        resp.setId(menu.getId());
        resp.setUserId(menu.getUser().getId());
        resp.setName(menu.getName());
        resp.setNote(menu.getNote());
        resp.setDefaultTableCount(menu.getDefaultTableCount());
        resp.setDefaultGuestCount(menu.getDefaultGuestCount());
        int guestsPerTable = menu.getDefaultGuestsPerTable() != null && menu.getDefaultGuestsPerTable() == 10 ? 10 : 6;
        resp.setDefaultGuestsPerTable(guestsPerTable);
        BigDecimal pricePct = bookingSettingsService != null
                ? bookingSettingsService.getTable10PriceIncreasePercent()
                : TableScalingUtils.DEFAULT_INCREASE_PERCENT;
        resp.setSource(menu.getSource());
        resp.setCreatedAt(menu.getCreatedAt());
        resp.setUpdatedAt(menu.getUpdatedAt());

        List<SavedMenuItemResponse> itemResponses = new ArrayList<>();
        List<String> warnings = new ArrayList<>();
        BigDecimal activePricePerTable = BigDecimal.ZERO;
        int activeCount = 0;
        boolean hasHidden = false;

        for (CustomerSavedMenuItem item : menu.getItems()) {
            Dish dish = item.getDish();
            boolean isActive = dish != null
                    && dish.getStatus() == DishStatus.ACTIVE
                    && dish.getCategory() != null
                    && dish.getCategory().isActive();

            SavedMenuItemResponse ir = new SavedMenuItemResponse();
            ir.setId(item.getId());
            if (dish != null) {
                ir.setDishId(dish.getId());
                ir.setDishCode(dish.getCode());
                ir.setDishName(dish.getName());
                ir.setDishImageUrl(dish.getImageUrl());
                ir.setCategoryName(dish.getCategory() != null ? dish.getCategory().getName() : null);
                ir.setDishStatus(dish.getStatus().name());
                BigDecimal unitPrice = TableScalingUtils.effectivePrice(
                        dish.getPrice(), dish.getPriceTable10(), guestsPerTable, pricePct);
                ir.setCurrentUnitPrice(unitPrice);
                BigDecimal lineTotal = unitPrice.multiply(BigDecimal.valueOf(item.getQuantityPerTable()));
                ir.setLineTotalPerTable(lineTotal);
                if (isActive) {
                    activePricePerTable = activePricePerTable.add(lineTotal);
                    activeCount++;
                } else {
                    hasHidden = true;
                    warnings.add("Món '" + dish.getName() + "' hiện đang tạm ngừng phục vụ nên không được tính vào đơn giá hiện hành.");
                }
            } else {
                hasHidden = true;
                ir.setDishStatus("HIDDEN");
                ir.setCurrentUnitPrice(BigDecimal.ZERO);
                ir.setLineTotalPerTable(BigDecimal.ZERO);
            }
            ir.setAvailable(isActive);
            ir.setQuantityPerTable(item.getQuantityPerTable());
            ir.setDisplayOrder(item.getDisplayOrder());
            itemResponses.add(ir);
        }

        int tables = menu.getDefaultTableCount() != null ? menu.getDefaultTableCount() : 5;
        resp.setItems(itemResponses);
        resp.setItemsCount(itemResponses.size());
        resp.setActiveItemsCount(activeCount);
        resp.setActivePricePerTable(activePricePerTable);
        resp.setEstimatedTotalAmount(activePricePerTable.multiply(BigDecimal.valueOf(tables)));
        resp.setHasHiddenDishes(hasHidden);
        resp.setWarnings(warnings);
        return resp;
    }
}
