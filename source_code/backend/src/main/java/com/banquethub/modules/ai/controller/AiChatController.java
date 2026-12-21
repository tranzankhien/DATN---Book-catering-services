package com.banquethub.modules.ai.controller;

import com.banquethub.common.dto.ApiResponse;
import com.banquethub.common.security.CustomUserDetails;
import com.banquethub.modules.ai.dto.AiChatRequest;
import com.banquethub.modules.ai.dto.AiChatResponse;
import com.banquethub.modules.ai.service.ChatbotService;
import com.banquethub.modules.users.entity.User;
import com.banquethub.modules.users.repository.UserRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/ai/chat")
@Tag(name = "AI Chatbot Assistant", description = "Trợ lý ảo thông minh tư vấn yến tiệc, chính sách và gợi ý thực đơn trực tiếp")
public class AiChatController {

    private final ChatbotService chatbotService;
    private final UserRepository userRepository;

    public AiChatController(ChatbotService chatbotService, UserRepository userRepository) {
        this.chatbotService = chatbotService;
        this.userRepository = userRepository;
    }

    @PostMapping
    @Operation(summary = "Trò chuyện, hỏi đáp và gợi ý đa thực đơn thông minh với Trợ lý AI BanquetHub")
    public ResponseEntity<ApiResponse<AiChatResponse>> chat(
            @Valid @RequestBody AiChatRequest request,
            @AuthenticationPrincipal CustomUserDetails userDetails
    ) {
        User currentUser = (userDetails != null && userDetails.getId() != null)
                ? userRepository.findById(userDetails.getId()).orElse(null)
                : null;
        AiChatResponse response = chatbotService.chat(request, currentUser);
        return ResponseEntity.ok(ApiResponse.success(response));
    }
}
