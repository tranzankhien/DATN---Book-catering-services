package com.banquethub.modules.ai.dto;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class AiChatResponse {

    private String reply;
    private List<String> suggestedQuestions = new ArrayList<>();
    private SuggestedMenuDto suggestedMenu;
    private List<SuggestedMenuDto> suggestedMenus = new ArrayList<>();
    private List<SuggestedDishDto> suggestedDishes = new ArrayList<>();

    public AiChatResponse() {}

    public AiChatResponse(String reply, List<String> suggestedQuestions, SuggestedMenuDto suggestedMenu) {
        this.reply = reply;
        this.suggestedQuestions = suggestedQuestions != null ? suggestedQuestions : new ArrayList<>();
        this.suggestedMenu = suggestedMenu;
        if (suggestedMenu != null) {
            this.suggestedMenus = new ArrayList<>(List.of(suggestedMenu));
        }
    }

    public AiChatResponse(String reply, List<String> suggestedQuestions, SuggestedMenuDto suggestedMenu, List<SuggestedMenuDto> suggestedMenus) {
        this.reply = reply;
        this.suggestedQuestions = suggestedQuestions != null ? suggestedQuestions : new ArrayList<>();
        this.suggestedMenu = suggestedMenu;
        this.suggestedMenus = suggestedMenus != null ? suggestedMenus : new ArrayList<>();
    }

    public String getReply() {
        return reply;
    }

    public void setReply(String reply) {
        this.reply = reply;
    }

    public List<String> getSuggestedQuestions() {
        return suggestedQuestions;
    }

    public void setSuggestedQuestions(List<String> suggestedQuestions) {
        this.suggestedQuestions = suggestedQuestions;
    }

    public SuggestedMenuDto getSuggestedMenu() {
        return suggestedMenu;
    }

    public void setSuggestedMenu(SuggestedMenuDto suggestedMenu) {
        this.suggestedMenu = suggestedMenu;
    }

    public List<SuggestedMenuDto> getSuggestedMenus() {
        return suggestedMenus;
    }

    public void setSuggestedMenus(List<SuggestedMenuDto> suggestedMenus) {
        this.suggestedMenus = suggestedMenus;
    }

    public List<SuggestedDishDto> getSuggestedDishes() {
        return suggestedDishes;
    }

    public void setSuggestedDishes(List<SuggestedDishDto> suggestedDishes) {
        this.suggestedDishes = suggestedDishes != null ? suggestedDishes : new ArrayList<>();
    }

    public static class SuggestedMenuDto {
        private String name;
        private String reason;
        private BigDecimal pricePerTable;
        private Integer tableCount;
        private Integer guestsPerTable;
        private BigDecimal totalOrderAmount;
        private String budgetStatus;
        private String availabilityStatus;
        private List<SuggestedDishDto> dishes = new ArrayList<>();

        public SuggestedMenuDto() {}

        public SuggestedMenuDto(String name, BigDecimal pricePerTable, List<SuggestedDishDto> dishes) {
            this.name = name;
            this.pricePerTable = pricePerTable;
            this.dishes = dishes != null ? dishes : new ArrayList<>();
        }

        public String getReason() {
            return reason;
        }

        public void setReason(String reason) {
            this.reason = reason;
        }

        public Integer getTableCount() {
            return tableCount;
        }

        public void setTableCount(Integer tableCount) {
            this.tableCount = tableCount;
        }

        public Integer getGuestsPerTable() {
            return guestsPerTable;
        }

        public void setGuestsPerTable(Integer guestsPerTable) {
            this.guestsPerTable = guestsPerTable;
        }

        public BigDecimal getTotalOrderAmount() {
            return totalOrderAmount;
        }

        public void setTotalOrderAmount(BigDecimal totalOrderAmount) {
            this.totalOrderAmount = totalOrderAmount;
        }

        public String getBudgetStatus() {
            return budgetStatus;
        }

        public void setBudgetStatus(String budgetStatus) {
            this.budgetStatus = budgetStatus;
        }

        public String getAvailabilityStatus() {
            return availabilityStatus;
        }

        public void setAvailabilityStatus(String availabilityStatus) {
            this.availabilityStatus = availabilityStatus;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public BigDecimal getPricePerTable() {
            return pricePerTable;
        }

        public void setPricePerTable(BigDecimal pricePerTable) {
            this.pricePerTable = pricePerTable;
        }

        public List<SuggestedDishDto> getDishes() {
            return dishes;
        }

        public void setDishes(List<SuggestedDishDto> dishes) {
            this.dishes = dishes;
        }
    }

    public static class SuggestedDishDto {
        private Long id;
        private String code;
        private String name;
        private String categoryName;
        private BigDecimal price;
        private BigDecimal priceTable10;
        private String description;
        private String imageUrl;
        private Integer quantityPerTable = 1;
        private BigDecimal lineTotal;

        public SuggestedDishDto() {}

        public SuggestedDishDto(Long id, String code, String name, String categoryName, BigDecimal price, String imageUrl) {
            this.id = id;
            this.code = code;
            this.name = name;
            this.categoryName = categoryName;
            this.price = price;
            this.imageUrl = imageUrl;
            this.quantityPerTable = 1;
            this.lineTotal = price;
        }

        public Integer getQuantityPerTable() {
            return quantityPerTable;
        }

        public void setQuantityPerTable(Integer quantityPerTable) {
            this.quantityPerTable = quantityPerTable;
        }

        public BigDecimal getLineTotal() {
            return lineTotal;
        }

        public void setLineTotal(BigDecimal lineTotal) {
            this.lineTotal = lineTotal;
        }

        public Long getId() {
            return id;
        }

        public void setId(Long id) {
            this.id = id;
        }

        public String getCode() {
            return code;
        }

        public void setCode(String code) {
            this.code = code;
        }

        public String getName() {
            return name;
        }

        public void setName(String name) {
            this.name = name;
        }

        public String getCategoryName() {
            return categoryName;
        }

        public void setCategoryName(String categoryName) {
            this.categoryName = categoryName;
        }

        public BigDecimal getPrice() {
            return price;
        }

        public void setPrice(BigDecimal price) {
            this.price = price;
        }

        public BigDecimal getPriceTable10() {
            return priceTable10;
        }

        public void setPriceTable10(BigDecimal priceTable10) {
            this.priceTable10 = priceTable10;
        }

        public String getDescription() {
            return description;
        }

        public void setDescription(String description) {
            this.description = description;
        }

        public String getImageUrl() {
            return imageUrl;
        }

        public void setImageUrl(String imageUrl) {
            this.imageUrl = imageUrl;
        }
    }
}
