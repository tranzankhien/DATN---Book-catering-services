package com.banquethub.modules.favorites.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.common.exception.ResourceNotFoundException;
import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.entity.DishCategory;
import com.banquethub.modules.catalog.entity.DishStatus;
import com.banquethub.modules.catalog.repository.DishRepository;
import com.banquethub.modules.favorites.dto.FavoriteDishResponse;
import com.banquethub.modules.favorites.dto.FavoriteToggleResponse;
import com.banquethub.modules.favorites.entity.CustomerFavoriteDish;
import com.banquethub.modules.favorites.repository.CustomerFavoriteDishRepository;
import com.banquethub.modules.orders.service.BookingSettingsService;
import com.banquethub.modules.orders.service.TableScalingUtils;
import com.banquethub.modules.users.entity.Role;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

@Service
public class CustomerFavoriteDishService {

    private final CustomerFavoriteDishRepository favoriteRepository;
    private final DishRepository dishRepository;
    private final UserRepository userRepository;
    private BookingSettingsService bookingSettingsService;

    public CustomerFavoriteDishService(
            CustomerFavoriteDishRepository favoriteRepository,
            DishRepository dishRepository,
            UserRepository userRepository
    ) {
        this.favoriteRepository = favoriteRepository;
        this.dishRepository = dishRepository;
        this.userRepository = userRepository;
    }

    @Autowired(required = false)
    public void setBookingSettingsService(BookingSettingsService bookingSettingsService) {
        this.bookingSettingsService = bookingSettingsService;
    }

    @Transactional(readOnly = true)
    public List<FavoriteDishResponse> getMyFavoriteDishes(Long userId) {
        requireActiveCustomer(userId);
        BigDecimal pricePct = currentPriceIncreasePercent();
        return favoriteRepository.findAllWithDishByUserId(userId).stream()
                .map(fav -> toResponse(fav, pricePct))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Long> getMyFavoriteDishIds(Long userId) {
        requireActiveCustomer(userId);
        return favoriteRepository.findDishIdsByUserId(userId);
    }

    @Transactional
    public FavoriteDishResponse addFavorite(Long dishId, Long userId) {
        if (dishId == null || dishId <= 0) {
            throw new BusinessValidationException("Mã món ăn không hợp lệ.");
        }
        User owner = requireActiveCustomer(userId);
        Dish dish = requireAvailableDishForAdding(dishId);
        BigDecimal pricePct = currentPriceIncreasePercent();

        Optional<CustomerFavoriteDish> existing = favoriteRepository.findByUserIdAndDishId(userId, dishId);
        if (existing.isPresent()) {
            return toResponse(existing.get(), pricePct);
        }

        CustomerFavoriteDish saved = favoriteRepository.saveAndFlush(new CustomerFavoriteDish(owner, dish));
        return toResponse(saved, pricePct);
    }

    @Transactional
    public FavoriteToggleResponse toggleFavorite(Long dishId, Long userId) {
        if (dishId == null || dishId <= 0) {
            throw new BusinessValidationException("Mã món ăn không hợp lệ.");
        }
        User owner = requireActiveCustomer(userId);
        Optional<CustomerFavoriteDish> existing = favoriteRepository.findByUserIdAndDishId(userId, dishId);

        if (existing.isPresent()) {
            favoriteRepository.delete(existing.get());
            favoriteRepository.flush();
            return new FavoriteToggleResponse(dishId, false, favoriteRepository.countByUserId(userId));
        }

        Dish dish = requireAvailableDishForAdding(dishId);
        favoriteRepository.saveAndFlush(new CustomerFavoriteDish(owner, dish));
        return new FavoriteToggleResponse(dishId, true, favoriteRepository.countByUserId(userId));
    }

    @Transactional
    public void removeFavorite(Long dishId, Long userId) {
        if (dishId == null || dishId <= 0) {
            throw new BusinessValidationException("Mã món ăn không hợp lệ.");
        }
        requireActiveCustomer(userId);
        int deleted = favoriteRepository.deleteByUserIdAndDishId(userId, dishId);
        if (deleted == 0) {
            throw new ResourceNotFoundException("Món ăn này không nằm trong danh sách yêu thích của bạn.");
        }
    }

    private User requireActiveCustomer(Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài khoản người dùng."));
        if (user.getRole() != Role.ROLE_USER) {
            throw new AccessDeniedException("Chỉ tài khoản Khách hàng mới có quyền sử dụng danh sách món yêu thích.");
        }
        if (!user.isActive()) {
            throw new AccessDeniedException("Tài khoản của bạn hiện đang bị tạm khóa.");
        }
        return user;
    }

    private Dish requireAvailableDishForAdding(Long dishId) {
        Dish dish = dishRepository.findWithDetailsById(dishId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy món ăn với ID: " + dishId));
        if (dish.getStatus() != DishStatus.ACTIVE) {
            throw new BusinessValidationException(
                    "Món '" + dish.getName() + "' hiện đang tạm ngừng phục vụ, không thể thêm vào danh sách yêu thích."
            );
        }
        DishCategory category = dish.getCategory();
        if (category == null || !category.isActive()) {
            throw new BusinessValidationException(
                    "Danh mục của món '" + dish.getName() + "' hiện đang ngừng phục vụ, không thể thêm vào danh sách yêu thích."
            );
        }
        return dish;
    }

    private BigDecimal currentPriceIncreasePercent() {
        return bookingSettingsService != null
                ? bookingSettingsService.getTable10PriceIncreasePercent()
                : TableScalingUtils.DEFAULT_INCREASE_PERCENT;
    }

    private FavoriteDishResponse toResponse(CustomerFavoriteDish fav, BigDecimal pricePct) {
        Dish dish = fav.getDish();
        DishCategory cat = dish.getCategory();
        boolean dishActive = dish.getStatus() == DishStatus.ACTIVE;
        boolean catActive = cat != null && cat.isActive();
        boolean available = dishActive && catActive;

        String warning = null;
        if (!dishActive) {
            warning = "Món '" + dish.getName() + "' hiện đang tạm ngừng phục vụ.";
        } else if (!catActive) {
            warning = "Danh mục '" + (cat != null ? cat.getName() : "") + "' hiện đang tạm ngừng phục vụ.";
        }

        FavoriteDishResponse dto = new FavoriteDishResponse();
        dto.setId(fav.getId());
        dto.setDishId(dish.getId());
        dto.setDishCode(dish.getCode());
        dto.setDishName(dish.getName());
        dto.setDescription(dish.getDescription());
        dto.setImageUrl(dish.getImageUrl());
        dto.setPrice(dish.getPrice());
        dto.setPriceTable10(dish.getPriceTable10());
        dto.setEffectivePriceTable10(
                TableScalingUtils.effectivePrice(dish.getPrice(), dish.getPriceTable10(), 10, pricePct)
        );
        dto.setCategoryId(cat != null ? cat.getId() : null);
        dto.setCategoryName(cat != null ? cat.getName() : null);
        dto.setDishStatus(dish.getStatus().name());
        dto.setCategoryActive(catActive);
        dto.setAvailable(available);
        dto.setWarningMessage(warning);
        dto.setFavoritedAt(fav.getCreatedAt());
        return dto;
    }
}
