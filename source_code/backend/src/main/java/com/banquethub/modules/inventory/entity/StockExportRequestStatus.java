package com.banquethub.modules.inventory.entity;

public enum StockExportRequestStatus {
    PENDING,
    IN_PROGRESS,
    ISSUED_FULL,
    ISSUED_SHORT,
    CONFIRMED_FULL,
    CONFIRMED_SHORT,
    REJECTED,
    CANCELLED
}
