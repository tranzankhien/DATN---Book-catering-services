package com.banquethub.modules.orders.service;

import com.banquethub.common.exception.BusinessValidationException;
import com.banquethub.modules.orders.dto.BookingAvailabilityResponse;
import com.banquethub.modules.orders.dto.BookingSettingsDto;
import com.banquethub.modules.orders.dto.PublicBookingAvailabilityResponse;
import com.banquethub.modules.orders.dto.PublicBookingSettingsDto;
import com.banquethub.modules.orders.dto.ServiceSlotDto;
import com.banquethub.modules.orders.dto.UpdateBookingSettingsRequest;
import com.banquethub.modules.orders.entity.CateringBookingSettings;
import com.banquethub.modules.orders.entity.OrderStatus;
import com.banquethub.modules.orders.repository.CateringBookingSettingsRepository;
import com.banquethub.modules.orders.repository.OrderRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.OffsetDateTime;
import java.time.ZoneId;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashSet;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.stream.Collectors;

@Service
public class BookingSettingsService {

    private static final ZoneId VN_ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final DateTimeFormatter TIME_FMT = DateTimeFormatter.ofPattern("HH:mm");
    private static final Set<OrderStatus> ALLOWED_COUNTED_STATUSES = Set.of(
            OrderStatus.PENDING_PAYMENT,
            OrderStatus.PAID,
            OrderStatus.PREPARING,
            OrderStatus.COMPLETED
    );

    private final CateringBookingSettingsRepository settingsRepository;
    private final OrderRepository orderRepository;
    private final ObjectMapper objectMapper;

    public BookingSettingsService(
            CateringBookingSettingsRepository settingsRepository,
            OrderRepository orderRepository,
            ObjectMapper objectMapper
    ) {
        this.settingsRepository = settingsRepository;
        this.orderRepository = orderRepository;
        this.objectMapper = objectMapper;
    }

    @Transactional(readOnly = true)
    public BookingSettingsDto getSettings() {
        CateringBookingSettings settings = getOrDefaultSettings();
        return toDto(settings);
    }

    @Transactional(readOnly = true)
    public PublicBookingSettingsDto getPublicSettings() {
        CateringBookingSettings settings = getOrDefaultSettings();
        PublicBookingSettingsDto dto = new PublicBookingSettingsDto();
        dto.setServiceHoursEnabled(settings.isServiceHoursEnabled());
        dto.setServiceStartTime(settings.getServiceStartTime().format(TIME_FMT));
        dto.setServiceEndTime(settings.getServiceEndTime().format(TIME_FMT));
        dto.setServiceSlots(parseSlots(settings.getServiceSlotsJson()));
        dto.setMinLeadTimeHours(settings.getMinLeadTimeHours() != null ? settings.getMinLeadTimeHours() : 24);
        dto.setMaxAdvanceBookingDays(settings.getMaxAdvanceBookingDays() != null ? settings.getMaxAdvanceBookingDays() : 90);
        dto.setTable10PortionIncreasePercent(TableScalingUtils.safePercent(settings.getTable10PortionIncreasePercent()));
        dto.setTable10PriceIncreasePercent(TableScalingUtils.safePercent(settings.getTable10PriceIncreasePercent()));
        return dto;
    }

    @Transactional(readOnly = true)
    public BigDecimal getTable10PortionIncreasePercent() {
        return TableScalingUtils.safePercent(getOrDefaultSettings().getTable10PortionIncreasePercent());
    }

    @Transactional(readOnly = true)
    public BigDecimal getTable10PriceIncreasePercent() {
        return TableScalingUtils.safePercent(getOrDefaultSettings().getTable10PriceIncreasePercent());
    }

