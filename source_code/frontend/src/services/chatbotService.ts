import { apiClient } from './apiClient';
import type { BudgetType } from './types';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SuggestedDishItem {
  id?: number;
  dishId?: number;
  name?: string;
  dishName?: string;
  code?: string;
  imageUrl?: string;
  categoryName?: string;
  description?: string;
  price: number;
  priceTable10?: number;
  quantityPerTable?: number;
  lineTotal?: number;
}

export interface SuggestedMenu {
  name: string;
  reason?: string;
  pricePerTable?: number;
  totalPrice?: number;
  tableCount?: number;
  guestsPerTable?: number;
  totalOrderAmount?: number;
  budgetStatus?: string;
  availabilityStatus?: string;
  dishes: SuggestedDishItem[];
}

export interface AiChatOptions {
  multiOptionMode?: boolean;
  eventType?: string;
  tableCount?: number;
  guestsPerTable?: 6 | 10;
  budgetAmount?: number;
  budgetType?: BudgetType;
  preferences?: string;
  excludedIngredients?: string;
}

export interface AiChatResponse {
  reply: string;
  suggestedQuestions: string[];
  suggestedMenu?: SuggestedMenu | null;
  suggestedMenus?: SuggestedMenu[];
  suggestedDishes?: SuggestedDishItem[];
}

export interface OpenChatbotEventDetail {
  openAdvisorPanel?: boolean;
  prefillPrompt?: string;
}

export const OPEN_CHATBOT_EVENT = 'banquethub:open-chatbot';

export function openChatbotWidget(detail: OpenChatbotEventDetail = { openAdvisorPanel: true }): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent<OpenChatbotEventDetail>(OPEN_CHATBOT_EVENT, { detail }));
  }
}

export const chatbotService = {
  async sendMessage(
    message: string,
    history: ChatMessage[],
    options?: AiChatOptions
  ): Promise<AiChatResponse> {
    const payload = options
      ? { message, history, ...options }
      : { message, history };
    const response = await apiClient.post<{ data: AiChatResponse }>('/ai/chat', payload);
    return response.data.data;
  },
};
