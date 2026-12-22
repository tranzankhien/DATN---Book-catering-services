package com.banquethub;

import com.banquethub.modules.ai.config.GeminiProperties;
import com.banquethub.modules.ai.dto.AiChatRequest;
import com.banquethub.modules.ai.dto.AiChatResponse;
import com.banquethub.modules.ai.dto.DishCandidateDto;
import com.banquethub.modules.ai.service.ChatbotService;
import com.banquethub.modules.ai.service.MenuCandidateService;
import com.banquethub.modules.catalog.entity.Dish;
import com.banquethub.modules.catalog.entity.DishCategory;
import com.banquethub.modules.catalog.entity.DishStatus;
import com.banquethub.modules.catalog.repository.DishRepository;
import com.banquethub.modules.orders.dto.PublicBookingSettingsDto;
import com.banquethub.modules.orders.service.BookingSettingsService;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class ChatbotDishCardUnitTest {

    private ChatbotService chatbotService;
    private Dish dishNom;
    private Dish dishCaSong;
    private Dish dishTom;

    @BeforeEach
    void setUp() {
        GeminiProperties props = new GeminiProperties();
        props.setEnabled(false); // test deterministic engine & dish card matching

        DishRepository dishRepo = mock(DishRepository.class);
        MenuCandidateService candidateService = mock(MenuCandidateService.class);
        BookingSettingsService bookingSettings = mock(BookingSettingsService.class);

        DishCategory catKhaiVi = new DishCategory();
        catKhaiVi.setId(1L);
        catKhaiVi.setCode("KHAI_VI");
        catKhaiVi.setName("Khai vị");
        catKhaiVi.setActive(true);

        DishCategory catHaiSan = new DishCategory();
        catHaiSan.setId(2L);
        catHaiSan.setCode("HAI_SAN");
        catHaiSan.setName("Hải sản");
        catHaiSan.setActive(true);

        dishNom = new Dish();
        dishNom.setId(1L);
        dishNom.setCode("DISH-001");
        dishNom.setName("Nộm ngũ sắc");
        dishNom.setDescription("Su hào, cà rốt, tôm sú và tai heo giòn.");
        dishNom.setImageUrl("https://store.public.blob.vercel-storage.com/dishes/DISH-001.jpg");
        dishNom.setPrice(new BigDecimal("80000"));
        dishNom.setPriceTable10(new BigDecimal("130000"));
        dishNom.setStatus(DishStatus.ACTIVE);
        dishNom.setCategory(catKhaiVi);

        dishCaSong = new Dish();
        dishCaSong.setId(22L);
        dishCaSong.setCode("DISH-022");
        dishCaSong.setName("Cá song hấp xì dầu");
        dishCaSong.setDescription("Cá song tươi nguyên con hấp xì dầu Hồng Kông.");
        dishCaSong.setImageUrl("https://store.public.blob.vercel-storage.com/dishes/DISH-022.jpg");
        dishCaSong.setPrice(new BigDecimal("340000"));
        dishCaSong.setPriceTable10(new BigDecimal("545000"));
        dishCaSong.setStatus(DishStatus.ACTIVE);
        dishCaSong.setCategory(catHaiSan);

        dishTom = new Dish();
        dishTom.setId(16L);
        dishTom.setCode("DISH-016");
        dishTom.setName("Tôm sú chiên hoàng bào");
        dishTom.setDescription("Tôm sú tươi bọc khoai tây chiên vàng óng.");
        dishTom.setImageUrl("https://store.public.blob.vercel-storage.com/dishes/DISH-016.jpg");
        dishTom.setPrice(new BigDecimal("260000"));
        dishTom.setPriceTable10(new BigDecimal("415000"));
        dishTom.setStatus(DishStatus.ACTIVE);
        dishTom.setCategory(catHaiSan);

        when(dishRepo.findByStatusOrderByCategoryDisplayOrderAscNameAsc(DishStatus.ACTIVE))
                .thenReturn(List.of(dishNom, dishCaSong, dishTom));

        when(candidateService.getEligibleCandidates(isNull(), anyInt())).thenReturn(List.of(
                new DishCandidateDto(1L, "DISH-001", "Nộm ngũ sắc", "Khai vị", new BigDecimal("80000"), dishNom.getDescription(), dishNom.getImageUrl(), List.of("su hào", "tôm")),
                new DishCandidateDto(22L, "DISH-022", "Cá song hấp xì dầu", "Hải sản", new BigDecimal("340000"), dishCaSong.getDescription(), dishCaSong.getImageUrl(), List.of("cá song")),
                new DishCandidateDto(16L, "DISH-016", "Tôm sú chiên hoàng bào", "Hải sản", new BigDecimal("260000"), dishTom.getDescription(), dishTom.getImageUrl(), List.of("tôm sú"))
        ));

        PublicBookingSettingsDto cfg = new PublicBookingSettingsDto();
        cfg.setMinLeadTimeHours(24);
        cfg.setMaxAdvanceBookingDays(90);
        cfg.setServiceStartTime("07:30");
        cfg.setServiceEndTime("21:30");
        cfg.setServiceSlots(List.of());
        when(bookingSettings.getPublicSettings()).thenReturn(cfg);

        chatbotService = new ChatbotService(props, dishRepo, candidateService, bookingSettings, new ObjectMapper());
    }

    @Test
    @DisplayName("Chatbot returns rich dish card with imageUrl, priceTable10, description when user asks about a specific dish or image")
    void returnsDishCardsForSpecificDishAndCategoryInquiries() {
        AiChatRequest specificReq = new AiChatRequest();
        specificReq.setMessage("Cho tôi xem hình ảnh món cá song hấp xì dầu");

        AiChatResponse specificRes = chatbotService.chat(specificReq);
        assertThat(specificRes.getSuggestedMenu()).isNull();
        assertThat(specificRes.getSuggestedDishes()).hasSize(1);
        AiChatResponse.SuggestedDishDto card = specificRes.getSuggestedDishes().get(0);
        assertThat(card.getId()).isEqualTo(22L);
        assertThat(card.getName()).isEqualTo("Cá song hấp xì dầu");
        assertThat(card.getImageUrl()).isEqualTo("https://store.public.blob.vercel-storage.com/dishes/DISH-022.jpg");
        assertThat(card.getPrice()).isEqualByComparingTo("340000");
        assertThat(card.getPriceTable10()).isEqualByComparingTo("545000");
        assertThat(card.getDescription()).contains("Cá song tươi nguyên con");

        // Category inquiry ("món hải sản") -> returns both seafood dishes with images
        AiChatRequest catReq = new AiChatRequest();
        catReq.setMessage("Cho xem các món hải sản ngon của nhà hàng");
        AiChatResponse catRes = chatbotService.chat(catReq);
        assertThat(catRes.getSuggestedDishes())
                .extracting(AiChatResponse.SuggestedDishDto::getId)
                .containsExactlyInAnyOrder(22L, 16L);

        // First-message dish name without the word "món" ("Nộm ngũ sắc giá sao?") -> passes AiPromptGuard and returns dish card
        AiChatRequest shortDishReq = new AiChatRequest();
        shortDishReq.setMessage("Nộm ngũ sắc giá sao?");
        AiChatResponse shortDishRes = chatbotService.chat(shortDishReq);
        assertThat(shortDishRes.getSuggestedDishes())
                .extracting(AiChatResponse.SuggestedDishDto::getId)
                .containsExactly(1L);

        // Off-topic inquiry -> blocked, zero dish cards leaked
        AiChatRequest offTopic = new AiChatRequest();
        offTopic.setMessage("123 cộng 456 bằng bao nhiêu?");
        AiChatResponse offRes = chatbotService.chat(offTopic);
        assertThat(offRes.getSuggestedDishes()).isEmpty();
        assertThat(offRes.getSuggestedMenu()).isNull();
    }
}