    @Transactional
    public BookingSettingsDto updateSettings(UpdateBookingSettingsRequest request, String adminName) {
        LocalTime startTime = LocalTime.parse(request.getServiceStartTime(), TIME_FMT);
        LocalTime endTime = LocalTime.parse(request.getServiceEndTime(), TIME_FMT);
        if (!startTime.isBefore(endTime)) {
            throw new BusinessValidationException("Giờ bắt đầu nhận tiệc phải sớm hơn giờ kết thúc.");
        }

        if (Boolean.TRUE.equals(request.getDailyLimitEnabled())
                && Boolean.TRUE.equals(request.getSlotLimitEnabled())
                && request.getMaxOrdersPerSlot() > request.getMaxOrdersPerDay()) {
            throw new BusinessValidationException("Số đơn tối đa mỗi ca không được lớn hơn số đơn tối đa trong cả ngày.");
        }

        Set<OrderStatus> validatedStatuses = new LinkedHashSet<>();
        for (String raw : request.getCountedStatuses()) {
            if (raw == null || raw.isBlank()) continue;
            OrderStatus st;
            try {
                st = OrderStatus.valueOf(raw.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException ex) {
                throw new BusinessValidationException("Trạng thái đơn không hợp lệ: " + raw);
            }
            if (!ALLOWED_COUNTED_STATUSES.contains(st)) {
                throw new BusinessValidationException("Không thể cấu hình trạng thái " + st + " vào hạn mức chiếm suất phục vụ.");
            }
            validatedStatuses.add(st);
        }
        if (validatedStatuses.isEmpty()) {
            throw new BusinessValidationException("Phải chọn ít nhất 01 trạng thái đơn hợp lệ tính vào hạn mức.");
        }

        Set<String> slotCodes = new HashSet<>();
        List<ServiceSlotDto> cleanedSlots = new ArrayList<>();
        int enabledCount = 0;
        for (ServiceSlotDto slot : request.getServiceSlots()) {
            String code = slot.getCode().trim().toUpperCase(Locale.ROOT);
            if (!slotCodes.add(code)) {
                throw new BusinessValidationException("Mã ca phục vụ bị trùng lặp: " + code);
            }
            LocalTime sStart = LocalTime.parse(slot.getStartTime(), TIME_FMT);
            LocalTime sEnd = LocalTime.parse(slot.getEndTime(), TIME_FMT);
            if (!sStart.isBefore(sEnd)) {
                throw new BusinessValidationException("Ca '" + slot.getName() + "' phải có giờ bắt đầu sớm hơn giờ kết thúc.");
            }
            if (slot.isEnabled()) {
                enabledCount++;
                if (sStart.isBefore(startTime) || sEnd.isAfter(endTime)) {
                    throw new BusinessValidationException(String.format(
                            "Ca '%s' (%s - %s) phải nằm trong khung giờ mở cửa (%s - %s).",
                            slot.getName(), slot.getStartTime(), slot.getEndTime(),
                            request.getServiceStartTime(), request.getServiceEndTime()
                    ));
                }
            }
            cleanedSlots.add(new ServiceSlotDto(code, slot.getName().trim(), slot.getStartTime(), slot.getEndTime(), slot.isEnabled()));
        }

        if (Boolean.TRUE.equals(request.getServiceHoursEnabled()) && enabledCount == 0) {
            throw new BusinessValidationException("Khi bật giới hạn khung giờ phục vụ, phải kích hoạt ít nhất 01 ca phục vụ.");
        }
        if (Boolean.TRUE.equals(request.getSlotLimitEnabled()) && enabledCount == 0) {
            throw new BusinessValidationException("Khi bật giới hạn đơn theo ca, phải kích hoạt ít nhất 01 ca phục vụ.");
        }

        CateringBookingSettings settings = settingsRepository.findSingletonForUpdate()
                .orElseGet(this::createDefaultEntity);

        int maxAdvanceDays = request.getMaxAdvanceBookingDays() != null
                ? request.getMaxAdvanceBookingDays()
                : (settings.getMaxAdvanceBookingDays() != null ? settings.getMaxAdvanceBookingDays() : 90);
        if ((long) maxAdvanceDays * 24L < request.getMinLeadTimeHours()) {
            throw new BusinessValidationException(String.format(
                    "Số ngày đặt trước tối đa (%d ngày = %d giờ) phải lớn hơn hoặc bằng thời gian đặt trước tối thiểu (%d giờ).",
                    maxAdvanceDays, maxAdvanceDays * 24, request.getMinLeadTimeHours()
            ));
        }

        settings.setDailyLimitEnabled(Boolean.TRUE.equals(request.getDailyLimitEnabled()));
        settings.setMaxOrdersPerDay(request.getMaxOrdersPerDay());
        settings.setSlotLimitEnabled(Boolean.TRUE.equals(request.getSlotLimitEnabled()));
        settings.setMaxOrdersPerSlot(request.getMaxOrdersPerSlot());
        settings.setCountedStatuses(validatedStatuses.stream().map(Enum::name).collect(Collectors.joining(",")));
        settings.setServiceHoursEnabled(Boolean.TRUE.equals(request.getServiceHoursEnabled()));
        settings.setServiceStartTime(startTime);
        settings.setServiceEndTime(endTime);
        settings.setMinLeadTimeHours(request.getMinLeadTimeHours());
        settings.setMaxAdvanceBookingDays(maxAdvanceDays);
        if (request.getTable10PortionIncreasePercent() != null) {
            settings.setTable10PortionIncreasePercent(TableScalingUtils.safePercent(request.getTable10PortionIncreasePercent()));
        }
        if (request.getTable10PriceIncreasePercent() != null) {
            settings.setTable10PriceIncreasePercent(TableScalingUtils.safePercent(request.getTable10PriceIncreasePercent()));
        }
        settings.setUpdatedBy(adminName != null ? adminName : "Admin");
        try {
            settings.setServiceSlotsJson(objectMapper.writeValueAsString(cleanedSlots));
        } catch (Exception e) {
            throw new BusinessValidationException("Không thể lưu cấu hình danh sách ca phục vụ.");
        }

        CateringBookingSettings saved = settingsRepository.save(settings);
        return toDto(saved);
    }

    @Transactional(readOnly = true)
    public BookingAvailabilityResponse getAvailabilityForDate(LocalDate date) {
        LocalDate targetDate = date != null ? date : LocalDate.now(VN_ZONE).plusDays(1);
        CateringBookingSettings settings = getOrDefaultSettings();
        OffsetDateTime now = OffsetDateTime.now(VN_ZONE);
        Set<OrderStatus> countedStatuses = parseStatuses(settings.getCountedStatuses());

        OffsetDateTime dayStart = targetDate.atStartOfDay(VN_ZONE).toOffsetDateTime();
        OffsetDateTime dayEnd = targetDate.plusDays(1).atStartOfDay(VN_ZONE).toOffsetDateTime();
        long dailyBooked = orderRepository.countActiveOrdersInWindow(dayStart, dayEnd, countedStatuses, now);
        int maxDay = settings.getMaxOrdersPerDay() != null ? settings.getMaxOrdersPerDay() : 15;
        long dailyRemaining = Math.max(0, maxDay - dailyBooked);
        boolean dateFull = settings.isDailyLimitEnabled() && dailyBooked >= maxDay;

        List<ServiceSlotDto> slots = parseSlots(settings.getServiceSlotsJson());
        List<BookingAvailabilityResponse.SlotAvailabilityDto> slotResponses = new ArrayList<>();
        int maxSlot = settings.getMaxOrdersPerSlot() != null ? settings.getMaxOrdersPerSlot() : 6;

        for (ServiceSlotDto slot : slots) {
            LocalTime sStart = LocalTime.parse(slot.getStartTime(), TIME_FMT);
            LocalTime sEnd = LocalTime.parse(slot.getEndTime(), TIME_FMT);
            OffsetDateTime slotStartDt = targetDate.atTime(sStart).atZone(VN_ZONE).toOffsetDateTime();
            OffsetDateTime slotEndDt = targetDate.atTime(sEnd).atZone(VN_ZONE).toOffsetDateTime();
            if (sEnd.equals(settings.getServiceEndTime())) {
                slotEndDt = slotEndDt.plusSeconds(1);
            }

            long slotBooked = orderRepository.countActiveOrdersInWindow(slotStartDt, slotEndDt, countedStatuses, now);
            long slotRemaining = Math.max(0, maxSlot - slotBooked);
            boolean slotFull = dateFull || (settings.isSlotLimitEnabled() && slotBooked >= maxSlot) || !slot.isEnabled();

            BookingAvailabilityResponse.SlotAvailabilityDto dto = new BookingAvailabilityResponse.SlotAvailabilityDto();
            dto.setCode(slot.getCode());
            dto.setName(slot.getName());
            dto.setStartTime(slot.getStartTime());
            dto.setEndTime(slot.getEndTime());
            dto.setEnabled(slot.isEnabled());
            dto.setBookedCount(slotBooked);
            dto.setMaxCount(maxSlot);
            dto.setRemainingCount(dateFull ? 0 : slotRemaining);
            dto.setFull(slotFull);
            if (!slot.isEnabled()) {
                dto.setMessage("Khung giờ tạm ngưng nhận đặt");
            } else if (dateFull) {
                dto.setMessage("Ngày này đã kín lịch");
            } else if (settings.isSlotLimitEnabled() && slotBooked >= maxSlot) {
                dto.setMessage("Khung giờ này đã kín lịch");
            } else {
                dto.setMessage("Đang mở nhận đặt");
            }
            slotResponses.add(dto);
        }

        BookingAvailabilityResponse resp = new BookingAvailabilityResponse();
        resp.setDate(targetDate);
        resp.setDailyLimitEnabled(settings.isDailyLimitEnabled());
        resp.setMaxOrdersPerDay(maxDay);
        resp.setDailyBookedCount(dailyBooked);
        resp.setDailyRemainingCount(dailyRemaining);
        resp.setDateFull(dateFull);
        resp.setSlotLimitEnabled(settings.isSlotLimitEnabled());
        resp.setMaxOrdersPerSlot(maxSlot);
        resp.setServiceHoursEnabled(settings.isServiceHoursEnabled());
        resp.setServiceStartTime(settings.getServiceStartTime().format(TIME_FMT));
        resp.setServiceEndTime(settings.getServiceEndTime().format(TIME_FMT));
        resp.setMinLeadTimeHours(settings.getMinLeadTimeHours() != null ? settings.getMinLeadTimeHours() : 24);
        resp.setMaxAdvanceBookingDays(settings.getMaxAdvanceBookingDays() != null ? settings.getMaxAdvanceBookingDays() : 90);
        resp.setSlots(slotResponses);
        return resp;
    }

    @Transactional(readOnly = true)
    public PublicBookingAvailabilityResponse getPublicAvailabilityForDate(LocalDate date) {
        BookingAvailabilityResponse full = getAvailabilityForDate(date);
        PublicBookingAvailabilityResponse pub = new PublicBookingAvailabilityResponse();
        pub.setDate(full.getDate());
        pub.setDateFull(full.isDateFull());
        pub.setServiceHoursEnabled(full.isServiceHoursEnabled());
        pub.setServiceStartTime(full.getServiceStartTime());
        pub.setServiceEndTime(full.getServiceEndTime());
        pub.setMinLeadTimeHours(full.getMinLeadTimeHours());
        pub.setMaxAdvanceBookingDays(full.getMaxAdvanceBookingDays());
        List<PublicBookingAvailabilityResponse.PublicSlotAvailabilityDto> pubSlots = new ArrayList<>();
        if (full.getSlots() != null) {
            for (BookingAvailabilityResponse.SlotAvailabilityDto s : full.getSlots()) {
                PublicBookingAvailabilityResponse.PublicSlotAvailabilityDto ps = new PublicBookingAvailabilityResponse.PublicSlotAvailabilityDto();
                ps.setCode(s.getCode());
                ps.setName(s.getName());
                ps.setStartTime(s.getStartTime());
                ps.setEndTime(s.getEndTime());
                ps.setEnabled(s.isEnabled());
                ps.setFull(s.isFull());
                ps.setMessage(s.getMessage());
                pubSlots.add(ps);
            }
        }
        pub.setSlots(pubSlots);
        return pub;
    }

    /**
     * Kiểm tra Lead Time, khung giờ phục vụ (ISS-02) và giới hạn số đơn theo ngày/ca (ISS-01).
     * Khi lockSettingsForCreate = true, khóa bi quan bản ghi cấu hình để tuần tự hóa kiểm tra đồng thời.
     */
    public void validateEventDateTimeAndCapacity(OffsetDateTime eventDateTime, OffsetDateTime now, boolean lockSettingsForCreate) {
        if (eventDateTime == null || eventDateTime.isBefore(now)) {
            throw new BusinessValidationException("Thời gian tổ chức tiệc phải là thời điểm trong tương lai.");
        }

        CateringBookingSettings settings = lockSettingsForCreate
                ? settingsRepository.findSingletonForUpdate().orElseGet(this::createDefaultEntity)
                : getOrDefaultSettings();

        int minLead = settings.getMinLeadTimeHours() != null ? settings.getMinLeadTimeHours() : 24;
        if (eventDateTime.isBefore(now.plusHours(minLead))) {
            throw new BusinessValidationException(String.format(
                    "Thời gian tổ chức tiệc phải cách thời điểm hiện tại tối thiểu %d giờ để nhà hàng chuẩn bị thực đơn và nhân sự chu đáo.",
                    minLead
            ));
        }

        int maxAdvanceDays = settings.getMaxAdvanceBookingDays() != null ? settings.getMaxAdvanceBookingDays() : 90;
        if (eventDateTime.isAfter(now.plusDays(maxAdvanceDays))) {
            throw new BusinessValidationException(String.format(
                    "Thời gian tổ chức tiệc không được vượt quá %d ngày kể từ hiện tại.",
                    maxAdvanceDays
            ));
        }

        ZonedDateTime vnEvent = eventDateTime.atZoneSameInstant(VN_ZONE);
        LocalDate eventDate = vnEvent.toLocalDate();
        LocalTime eventTime = vnEvent.toLocalTime();
        List<ServiceSlotDto> slots = parseSlots(settings.getServiceSlotsJson());
        ServiceSlotDto matchedSlot = findMatchingSlot(eventTime, slots, settings.getServiceEndTime());

        // ISS-02: Giới hạn khung giờ & ca phục vụ theo cấu hình Admin
        if (settings.isServiceHoursEnabled()) {
            if (eventTime.isBefore(settings.getServiceStartTime()) || eventTime.isAfter(settings.getServiceEndTime())) {
                throw new BusinessValidationException(String.format(
                        "Giờ đón khách (%s) nằm ngoài khung giờ nhận phục vụ tiệc (%s – %s). Vui lòng chọn giờ tổ chức hợp lệ.",
                        eventTime.format(TIME_FMT),
                        settings.getServiceStartTime().format(TIME_FMT),
                        settings.getServiceEndTime().format(TIME_FMT)
                ));
            }
            if (!slots.isEmpty()) {
                if (matchedSlot == null || !matchedSlot.isEnabled()) {
                    throw new BusinessValidationException(
                            "Khung giờ " + eventTime.format(TIME_FMT) + " hiện không khả dụng. Vui lòng chọn khung giờ khác."
                    );
                }
            }
        } else if (settings.isSlotLimitEnabled() && !slots.isEmpty()) {
            if (matchedSlot == null || !matchedSlot.isEnabled()) {
                throw new BusinessValidationException(
                        "Khung giờ " + eventTime.format(TIME_FMT) + " hiện không khả dụng. Vui lòng chọn khung giờ khác."
                );
            }
        }

        Set<OrderStatus> countedStatuses = parseStatuses(settings.getCountedStatuses());

        // ISS-01: Giới hạn số đơn theo ngày (ẩn số đếm khỏi thông báo công khai theo R2)
        if (settings.isDailyLimitEnabled()) {
            OffsetDateTime dayStart = eventDate.atStartOfDay(VN_ZONE).toOffsetDateTime();
            OffsetDateTime dayEnd = eventDate.plusDays(1).atStartOfDay(VN_ZONE).toOffsetDateTime();
            long dailyBooked = orderRepository.countActiveOrdersInWindow(dayStart, dayEnd, countedStatuses, now);
            int maxDay = settings.getMaxOrdersPerDay() != null ? settings.getMaxOrdersPerDay() : 15;
            if (dailyBooked >= maxDay) {
                throw new BusinessValidationException(String.format(
                        "Ngày %s đã kín lịch nhận đặt tiệc. Quý khách vui lòng chọn ngày tổ chức khác.",
                        eventDate
                ));
            }
        }

        // ISS-01: Giới hạn số đơn theo ca phục vụ (ẩn số đếm và tên ca khỏi thông báo công khai theo R2)
        if (settings.isSlotLimitEnabled() && matchedSlot != null) {
            LocalTime sStart = LocalTime.parse(matchedSlot.getStartTime(), TIME_FMT);
            LocalTime sEnd = LocalTime.parse(matchedSlot.getEndTime(), TIME_FMT);
            OffsetDateTime slotStartDt = eventDate.atTime(sStart).atZone(VN_ZONE).toOffsetDateTime();
            OffsetDateTime slotEndDt = eventDate.atTime(sEnd).atZone(VN_ZONE).toOffsetDateTime();
            if (sEnd.equals(settings.getServiceEndTime())) {
                slotEndDt = slotEndDt.plusSeconds(1);
            }
            long slotBooked = orderRepository.countActiveOrdersInWindow(slotStartDt, slotEndDt, countedStatuses, now);
            int maxSlot = settings.getMaxOrdersPerSlot() != null ? settings.getMaxOrdersPerSlot() : 6;
            if (slotBooked >= maxSlot) {
                throw new BusinessValidationException(String.format(
                        "Khung giờ %s–%s ngày %s đã kín lịch. Vui lòng chọn khung giờ khác hoặc ngày khác.",
                        matchedSlot.getStartTime(), matchedSlot.getEndTime(), eventDate
                ));
            }
        }
    }

    private ServiceSlotDto findMatchingSlot(LocalTime eventTime, List<ServiceSlotDto> slots, LocalTime serviceEnd) {
        for (ServiceSlotDto slot : slots) {
            LocalTime sStart = LocalTime.parse(slot.getStartTime(), TIME_FMT);
            LocalTime sEnd = LocalTime.parse(slot.getEndTime(), TIME_FMT);
            boolean inSlot = !eventTime.isBefore(sStart) && (eventTime.isBefore(sEnd) || (eventTime.equals(sEnd) && sEnd.equals(serviceEnd)));
            if (inSlot) {
                return slot;
            }
        }
        return null;
    }

    private CateringBookingSettings getOrDefaultSettings() {
        return settingsRepository.findById(1L).orElseGet(this::createDefaultEntity);
    }

    private CateringBookingSettings createDefaultEntity() {
        CateringBookingSettings s = new CateringBookingSettings();
        s.setId(1L);
        s.setDailyLimitEnabled(true);
        s.setMaxOrdersPerDay(15);
        s.setSlotLimitEnabled(true);
        s.setMaxOrdersPerSlot(6);
        s.setCountedStatuses("PENDING_PAYMENT,PAID,PREPARING");
        s.setServiceHoursEnabled(true);
        s.setServiceStartTime(LocalTime.of(7, 30));
        s.setServiceEndTime(LocalTime.of(21, 30));
        s.setMinLeadTimeHours(24);
        s.setMaxAdvanceBookingDays(90);
        s.setTable10PortionIncreasePercent(TableScalingUtils.DEFAULT_INCREASE_PERCENT);
        s.setTable10PriceIncreasePercent(TableScalingUtils.DEFAULT_INCREASE_PERCENT);
        s.setServiceSlotsJson(
                "[{\"code\":\"MORNING\",\"name\":\"Ca Sáng\",\"startTime\":\"07:30\",\"endTime\":\"10:30\",\"enabled\":true}," +
                "{\"code\":\"LUNCH\",\"name\":\"Ca Trưa\",\"startTime\":\"10:30\",\"endTime\":\"14:30\",\"enabled\":true}," +
                "{\"code\":\"AFTERNOON\",\"name\":\"Ca Chiều\",\"startTime\":\"14:30\",\"endTime\":\"17:30\",\"enabled\":true}," +
                "{\"code\":\"DINNER\",\"name\":\"Ca Tối\",\"startTime\":\"17:30\",\"endTime\":\"21:30\",\"enabled\":true}]"
        );
        return s;
    }

    private Set<OrderStatus> parseStatuses(String csv) {
        if (csv == null || csv.isBlank()) {
            return Set.of(OrderStatus.PENDING_PAYMENT, OrderStatus.PAID, OrderStatus.PREPARING);
        }
        Set<OrderStatus> set = new LinkedHashSet<>();
        for (String part : csv.split(",")) {
            try {
                OrderStatus st = OrderStatus.valueOf(part.trim());
                if (ALLOWED_COUNTED_STATUSES.contains(st)) {
                    set.add(st);
                }
            } catch (IllegalArgumentException ignored) {
            }
        }
        return set.isEmpty() ? Set.of(OrderStatus.PENDING_PAYMENT, OrderStatus.PAID, OrderStatus.PREPARING) : set;
    }

    private List<ServiceSlotDto> parseSlots(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return objectMapper.readValue(json, new TypeReference<List<ServiceSlotDto>>() {});
        } catch (Exception e) {
            return Arrays.asList(
                    new ServiceSlotDto("MORNING", "Ca Sáng", "07:30", "10:30", true),
                    new ServiceSlotDto("LUNCH", "Ca Trưa", "10:30", "14:30", true),
                    new ServiceSlotDto("AFTERNOON", "Ca Chiều", "14:30", "17:30", true),
                    new ServiceSlotDto("DINNER", "Ca Tối", "17:30", "21:30", true)
            );
        }
    }

