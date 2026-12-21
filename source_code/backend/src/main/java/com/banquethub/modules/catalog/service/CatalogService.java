package com.banquethub.modules.catalog.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.DuplicateResourceException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.catalog.dto.CategoryRequest;
import com.banquethub.modules.catalog.dto.CategoryResponse;
import com.banquethub.modules.catalog.dto.DishDetailResponse;
import com.banquethub.modules.catalog.dto.DishPriceHistoryResponse;
import com.banquethub.modules.catalog.dto.DishRecipeUpdateRequest;
import com.banquethub.modules.catalog.dto.DishSummaryResponse;
import com.banquethub.modules.catalog.dto.DishUpsertRequest;
import com.banquethub.modules.catalog.dto.IngredientRequest;
import com.banquethub.modules.catalog.dto.IngredientResponse;
import com.banquethub.modules.catalog.dto.RecipeItemRequest;
import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.entity.DishCategory;
import com.banquethub.modules.catalog.entity.DishPriceHistory;
import com.banquethub.modules.catalog.entity.DishStatus;
import com.banquethub.modules.catalog.entity.Ingredient;
import com.banquethub.modules.catalog.entity.RecipeItem;
import com.banquethub.modules.catalog.repository.DishCategoryRepository;
import com.banquethub.modules.catalog.repository.DishPriceHistoryRepository;
import com.banquethub.modules.catalog.repository.DishRepository;
import com.banquethub.modules.catalog.repository.IngredientRepository;
import com.banquethub.modules.catalog.repository.RecipeItemRepository;
import com.banquethub.modules.inventory.repository.StockMovementRepository;
import com.banquethub.modules.inventory.repository.StockReceiptItemRepository;
import com.banquethub.modules.menus.entity.Menu;
import com.banquethub.modules.menus.entity.MenuStatus;
import com.banquethub.modules.menus.repository.MenuRepository;
import com.banquethub.modules.orders.service.BookingSettingsService;
import com.banquethub.modules.orders.service.TableScalingUtils;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.StringUtils;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class CatalogService {

    private final DishCategoryRepository categoryRepository;
    private final IngredientRepository ingredientRepository;
    private final DishRepository dishRepository;
    private final RecipeItemRepository recipeItemRepository;
    private final StockReceiptItemRepository stockReceiptItemRepository;
    private final StockMovementRepository stockMovementRepository;
    private final MenuRepository menuRepository;
    private final DishPriceHistoryRepository dishPriceHistoryRepository;
    private BookingSettingsService bookingSettingsService;

    @Autowired(required = false)
    public void setBookingSettingsService(BookingSettingsService bookingSettingsService) {
        this.bookingSettingsService = bookingSettingsService;
    }

    private BigDecimal portionPct() {
        return bookingSettingsService != null
                ? bookingSettingsService.getTable10PortionIncreasePercent()
                : TableScalingUtils.DEFAULT_INCREASE_PERCENT;
    }

    private BigDecimal pricePct() {
        return bookingSettingsService != null
                ? bookingSettingsService.getTable10PriceIncreasePercent()
                : TableScalingUtils.DEFAULT_INCREASE_PERCENT;
    }

    public CatalogService(
            DishCategoryRepository categoryRepository,
            IngredientRepository ingredientRepository,
            DishRepository dishRepository,
            RecipeItemRepository recipeItemRepository,
            StockReceiptItemRepository stockReceiptItemRepository,
            StockMovementRepository stockMovementRepository,
            MenuRepository menuRepository,
            DishPriceHistoryRepository dishPriceHistoryRepository
    ) {
        this.categoryRepository = categoryRepository;
        this.ingredientRepository = ingredientRepository;
        this.dishRepository = dishRepository;
        this.recipeItemRepository = recipeItemRepository;
        this.stockReceiptItemRepository = stockReceiptItemRepository;
        this.stockMovementRepository = stockMovementRepository;
        this.menuRepository = menuRepository;
        this.dishPriceHistoryRepository = dishPriceHistoryRepository;
    }

    // =====================================================================
    // PUBLIC CATALOG API (Guest / User)
    // =====================================================================

    @Transactional(readOnly = true)
    public List<CategoryResponse> getPublicCategories() {
        return categoryRepository.findByActiveTrueOrderByDisplayOrderAscNameAsc()
                .stream()
                .map(CategoryResponse::fromEntity)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<DishSummaryResponse> getPublicDishes(Long categoryId, String keyword) {
        List<Dish> activeDishes = dishRepository.findByStatusOrderByCategoryDisplayOrderAscNameAsc(DishStatus.ACTIVE);
        BigDecimal po = portionPct();
        BigDecimal pr = pricePct();
        return activeDishes.stream()
                .filter(dish -> dish.getCategory().isActive())
                .filter(dish -> categoryId == null || dish.getCategory().getId().equals(categoryId))
                .filter(dish -> matchesKeyword(dish, keyword))
                .map(d -> DishSummaryResponse.fromEntity(d, po, pr))
                .toList();
    }

    @Transactional(readOnly = true)
    public DishDetailResponse getPublicDishDetail(Long id) {
        Dish dish = dishRepository.findWithDetailsByIdAndStatus(id, DishStatus.ACTIVE)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn hoặc món ăn đã ngừng phục vụ"));
        if (dish.getCategory() == null || !dish.getCategory().isActive()) {
            throw new ResourceNotFoundException("Không tìm thấy món ăn hoặc danh mục món ăn đã ngừng phục vụ");
        }
        return DishDetailResponse.fromEntity(dish, portionPct(), pricePct());
    }

    // =====================================================================
    // ADMIN CATALOG API - CATEGORIES & INGREDIENTS
    // =====================================================================

    @Transactional(readOnly = true)
    public List<CategoryResponse> getAdminCategories() {
        return categoryRepository.findAllByOrderByDisplayOrderAscNameAsc()
                .stream()
                .map(CategoryResponse::fromEntity)
                .toList();
    }

    @Transactional
    public CategoryResponse createCategory(CategoryRequest request) {
        String normalizedCode = request.getCode().trim().toUpperCase(Locale.ROOT);
        if (categoryRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new DuplicateResourceException("Mã danh mục '" + normalizedCode + "' đã tồn tại");
        }
        DishCategory category = new DishCategory();
        category.setCode(normalizedCode);
        category.setName(request.getName().trim());
        category.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        category.setDisplayOrder(request.getDisplayOrder() != null ? request.getDisplayOrder() : 0);
        category.setActive(request.getActive() == null || request.getActive());
        return CategoryResponse.fromEntity(categoryRepository.save(category));
    }

    @Transactional(readOnly = true)
    public List<IngredientResponse> getAdminIngredients() {
        Set<Long> usedIngredientIds = recipeItemRepository.findAllUsedIngredientIds();
        return ingredientRepository.findAllByOrderByNameAsc()
                .stream()
                .map(ing -> IngredientResponse.fromEntity(ing, usedIngredientIds.contains(ing.getId())))
                .toList();
    }

    @Transactional
    public IngredientResponse createIngredient(IngredientRequest request) {
        String normalizedCode;
        if (StringUtils.hasText(request.getCode())) {
            normalizedCode = request.getCode().trim().toUpperCase(Locale.ROOT);
            if (ingredientRepository.existsByCodeIgnoreCase(normalizedCode)) {
                throw new DuplicateResourceException("Mã nguyên liệu '" + normalizedCode + "' đã tồn tại");
            }
        } else {
            normalizedCode = String.format("ING-%06d", ingredientRepository.getNextIngredientCodeSeq());
        }

        if (request.getMinStockThreshold() == null || request.getMinStockThreshold().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessValidationException("Ngưỡng tồn tối thiểu phải lớn hơn hoặc bằng 0");
        }

        Ingredient ingredient = new Ingredient();
        ingredient.setCode(normalizedCode);
        ingredient.setName(request.getName().trim());
        ingredient.setUnit(request.getUnit().trim());
        ingredient.setMinStockThreshold(request.getMinStockThreshold().setScale(3, RoundingMode.HALF_UP));
        ingredient.setWeeklySupplyCapacity(request.getWeeklySupplyCapacity() != null
                ? request.getWeeklySupplyCapacity().setScale(3, RoundingMode.HALF_UP) : null);
        ingredient.setCurrentStock(BigDecimal.ZERO.setScale(3, RoundingMode.HALF_UP));
        ingredient.setAvgUnitCost(BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP));
        ingredient.setActive(request.getActive() == null || request.getActive());

        return IngredientResponse.fromEntity(ingredientRepository.save(ingredient), false);
    }

    @Transactional
    public IngredientResponse updateIngredient(Long id, IngredientRequest request) {
        Ingredient ingredient = ingredientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy nguyên liệu với ID: " + id));

        String normalizedCode;
        if (StringUtils.hasText(request.getCode())) {
            normalizedCode = request.getCode().trim().toUpperCase(Locale.ROOT);
            ingredientRepository.findByCodeIgnoreCase(normalizedCode)
                    .filter(existing -> !existing.getId().equals(id))
                    .ifPresent(existing -> {
                        throw new DuplicateResourceException("Mã nguyên liệu '" + normalizedCode + "' đã tồn tại");
                    });
        } else {
            normalizedCode = ingredient.getCode();
        }

        if (request.getMinStockThreshold() == null || request.getMinStockThreshold().compareTo(BigDecimal.ZERO) < 0) {
            throw new BusinessValidationException("Ngưỡng tồn tối thiểu phải lớn hơn hoặc bằng 0");
        }

        String newUnit = request.getUnit().trim();
        boolean usedInRecipe = recipeItemRepository.existsByIngredientId(id);
        boolean hasReceiptItems = stockReceiptItemRepository.existsByIngredientId(id);
        boolean hasMovements = stockMovementRepository.existsByIngredientId(id);

        if (!ingredient.getUnit().trim().equalsIgnoreCase(newUnit)) {
            if (usedInRecipe || hasReceiptItems || hasMovements) {
                List<String> reasons = new ArrayList<>();
                if (usedInRecipe) reasons.add("đã được sử dụng trong công thức món ăn");
                if (hasReceiptItems) reasons.add("đã phát sinh trong chứng từ phiếu nhập kho");
                if (hasMovements) reasons.add("đã có lịch sử biến động kho");
                throw new BusinessValidationException(
                        "Không thể thay đổi đơn vị gốc của nguyên liệu do " + String.join(" và ", reasons)
                );
            }
        }

        ingredient.setCode(normalizedCode);
        ingredient.setName(request.getName().trim());
        ingredient.setUnit(newUnit);
        ingredient.setMinStockThreshold(request.getMinStockThreshold().setScale(3, RoundingMode.HALF_UP));
        ingredient.setWeeklySupplyCapacity(request.getWeeklySupplyCapacity() != null
                ? request.getWeeklySupplyCapacity().setScale(3, RoundingMode.HALF_UP) : null);
        if (request.getActive() != null) {
            ingredient.setActive(request.getActive());
        }

        return IngredientResponse.fromEntity(ingredientRepository.save(ingredient), usedInRecipe);
    }

    // =====================================================================
    // ADMIN CATALOG API - DISHES & RECIPES
    // =====================================================================

    @Transactional(readOnly = true)
    public List<DishDetailResponse> getAdminDishes(Long categoryId, DishStatus status, String keyword) {
        BigDecimal po = portionPct();
        BigDecimal pr = pricePct();
        return dishRepository.findAllByOrderByCategoryDisplayOrderAscNameAsc()
                .stream()
                .filter(dish -> categoryId == null || dish.getCategory().getId().equals(categoryId))
                .filter(dish -> status == null || dish.getStatus() == status)
                .filter(dish -> matchesKeyword(dish, keyword))
                .map(d -> DishDetailResponse.fromEntity(d, po, pr))
                .toList();
    }

    @Transactional(readOnly = true)
    public DishDetailResponse getAdminDishDetail(Long id) {
        Dish dish = dishRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + id));
        return DishDetailResponse.fromEntity(dish, portionPct(), pricePct());
    }

    @Transactional
    public DishDetailResponse createDish(DishUpsertRequest request) {
        String normalizedCode = request.getCode().trim().toUpperCase(Locale.ROOT);
        if (dishRepository.existsByCodeIgnoreCase(normalizedCode)) {
            throw new DuplicateResourceException("Mã món ăn '" + normalizedCode + "' đã tồn tại");
        }
        validatePrice(request.getPrice());
        if (request.getPriceTable10() != null) {
            validatePrice(request.getPriceTable10());
        }

        if (request.getRecipeItems() == null || request.getRecipeItems().isEmpty()) {
            throw new BusinessValidationException("Công thức món ăn phải có ít nhất 01 nguyên liệu hợp lệ");
        }

        DishCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục món với ID: " + request.getCategoryId()));

        Dish dish = new Dish();
        dish.setCode(normalizedCode);
        dish.setName(request.getName().trim());
        dish.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        dish.setImageUrl(StringUtils.hasText(request.getImageUrl()) ? request.getImageUrl().trim() : null);
        dish.setPrice(normalizeVndPrice(request.getPrice()));
        dish.setPriceTable10(request.getPriceTable10() != null ? normalizeVndPrice(request.getPriceTable10()) : null);
        dish.setCategory(category);
        dish.setStatus(request.getStatus() != null ? request.getStatus() : DishStatus.ACTIVE);

        syncRecipeItems(dish, request.getRecipeItems());
        ensureDishHasValidRecipe(dish);

        Dish saved = dishRepository.save(dish);
        return DishDetailResponse.fromEntity(saved, portionPct(), pricePct());
    }

    @Transactional
    public DishDetailResponse updateDish(Long id, DishUpsertRequest request) {
        Dish dish = dishRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + id));

        String normalizedCode = request.getCode().trim().toUpperCase(Locale.ROOT);
        if (dishRepository.existsByCodeIgnoreCaseAndIdNot(normalizedCode, id)) {
            throw new DuplicateResourceException("Mã món ăn '" + normalizedCode + "' đã được sử dụng cho món khác");
        }
        validatePrice(request.getPrice());
        if (request.getPriceTable10() != null) {
            validatePrice(request.getPriceTable10());
        }

        DishCategory category = categoryRepository.findById(request.getCategoryId())
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy danh mục món với ID: " + request.getCategoryId()));

        BigDecimal oldPrice = dish.getPrice();
        BigDecimal newPrice = normalizeVndPrice(request.getPrice());
        BigDecimal oldPrice10 = dish.getPriceTable10();
        BigDecimal newPrice10 = request.getPriceTable10() != null ? normalizeVndPrice(request.getPriceTable10()) : null;

        dish.setCode(normalizedCode);
        dish.setName(request.getName().trim());
        dish.setDescription(request.getDescription() != null ? request.getDescription().trim() : null);
        dish.setImageUrl(StringUtils.hasText(request.getImageUrl()) ? request.getImageUrl().trim() : null);
        dish.setPrice(newPrice);
        dish.setPriceTable10(newPrice10);
        dish.setCategory(category);
        if (request.getStatus() != null) {
            dish.setStatus(request.getStatus());
        }

        if (request.getRecipeItems() != null) {
            if (request.getRecipeItems().isEmpty()) {
                throw new BusinessValidationException("Công thức món ăn phải có ít nhất 01 nguyên liệu hợp lệ");
            }
            syncRecipeItems(dish, request.getRecipeItems());
        }

        ensureDishHasValidRecipe(dish);

        Dish saved = dishRepository.save(dish);

        boolean price6Changed = oldPrice != null && newPrice != null && oldPrice.compareTo(newPrice) != 0;
        boolean price10Changed = (oldPrice10 == null && newPrice10 != null)
                || (oldPrice10 != null && newPrice10 == null)
                || (oldPrice10 != null && newPrice10 != null && oldPrice10.compareTo(newPrice10) != 0);

        if (price6Changed || price10Changed) {
            DishPriceHistory ph = new DishPriceHistory();
            ph.setDish(saved);
            ph.setOldPrice(oldPrice);
            ph.setNewPrice(newPrice);
            ph.setPriceTable10Old(oldPrice10);
            ph.setPriceTable10New(newPrice10);
            ph.setEstimatedCostAtChange(computeEstimatedCost(saved));
            ph.setReason(StringUtils.hasText(request.getPriceChangeReason())
                    ? request.getPriceChangeReason().trim()
                    : "Cập nhật đơn giá món ăn");
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.getPrincipal() instanceof CustomUserDetails cud) {
                ph.setChangedById(cud.getId());
                ph.setChangedByName(StringUtils.hasText(cud.getFullName()) ? cud.getFullName() : cud.getUsername());
            } else {
                ph.setChangedByName("ADMIN");
            }
            dishPriceHistoryRepository.save(ph);
        }

        return DishDetailResponse.fromEntity(saved, portionPct(), pricePct());
    }

    @Transactional(readOnly = true)
    public List<DishPriceHistoryResponse> getDishPriceHistories(Long dishId) {
        if (!dishRepository.existsById(dishId)) {
            throw new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + dishId);
        }
        return dishPriceHistoryRepository.findByDishIdOrderByChangedAtDescIdDesc(dishId)
                .stream()
                .map(DishPriceHistoryResponse::fromEntity)
                .toList();
    }

    private BigDecimal computeEstimatedCost(Dish dish) {
        BigDecimal total = BigDecimal.ZERO;
        if (dish.getRecipeItems() != null) {
            for (RecipeItem r : dish.getRecipeItems()) {
                if (r.getQuantity() != null && r.getIngredient() != null && r.getIngredient().getAvgUnitCost() != null) {
                    total = total.add(r.getQuantity().multiply(r.getIngredient().getAvgUnitCost()));
                }
            }
        }
        return total.setScale(2, RoundingMode.HALF_UP);
    }

    @Transactional
    public DishDetailResponse updateDishStatus(Long id, DishStatus status) {
        Dish dish = dishRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + id));
        if (status == DishStatus.ACTIVE) {
            ensureDishHasValidRecipe(dish);
        }
        dish.setStatus(status);
        Dish saved = dishRepository.save(dish);

        // Nếu món ăn chuyển sang trạng thái ngừng phục vụ / ẩn (không phải ACTIVE),
        // tự động chuyển các Thực đơn mẫu (Set Menu) đang ACTIVE chứa món này sang HIDDEN
        if (status != DishStatus.ACTIVE) {
            List<Menu> activeMenus = menuRepository.findMenusByDishIdAndStatus(id, MenuStatus.ACTIVE);
            for (Menu activeMenu : activeMenus) {
                activeMenu.setStatus(MenuStatus.HIDDEN);
                menuRepository.save(activeMenu);
            }
        }

        return DishDetailResponse.fromEntity(saved, portionPct(), pricePct());
    }

    @Transactional
    public DishDetailResponse updateDishRecipe(Long id, DishRecipeUpdateRequest request) {
        Dish dish = dishRepository.findWithDetailsById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + id));

        if (request.getRecipeItems() == null || request.getRecipeItems().isEmpty()) {
            throw new BusinessValidationException("Công thức món ăn phải có ít nhất 01 nguyên liệu hợp lệ");
        }

        syncRecipeItems(dish, request.getRecipeItems());
        ensureDishHasValidRecipe(dish);
        Dish saved = dishRepository.save(dish);
        return DishDetailResponse.fromEntity(saved, portionPct(), pricePct());
    }

    // =====================================================================
    // PRIVATE HELPERS
    // =====================================================================

    private void syncRecipeItems(Dish dish, List<RecipeItemRequest> itemRequests) {
        if (itemRequests == null || itemRequests.isEmpty()) {
            throw new BusinessValidationException("Công thức món ăn phải có ít nhất 01 nguyên liệu hợp lệ");
        }
        Set<Long> seenIngredientIds = new HashSet<>();
        for (RecipeItemRequest itemReq : itemRequests) {
            if (itemReq == null) {
                throw new BusinessValidationException("Dòng nguyên liệu trong công thức không được để trống");
            }
            if (itemReq.getIngredientId() == null) {
                throw new BusinessValidationException("Mã nguyên liệu trong công thức không được để trống");
            }
            if (itemReq.getQuantity() == null || itemReq.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessValidationException("Định lượng nguyên liệu cho 01 phần món bắt buộc phải lớn hơn 0");
            }
            if (!seenIngredientIds.add(itemReq.getIngredientId())) {
                throw new BusinessValidationException("Nguyên liệu bị trùng lặp trong cùng một công thức món ăn");
            }
        }

        Map<Long, Ingredient> ingredientMap = ingredientRepository.findAllById(seenIngredientIds)
                .stream()
                .collect(Collectors.toMap(Ingredient::getId, Function.identity()));

        if (ingredientMap.size() != seenIngredientIds.size()) {
            throw new BusinessValidationException("Một hoặc nhiều nguyên liệu trong công thức không tồn tại hoặc không hợp lệ");
        }

        for (Ingredient ing : ingredientMap.values()) {
            if (!ing.isActive()) {
                throw new BusinessValidationException("Nguyên liệu '" + ing.getName() + "' đang ngừng hoạt động, không thể đưa vào công thức");
            }
        }

        Map<Long, RecipeItem> existingByIngredientId = dish.getRecipeItems().stream()
                .collect(Collectors.toMap(r -> r.getIngredient().getId(), Function.identity()));

        dish.getRecipeItems().removeIf(existing -> !seenIngredientIds.contains(existing.getIngredient().getId()));

        for (RecipeItemRequest itemReq : itemRequests) {
            Long ingId = itemReq.getIngredientId();
            BigDecimal normalizedQty = itemReq.getQuantity().setScale(3, RoundingMode.HALF_UP);
            if (normalizedQty.compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessValidationException("Định lượng nguyên liệu sau làm tròn phải lớn hơn 0");
            }

            RecipeItem existing = existingByIngredientId.get(ingId);
            if (existing != null) {
                existing.setQuantity(normalizedQty);
                existing.setNote(itemReq.getNote() != null ? itemReq.getNote().trim() : null);
            } else {
                RecipeItem newItem = new RecipeItem();
                newItem.setDish(dish);
                newItem.setIngredient(ingredientMap.get(ingId));
                newItem.setQuantity(normalizedQty);
                newItem.setNote(itemReq.getNote() != null ? itemReq.getNote().trim() : null);
                dish.getRecipeItems().add(newItem);
            }
        }
    }

    private void ensureDishHasValidRecipe(Dish dish) {
        if (dish.getRecipeItems() == null || dish.getRecipeItems().isEmpty()) {
            throw new BusinessValidationException("Món ăn bắt buộc phải có ít nhất 01 nguyên liệu hợp lệ trong công thức");
        }
        for (RecipeItem item : dish.getRecipeItems()) {
            if (item == null || item.getIngredient() == null || item.getQuantity() == null
                    || item.getQuantity().compareTo(BigDecimal.ZERO) <= 0) {
                throw new BusinessValidationException("Công thức món ăn chứa nguyên liệu hoặc định lượng không hợp lệ");
            }
        }
    }

    private void validatePrice(BigDecimal price) {
        if (price == null || price.compareTo(BigDecimal.valueOf(1000)) < 0) {
            throw new BusinessValidationException("Giá bán một phần món phải từ 1.000 VND trở lên");
        }
    }

    private BigDecimal normalizeVndPrice(BigDecimal price) {
        return price.setScale(0, RoundingMode.HALF_UP).setScale(2, RoundingMode.UNNECESSARY);
    }

    private boolean matchesKeyword(Dish dish, String keyword) {
        if (!StringUtils.hasText(keyword)) {
            return true;
        }
        String q = keyword.trim().toLowerCase(Locale.ROOT);
        boolean nameMatch = dish.getName() != null && dish.getName().toLowerCase(Locale.ROOT).contains(q);
        boolean codeMatch = dish.getCode() != null && dish.getCode().toLowerCase(Locale.ROOT).contains(q);
        boolean descMatch = dish.getDescription() != null && dish.getDescription().toLowerCase(Locale.ROOT).contains(q);
        return nameMatch || codeMatch || descMatch;
    }
}
