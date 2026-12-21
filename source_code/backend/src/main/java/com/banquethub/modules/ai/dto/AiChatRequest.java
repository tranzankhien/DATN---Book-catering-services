package com.banquethub.modules.ai.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

public class AiChatRequest {

    @NotBlank(message = "Tin nhắn không được để trống")
    @Size(max = 1000, message = "Tin nhắn tối đa 1000 ký tự")
    private String message;

    private List<AiChatMessageDto> history = new ArrayList<>();

    private Boolean multiOptionMode;
    private String eventType;
    private Integer tableCount;
    private Integer guestsPerTable;
    private BigDecimal budgetAmount;
    private BudgetType budgetType;
    private String preferences;
    private String excludedIngredients;

    public AiChatRequest() {}

    public AiChatRequest(String message, List<AiChatMessageDto> history) {
        this.message = message;
        this.history = history;
    }

    public String getMessage() {
        return message;
    }

    public void setMessage(String message) {
        this.message = message;
    }

    public List<AiChatMessageDto> getHistory() {
        return history;
    }

    public void setHistory(List<AiChatMessageDto> history) {
        this.history = history;
    }

    public Boolean getMultiOptionMode() {
        return multiOptionMode;
    }

    public void setMultiOptionMode(Boolean multiOptionMode) {
        this.multiOptionMode = multiOptionMode;
    }

    public String getEventType() {
        return eventType;
    }

    public void setEventType(String eventType) {
        this.eventType = eventType;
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

    public BigDecimal getBudgetAmount() {
        return budgetAmount;
    }

    public void setBudgetAmount(BigDecimal budgetAmount) {
        this.budgetAmount = budgetAmount;
    }

    public BudgetType getBudgetType() {
        return budgetType;
    }

    public void setBudgetType(BudgetType budgetType) {
        this.budgetType = budgetType;
    }

    public String getPreferences() {
        return preferences;
    }

    public void setPreferences(String preferences) {
        this.preferences = preferences;
    }

    public String getExcludedIngredients() {
        return excludedIngredients;
    }

    public void setExcludedIngredients(String excludedIngredients) {
        this.excludedIngredients = excludedIngredients;
    }
}