    private BookingSettingsDto toDto(CateringBookingSettings entity) {
        BookingSettingsDto dto = new BookingSettingsDto();
        dto.setDailyLimitEnabled(entity.isDailyLimitEnabled());
        dto.setMaxOrdersPerDay(entity.getMaxOrdersPerDay());
        dto.setSlotLimitEnabled(entity.isSlotLimitEnabled());
        dto.setMaxOrdersPerSlot(entity.getMaxOrdersPerSlot());
        dto.setCountedStatuses(parseStatuses(entity.getCountedStatuses()).stream().map(Enum::name).toList());
        dto.setServiceHoursEnabled(entity.isServiceHoursEnabled());
        dto.setServiceStartTime(entity.getServiceStartTime().format(TIME_FMT));
        dto.setServiceEndTime(entity.getServiceEndTime().format(TIME_FMT));
        dto.setServiceSlots(parseSlots(entity.getServiceSlotsJson()));
        dto.setMinLeadTimeHours(entity.getMinLeadTimeHours());
        dto.setMaxAdvanceBookingDays(entity.getMaxAdvanceBookingDays());
        dto.setTable10PortionIncreasePercent(TableScalingUtils.safePercent(entity.getTable10PortionIncreasePercent()));
        dto.setTable10PriceIncreasePercent(TableScalingUtils.safePercent(entity.getTable10PriceIncreasePercent()));
        dto.setUpdatedBy(entity.getUpdatedBy());
        dto.setUpdatedAt(entity.getUpdatedAt());
        return dto;
    }
}
