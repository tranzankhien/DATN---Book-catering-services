package com.banquethub.modules.favorites.dto;

public class FavoriteToggleResponse {

    private Long dishId;
    private boolean favorited;
    private long totalFavorites;

    public FavoriteToggleResponse() {
    }

    public FavoriteToggleResponse(Long dishId, boolean favorited, long totalFavorites) {
        this.dishId = dishId;
        this.favorited = favorited;
        this.totalFavorites = totalFavorites;
    }

    public Long getDishId() {
        return dishId;
    }

    public void setDishId(Long dishId) {
        this.dishId = dishId;
    }

    public boolean isFavorited() {
        return favorited;
    }

    public void setFavorited(boolean favorited) {
        this.favorited = favorited;
    }

    public long getTotalFavorites() {
        return totalFavorites;
    }

    public void setTotalFavorites(long totalFavorites) {
        this.totalFavorites = totalFavorites;
    }
}
