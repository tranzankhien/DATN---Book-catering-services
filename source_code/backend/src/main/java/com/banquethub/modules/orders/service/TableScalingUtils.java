package com.banquethub.modules.orders.service;

import com.banquethub.common.exception.BusinessValidationException;

import java.math.BigDecimal;
import java.math.RoundingMode;

public final class TableScalingUtils {

    public static final BigDecimal DEFAULT_INCREASE_PERCENT = new BigDecimal("60.00");
    private static final BigDecimal HUNDRED = new BigDecimal("100");
    private static final BigDecimal THOUSAND = new BigDecimal("1000");

    private TableScalingUtils() {
    }

    public static int normalizeGuestsPerTable(Integer rawGuestsPerTable) {
        if (rawGuestsPerTable == null) {
            return 6;
        }
        if (rawGuestsPerTable != 6 && rawGuestsPerTable != 10) {
            throw new BusinessValidationException("Loại bàn tiệc chỉ hỗ trợ 6 khách/bàn hoặc 10 khách/bàn.");
        }
        return rawGuestsPerTable;
    }

    public static BigDecimal safePercent(BigDecimal percent) {
        if (percent == null) {
            return DEFAULT_INCREASE_PERCENT;
        }
        if (percent.compareTo(BigDecimal.ZERO) < 0) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return percent.setScale(2, RoundingMode.HALF_UP);
    }

    public static BigDecimal portionMultiplier(int guestsPerTable, BigDecimal portionIncreasePercent) {
        if (guestsPerTable != 10) {
            return BigDecimal.ONE.setScale(4, RoundingMode.HALF_UP);
        }
        BigDecimal pct = safePercent(portionIncreasePercent);
        return BigDecimal.ONE.add(pct.divide(HUNDRED, 4, RoundingMode.HALF_UP));
    }

    public static BigDecimal appliedScalePercent(int guestsPerTable, BigDecimal increasePercent) {
        if (guestsPerTable != 10) {
            return BigDecimal.ZERO.setScale(2, RoundingMode.HALF_UP);
        }
        return safePercent(increasePercent);
    }

    public static BigDecimal effectivePrice(
            BigDecimal basePrice6,
            BigDecimal explicitPrice10,
            int guestsPerTable,
            BigDecimal priceIncreasePercent
    ) {
        BigDecimal base = basePrice6 != null ? basePrice6 : BigDecimal.ZERO;
        if (guestsPerTable != 10) {
            return base.setScale(2, RoundingMode.HALF_UP);
        }
        if (explicitPrice10 != null && explicitPrice10.compareTo(BigDecimal.ZERO) > 0) {
            return explicitPrice10.setScale(2, RoundingMode.HALF_UP);
        }
        BigDecimal pct = safePercent(priceIncreasePercent);
        BigDecimal raw = base.multiply(BigDecimal.ONE.add(pct.divide(HUNDRED, 4, RoundingMode.HALF_UP)));
        BigDecimal thousands = raw.divide(THOUSAND, 0, RoundingMode.HALF_UP);
        return thousands.multiply(THOUSAND).setScale(2, RoundingMode.HALF_UP);
    }

    public static void validateGuestCount(int tableCount, Integer rawGuestsPerTable, int guestCount) {
        if (rawGuestsPerTable == null) {
            int minGuests = tableCount * 4;
            int maxGuests = tableCount * 12;
            if (guestCount < minGuests || guestCount > maxGuests) {
                throw new BusinessValidationException(String.format(
                        "Số lượng khách (%d khách) không phù hợp với quy mô %d bàn tiệc. Quy chuẩn nhà hàng từ %d đến %d khách.",
                        guestCount, tableCount, minGuests, maxGuests
                ));
            }
            return;
        }
        int normalized = normalizeGuestsPerTable(rawGuestsPerTable);
        if (normalized == 6) {
            int minGuests = tableCount * 4;
            int maxGuests = tableCount * 7;
            if (guestCount < minGuests || guestCount > maxGuests) {
                throw new BusinessValidationException(String.format(
                        "Số lượng khách (%d khách) không phù hợp với quy mô %d bàn tiệc (Bàn 6 người nhận từ %d đến %d khách).",
                        guestCount, tableCount, minGuests, maxGuests
                ));
            }
        } else {
            int minGuests = tableCount * 8;
            int maxGuests = tableCount * 12;
            if (guestCount < minGuests || guestCount > maxGuests) {
                throw new BusinessValidationException(String.format(
                        "Số lượng khách (%d khách) không phù hợp với quy mô %d bàn tiệc (Bàn 10 người nhận từ %d đến %d khách).",
                        guestCount, tableCount, minGuests, maxGuests
                ));
            }
        }
    }
}
