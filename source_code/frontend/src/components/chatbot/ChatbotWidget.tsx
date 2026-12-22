import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Send,
  X,
  RotateCcw,
  ChefHat,
  ChevronRight,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  Copy,
  Check,
  PhoneCall,
  User,
  Sparkles,
  ExternalLink,
  BookmarkPlus,
  ShoppingBag,
  Maximize2,
  Minimize2,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AiChatOptions,
  chatbotService,
  OPEN_CHATBOT_EVENT,
  OpenChatbotEventDetail,
  SuggestedDishItem,
  SuggestedMenu,
} from '../../services/chatbotService';
import { savedMenuService } from '../../services/savedMenuService';
import { extractErrorMessage } from '../../services/apiClient';
import type { BudgetType } from '../../services/types';
import { extractAiMenuParameters } from '../../utils/aiMenuParser';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { DEFAULT_DISH_IMAGE, handleImageError } from '../../lib/imageConstants';
import { FavoriteDishButton } from '../dishes/FavoriteDishButton';

interface MessageItem {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedMenu?: SuggestedMenu | null;
  suggestedMenus?: SuggestedMenu[];
  suggestedDishes?: SuggestedDishItem[];
  suggestedQuestions?: string[];
  feedback?: 'like' | 'dislike' | null;
}

const STORAGE_CHAT_KEY = 'banquethub_chat_history_v2';
const DRAFT_BUILDER_KEY = 'banquethub_builder_draft';

const EVENT_TYPE_OPTIONS = [
  'Tiệc sinh nhật',
  'Tiệc cưới',
  'Liên hoan công ty',
  'Tiệc gia đình',
  'Thôi nôi / Đầy tháng',
  'Hội nghị / Sự kiện',
];

const INITIAL_WELCOME_MESSAGE: MessageItem = {
  id: 'welcome',
  role: 'assistant',
  content:
    'Dạ xin chào Quý khách! Em là **Chuyên viên Tư vấn & Gợi ý Thực đơn AI BanquetHub**\n\nEm luôn sẵn sàng hỗ trợ Quý khách:\n• **Gợi ý đa phương án thực đơn AI** theo số bàn, ngân sách & món kiêng dị ứng (đối soát tồn kho thực tế)\n• Xem **Chi tiết từng món**, **Lưu thực đơn**, nạp vào **Bàn Phối Món** hoặc **Đặt tiệc ngay** trong khung chat\n• Giải đáp quy chuẩn bàn tiệc (Bàn 6 hoặc 10 khách), cơ chế giữ kho 15 phút, voucher, thanh toán...\n\nQuý khách có thể nhắn trực tiếp nhu cầu hoặc bấm **Bộ lọc gợi ý AI** bên dưới để phối thực đơn ngay ạ!',
  timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
  suggestedQuestions: [
    '💡 Gợi ý thực đơn cưới ~2 triệu/bàn',
    '📸 Cho xem hình ảnh các món hải sản nổi bật',
    '🍖 Thực đơn thôi nôi 5 bàn ngon tiết kiệm',
    '⏰ Thời gian đặt trước & giờ phục vụ thế nào?',
    '📜 Có hoàn tiền khi hủy tiệc không?',
    '⏱️ Khóa giữ kho nguyên liệu 15 phút là gì?',
  ],
};

export const ChatbotWidget: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { showToast } = useToast();

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [pillDismissed, setPillDismissed] = useState(false);
  const [inputMessage, setInputMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Inline AI Menu Advisor Parameters
  const [advisorOpen, setAdvisorOpen] = useState(false);
  const [eventType, setEventType] = useState('Tiệc sinh nhật');
  const [tableCount, setTableCount] = useState<number>(5);
  const [guestsPerTable, setGuestsPerTable] = useState<6 | 10>(6);
  const [budgetAmount, setBudgetAmount] = useState<string>('1500000');
  const [budgetType, setBudgetType] = useState<BudgetType>('PER_TABLE');
  const [excludedIngredients, setExcludedIngredients] = useState<string>('');
  const [preferences, setPreferences] = useState<string>('');
  const [detectedSummary, setDetectedSummary] = useState<string | null>(null);

  // Per-message active tab when multiple menu options are returned
  const [selectedOptionByMsg, setSelectedOptionByMsg] = useState<Record<string, number>>({});

  // Inline save menu state inside chat card
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [saveTitleInput, setSaveTitleInput] = useState<string>('');
  const [submittingSave, setSubmittingSave] = useState<boolean>(false);
  const [previewDishPhoto, setPreviewDishPhoto] = useState<{ url: string; name: string } | null>(null);

  const [messages, setMessages] = useState<MessageItem[]>(() => {
    try {
      const saved = sessionStorage.getItem(STORAGE_CHAT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed;
        }
      }
    } catch {
      // ignore
    }
    return [INITIAL_WELCOME_MESSAGE];
  });

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Listen to global openChatbotWidget events (from HomePage, MySavedMenusPage, /ai-menu redirect, etc.)
  useEffect(() => {
    const handleOpenEvent = (ev: Event) => {
      const customEv = ev as CustomEvent<OpenChatbotEventDetail | undefined>;
      setIsOpen(true);
      if (customEv.detail?.openAdvisorPanel) {
        setAdvisorOpen(true);
      }
      if (customEv.detail?.prefillPrompt) {
        handleInputTextChange(customEv.detail.prefillPrompt);
      }
    };
    window.addEventListener(OPEN_CHATBOT_EVENT, handleOpenEvent);
    return () => window.removeEventListener(OPEN_CHATBOT_EVENT, handleOpenEvent);
  }, []);

  // Auto-save history
  useEffect(() => {
    try {
      sessionStorage.setItem(STORAGE_CHAT_KEY, JSON.stringify(messages));
    } catch {
      // ignore
    }
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      if (!advisorOpen) {
        setTimeout(() => inputRef.current?.focus(), 150);
      }
    }
  }, [isOpen, messages, advisorOpen]);

  const handleInputTextChange = (text: string) => {
    setInputMessage(text);
    if (!text.trim()) {
      setDetectedSummary(null);
      return;
    }

    const extracted = extractAiMenuParameters(text);
    const parts: string[] = [];

    if (extracted.detectedFields.tableCount && extracted.tableCount) {
      setTableCount(extracted.tableCount);
      parts.push(`${extracted.tableCount} bàn`);
    }
    if (extracted.detectedFields.guestsPerTable && extracted.guestsPerTable) {
      const tier: 6 | 10 = extracted.guestsPerTable >= 8 ? 10 : 6;
      setGuestsPerTable(tier);
      parts.push(`Bàn ${tier} khách`);
    }
    if (extracted.detectedFields.budget && extracted.budgetAmount) {
      setBudgetAmount(String(extracted.budgetAmount));
      if (extracted.budgetType) setBudgetType(extracted.budgetType);
      parts.push(
        `${extracted.budgetAmount.toLocaleString('vi-VN')} ₫${
          extracted.budgetType === 'TOTAL_ORDER' ? ' (tổng)' : '/bàn'
        }`
      );
    }
    if (extracted.detectedFields.eventType && extracted.eventType) {
      setEventType(extracted.eventType);
      parts.push(extracted.eventType);
    }
    if (extracted.detectedFields.excludedIngredients && extracted.excludedIngredients) {
      setExcludedIngredients(extracted.excludedIngredients);
      parts.push(`Tránh: ${extracted.excludedIngredients}`);
    }
    if (extracted.detectedFields.preferences && extracted.preferences) {
      setPreferences(extracted.preferences);
    }

    setDetectedSummary(parts.length > 0 ? parts.join(' • ') : null);
  };

  const handleSendMessage = async (textToSend?: string, explicitOptions?: AiChatOptions) => {
    const text = (textToSend ?? inputMessage).trim();
    if (!text || isLoading) return;

    const userMsg: MessageItem = {
      id: 'usr_' + Date.now(),
      role: 'user',
      content: text,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    if (textToSend === undefined) {
      setInputMessage('');
      setDetectedSummary(null);
    }
    setIsLoading(true);

    try {
      const historyPayload = messages
        .filter((m) => m.id !== 'welcome')
        .slice(-6)
        .map((m) => ({
          role: m.role,
          content: m.content,
        }));

      let effectiveOptions: AiChatOptions | undefined = explicitOptions;
      if (!effectiveOptions) {
        const extracted = extractAiMenuParameters(text);
        const hasExplicitNlpMenuParams =
          extracted.detectedFields.budget ||
          extracted.detectedFields.excludedIngredients ||
          extracted.detectedFields.guestsPerTable;
        const asksMenu = /(gợi ý|tư vấn|đề xuất|phối|lên|chọn).*(thực đơn|menu|món|set)|thực đơn/i.test(text);
        if (asksMenu && hasExplicitNlpMenuParams) {
          const resolvedGpt: 6 | 10 =
            extracted.guestsPerTable && extracted.guestsPerTable >= 8 ? 10 : guestsPerTable;
          effectiveOptions = {
            multiOptionMode: true,
            eventType: extracted.eventType || eventType,
            tableCount: extracted.tableCount || tableCount,
            guestsPerTable: resolvedGpt,
            budgetAmount: extracted.budgetAmount,
            budgetType: extracted.budgetType || 'PER_TABLE',
            preferences: extracted.preferences || undefined,
            excludedIngredients: extracted.excludedIngredients || undefined,
          };
        }
      }

      const res = effectiveOptions
        ? await chatbotService.sendMessage(text, historyPayload, effectiveOptions)
        : await chatbotService.sendMessage(text, historyPayload);

      const menusList =
        res.suggestedMenus && res.suggestedMenus.length > 0
          ? res.suggestedMenus
          : res.suggestedMenu
          ? [res.suggestedMenu]
          : undefined;

      const botMsg: MessageItem = {
        id: 'bot_' + Date.now(),
        role: 'assistant',
        content: res.reply || 'Dạ xin lỗi Quý khách, em chưa hiểu rõ yêu cầu. Quý khách vui lòng diễn giải thêm nhé!',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        suggestedMenu: res.suggestedMenu ?? (menusList ? menusList[0] : null),
        suggestedMenus: menusList,
        suggestedDishes:
          res.suggestedDishes && res.suggestedDishes.length > 0 ? res.suggestedDishes : undefined,
        suggestedQuestions:
          res.suggestedQuestions && res.suggestedQuestions.length > 0 ? res.suggestedQuestions : undefined,
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err: any) {
      console.error('Chatbot request error:', err);
      const fallbackMsg: MessageItem = {
        id: 'err_' + Date.now(),
        role: 'assistant',
        content:
          'Dạ xin lỗi Quý khách, hệ thống đang bận xử lý dữ liệu thực đơn. Quý khách có thể liên hệ trực tiếp chuyên viên qua hotline **1900 8899** (24/7) hoặc để lại câu hỏi để em giải đáp ạ!',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        suggestedQuestions: [
          '📞 Số hotline hỗ trợ trực tiếp 1900 8899',
          '📜 Có hoàn tiền khi hủy tiệc không?',
          '⏱️ Giữ kho nguyên liệu 15 phút là gì?',
        ],
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmitAdvisorForm = (e: React.FormEvent) => {
    e.preventDefault();
    const numericBudget = budgetAmount ? Number(budgetAmount.replace(/\D/g, '')) : 0;
    const summaryParts = [
      `Gợi ý thực đơn ${eventType}`,
      `${tableCount} bàn (Bàn ${guestsPerTable} khách/bàn)`,
    ];
    if (numericBudget > 0) {
      summaryParts.push(
        `ngân sách ${numericBudget.toLocaleString('vi-VN')} ₫${
          budgetType === 'TOTAL_ORDER' ? ' tổng tiệc' : '/bàn'
        }`
      );
    }
    if (preferences.trim()) {
      summaryParts.push(`ưa thích: ${preferences.trim()}`);
    }
    if (excludedIngredients.trim()) {
      summaryParts.push(`tránh/dị ứng: ${excludedIngredients.trim()}`);
    }

    const promptText = inputMessage.trim() || summaryParts.join(', ');
    setAdvisorOpen(false);
    if (inputMessage.trim()) {
      setInputMessage('');
      setDetectedSummary(null);
    }

    void handleSendMessage(promptText, {
      multiOptionMode: true,
      eventType,
      tableCount: Math.max(1, Math.min(500, tableCount || 1)),
      guestsPerTable,
      budgetAmount: numericBudget > 0 ? numericBudget : undefined,
      budgetType,
      preferences: preferences.trim() || undefined,
      excludedIngredients: excludedIngredients.trim() || undefined,
    });
  };

  const handleResetChat = () => {
    setMessages([
      {
        ...INITIAL_WELCOME_MESSAGE,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setSelectedOptionByMsg({});
    setSavingKey(null);
    try {
      sessionStorage.removeItem(STORAGE_CHAT_KEY);
    } catch {
      // ignore
    }
    showToast('Đã làm mới cuộc trò chuyện.', 'info');
  };

  const handleCopyMessage = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    showToast('Đã sao chép nội dung tin nhắn.', 'info');
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleFeedback = (id: string, type: 'like' | 'dislike') => {
    setMessages((prev) =>
      prev.map((m) => (m.id === id ? { ...m, feedback: m.feedback === type ? null : type } : m))
    );
    showToast(
      type === 'like'
        ? 'Cảm ơn bạn đã phản hồi hài lòng!'
        : 'Cảm ơn bạn, em sẽ hoàn thiện câu trả lời hơn!',
      'info'
    );
  };

  const buildDraftFromSuggestedMenu = (menu: SuggestedMenu) => {
    const items = (menu.dishes || [])
      .map((d) => ({
        dishId: (d.id ?? d.dishId) as number,
        quantityPerTable: d.quantityPerTable || 1,
      }))
      .filter((it) => Boolean(it.dishId));

    const resolvedTables = menu.tableCount && menu.tableCount >= 1 ? menu.tableCount : 6;
    const resolvedGpt: 6 | 10 = menu.guestsPerTable === 10 ? 10 : 6;
    const resolvedGuests = resolvedTables * resolvedGpt;

    return {
      items,
      tableCount: resolvedTables,
      guestsPerTable: resolvedGpt,
      guestCount: resolvedGuests,
    };
  };

  const handleViewDishDetail = (dishId?: number) => {
    if (!dishId) return;
    // Navigate straight to /dishes/:id while keeping Chatbot open & preserving full chat history
    navigate(`/dishes/${dishId}`);
  };

  const handleLoadMenuToBuilder = (menu: SuggestedMenu) => {
    try {
      const draftData = buildDraftFromSuggestedMenu(menu);
      if (draftData.items.length === 0) {
        showToast('Không tìm thấy danh sách món cụ thể để nạp.', 'info');
        navigate('/menu-builder');
        return;
      }

      sessionStorage.setItem(DRAFT_BUILDER_KEY, JSON.stringify(draftData));
      showToast(
        `Đã nạp thực đơn "${menu.name}" (${draftData.items.length} món) vào Bàn Phối Món!`,
        'success'
      );
      setIsOpen(false);
      navigate('/menu-builder');
    } catch (e) {
      console.error('Error loading menu to builder:', e);
      navigate('/menu-builder');
    }
  };

  const handleDirectCheckoutMenu = (menu: SuggestedMenu) => {
    const draftData = buildDraftFromSuggestedMenu(menu);
    if (draftData.items.length === 0) {
      showToast('Thực đơn chưa có món hợp lệ để đặt tiệc.', 'error');
      return;
    }

    sessionStorage.setItem(DRAFT_BUILDER_KEY, JSON.stringify(draftData));
    const checkoutUrl = `/checkout?tables=${draftData.tableCount}&guests=${draftData.guestCount}&guestsPerTable=${draftData.guestsPerTable}`;

    if (!isAuthenticated || user?.role !== 'ROLE_USER') {
      showToast('Vui lòng đăng nhập tài khoản khách hàng để tiến hành đặt tiệc.', 'info');
      setIsOpen(false);
      navigate(`/login?redirect=${encodeURIComponent(checkoutUrl)}`);
      return;
    }

    setIsOpen(false);
    navigate(checkoutUrl);
  };

  const handleOpenSaveMenuInline = (cardKey: string, menu: SuggestedMenu) => {
    if (!isAuthenticated || user?.role !== 'ROLE_USER') {
      showToast('Vui lòng đăng nhập tài khoản khách hàng để lưu thực đơn.', 'info');
      navigate(`/login?redirect=${encodeURIComponent(location.pathname)}`);
      return;
    }
    setSavingKey(cardKey);
    setSaveTitleInput(menu.name || 'Thực đơn gợi ý AI');
  };

  const handleConfirmSaveMenuInline = async (menu: SuggestedMenu) => {
    if (!saveTitleInput.trim()) {
      showToast('Vui lòng nhập tên thực đơn trước khi lưu.', 'error');
      return;
    }
    const draftData = buildDraftFromSuggestedMenu(menu);
    if (draftData.items.length === 0) {
      showToast('Thực đơn không có món hợp lệ để lưu.', 'error');
      return;
    }

    try {
      setSubmittingSave(true);
      await savedMenuService.createSavedMenu({
        name: saveTitleInput.trim(),
        note: menu.reason?.trim() || null,
        defaultTableCount: draftData.tableCount,
        defaultGuestsPerTable: draftData.guestsPerTable,
        defaultGuestCount: draftData.guestCount,
        source: 'AI_RECOMMENDATION',
        items: draftData.items,
      });
      showToast('Đã lưu thực đơn vào mục Thực đơn đã lưu của tôi!', 'success');
      setSavingKey(null);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể lưu thực đơn.'), 'error');
    } finally {
      setSubmittingSave(false);
    }
  };

  const renderFormattedContent = (content: string) => {
    const lines = content.split('\n');
    return lines.map((line, idx) => {
      const isListItem = line.trim().startsWith('•') || line.trim().startsWith('-');
      const cleanLine = isListItem ? line.replace(/^[•\-]\s*/, '') : line;

      const parts = cleanLine.split(/(\*\*.*?\*\*)/g);
      const parsedSpans = parts.map((part, pIdx) => {
        if (part.startsWith('**') && part.endsWith('**')) {
          return (
            <strong key={pIdx} className="font-semibold text-stone-900">
              {part.slice(2, -2)}
            </strong>
          );
        }
        return <span key={pIdx}>{part}</span>;
      });

      if (isListItem) {
        return (
          <div key={idx} className="flex items-start gap-1.5 pl-1 my-0.5">
            <span className="text-amber-700 font-bold shrink-0">•</span>
            <div className="flex-1">{parsedSpans}</div>
          </div>
        );
      }

      if (!line.trim()) {
        return <div key={idx} className="h-1.5" />;
      }

      return (
        <p key={idx} className="my-0.5 leading-relaxed">
          {parsedSpans}
        </p>
      );
    });
  };

  const shouldHideWidget = ['/checkout', '/orders/confirmation', '/payment', '/employee', '/admin'].some(
    (prefix) => location.pathname.startsWith(prefix)
  );
  if (shouldHideWidget) {
    return null;
  }

  return (
    <>
      {/* Floating Action Button (FAB) */}
      <div className="fixed bottom-6 right-6 z-40 flex items-center gap-3">
        {!isOpen && !pillDismissed && (
          <div className="hidden sm:flex items-center gap-1.5 bg-white/95 pl-4 pr-2 py-2 rounded-full shadow-lg border border-amber-200/90 hover:border-amber-400 hover:shadow-xl transition-[color,background-color,border-color,box-shadow] duration-300 animate-in fade-in slide-in-from-right-4">
            <button
              type="button"
              onClick={() => setIsOpen(true)}
              className="flex items-center gap-2.5 cursor-pointer group"
            >
              <span className="flex h-2.5 w-2.5 relative">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-600"></span>
              </span>
              <span className="text-xs font-medium text-stone-700 group-hover:text-stone-900">
                Tư vấn & Gợi ý thực đơn AI? <strong className="text-amber-800 font-semibold">Mở ngay</strong>
              </span>
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setPillDismissed(true);
              }}
              aria-label="Ẩn gợi ý tư vấn"
              title="Ẩn gợi ý"
              className="p-1 rounded-full text-stone-400 hover:text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setIsOpen((prev) => !prev)}
          className={`relative flex items-center justify-center w-14 h-14 rounded-full shadow-xl transition-[transform,color,background-color,border-color,box-shadow] duration-300 transform active:scale-95 cursor-pointer ${
            isOpen
              ? 'bg-stone-900 text-white hover:bg-stone-800 rotate-90'
              : 'bg-gradient-to-tr from-amber-800 via-amber-700 to-amber-600 text-white hover:shadow-amber-900/40 hover:scale-105'
          }`}
          title={isOpen ? 'Đóng cửa sổ chat' : 'Nhắn tin tư vấn & gợi ý thực đơn AI BanquetHub'}
          aria-label="BanquetHub Tư vấn trực tuyến"
        >
          {isOpen ? (
            <X className="w-6 h-6" />
          ) : (
            <>
              <ChefHat className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-amber-500 border-2 border-white"></span>
              </span>
            </>
          )}
        </button>
      </div>

      {/* Chat & AI Menu Advisor Dialog */}
      {isOpen && (
        <div
          className={`fixed bottom-24 right-4 sm:right-6 bg-white rounded-3xl shadow-2xl border border-stone-200/90 flex flex-col overflow-hidden z-[45] transition-[width,height,color,background-color,border-color,box-shadow] duration-300 animate-in fade-in slide-in-from-bottom-6 ${
            isExpanded
              ? 'w-[calc(100vw-2rem)] sm:w-[580px] h-[82vh] max-h-[760px]'
              : 'w-[calc(100vw-2rem)] sm:w-[445px] h-[620px] max-h-[82vh]'
          }`}
        >
          {/* Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-stone-900 via-stone-800 to-amber-950 text-white flex items-center justify-between border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative shrink-0">
                <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-amber-600 to-amber-400 flex items-center justify-center shadow-md">
                  <ChefHat className="w-5 h-5 text-white" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-stone-900"></span>
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold tracking-tight text-white truncate">
                  Trợ lý Tư vấn & Thực đơn AI
                </h3>
                <p className="text-[11px] text-stone-300 truncate">
                  Trực tuyến 24/7 • Phối thực đơn & đối soát tồn kho
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 text-stone-300 shrink-0">
              <button
                type="button"
                onClick={() => setAdvisorOpen((v) => !v)}
                className={`inline-flex items-center gap-1 px-2 py-1 rounded-xl text-[11px] font-semibold transition-colors cursor-pointer ${
                  advisorOpen
                    ? 'bg-amber-500 text-stone-950'
                    : 'bg-white/10 text-amber-200 hover:bg-white/20 hover:text-white'
                }`}
                title="Mở bộ lọc gợi ý thực đơn AI theo ngân sách & số bàn"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Gợi ý AI</span>
              </button>
              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                className="p-1.5 rounded-xl hover:bg-white/15 hover:text-white transition-colors cursor-pointer hidden sm:inline-flex"
                title={isExpanded ? 'Thu gọn khung chat' : 'Mở rộng khung chat'}
                aria-label={isExpanded ? 'Thu gọn khung chat' : 'Mở rộng khung chat'}
              >
                {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
              <button
                type="button"
                onClick={handleResetChat}
                className="p-1.5 rounded-xl hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                title="Làm mới hội thoại"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-xl hover:bg-white/15 hover:text-white transition-colors cursor-pointer"
                title="Thu nhỏ"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Collapsible AI Menu Advisor Panel (Full replacement for standalone /ai-menu page) */}
          {advisorOpen && (
            <form
              onSubmit={handleSubmitAdvisorForm}
              className="bg-amber-50/90 border-b border-amber-200/90 px-4 py-3 space-y-2.5 shrink-0 max-h-[300px] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-950">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-amber-700" />
                  <span>Cấu hình gợi ý đa phương án thực đơn AI</span>
                </span>
                <button
                  type="button"
                  onClick={() => setAdvisorOpen(false)}
                  className="text-[11px] font-semibold text-stone-500 hover:text-stone-800 cursor-pointer"
                >
                  Ẩn bảng lọc
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">
                    Loại tiệc
                  </label>
                  <select
                    aria-label="Loại tiệc AI"
                    value={eventType}
                    onChange={(e) => setEventType(e.target.value)}
                    className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-amber-600 focus:outline-none"
                  >
                    {EVENT_TYPE_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-1.5">
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">
                      Số bàn
                    </label>
                    <input
                      type="number"
                      aria-label="Số bàn AI"
                      min={1}
                      max={500}
                      value={tableCount}
                      onChange={(e) => setTableCount(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full rounded-xl border border-stone-300 bg-white px-2 py-1.5 text-xs font-bold text-stone-900 focus:border-amber-600 focus:outline-none tabular-nums"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">
                      Quy mô
                    </label>
                    <select
                      aria-label="Loại bàn AI"
                      value={guestsPerTable}
                      onChange={(e) => setGuestsPerTable(Number(e.target.value) === 10 ? 10 : 6)}
                      className="w-full rounded-xl border border-stone-300 bg-white px-1.5 py-1.5 text-xs font-semibold text-stone-900 focus:border-amber-600 focus:outline-none"
                    >
                      <option value={6}>Bàn 6</option>
                      <option value={10}>Bàn 10</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-2">
                <div className="col-span-7">
                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">
                    Ngân sách dự kiến (VNĐ)
                  </label>
                  <input
                    type="number"
                    aria-label="Ngân sách AI"
                    min={0}
                    step={50000}
                    value={budgetAmount}
                    onChange={(e) => setBudgetAmount(e.target.value)}
                    placeholder="VD: 1500000"
                    className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-900 focus:border-amber-600 focus:outline-none tabular-nums"
                  />
                </div>
                <div className="col-span-5">
                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">
                    Tính theo
                  </label>
                  <select
                    aria-label="Kiểu ngân sách AI"
                    value={budgetType}
                    onChange={(e) =>
                      setBudgetType(e.target.value === 'TOTAL_ORDER' ? 'TOTAL_ORDER' : 'PER_TABLE')
                    }
                    className="w-full rounded-xl border border-stone-300 bg-white px-2 py-1.5 text-xs text-stone-900 focus:border-amber-600 focus:outline-none"
                  >
                    <option value="PER_TABLE">Mỗi bàn</option>
                    <option value="TOTAL_ORDER">Tổng tiệc</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">
                    Kiêng / Dị ứng
                  </label>
                  <input
                    type="text"
                    aria-label="Món kiêng dị ứng AI"
                    value={excludedIngredients}
                    onChange={(e) => setExcludedIngredients(e.target.value)}
                    placeholder="VD: tôm, cua, bò..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-amber-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold uppercase text-stone-600 mb-0.5">
                    Khẩu vị ưu tiên
                  </label>
                  <input
                    type="text"
                    aria-label="Khẩu vị ưu tiên AI"
                    value={preferences}
                    onChange={(e) => setPreferences(e.target.value)}
                    placeholder="VD: món nướng, ít cay..."
                    className="w-full rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-stone-900 focus:border-amber-600 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:opacity-50 py-2 px-3 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Tạo phương án thực đơn AI ({tableCount} bàn • Bàn {guestsPerTable} khách)</span>
              </button>
            </form>
          )}

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4 bg-stone-50/70">
            {messages.map((msg) => {
              const menusList =
                msg.suggestedMenus && msg.suggestedMenus.length > 0
                  ? msg.suggestedMenus
                  : msg.suggestedMenu
                  ? [msg.suggestedMenu]
                  : [];
              const activeIdx = Math.min(
                selectedOptionByMsg[msg.id] ?? 0,
                Math.max(0, menusList.length - 1)
              );
              const activeMenu = menusList.length > 0 ? menusList[activeIdx] : null;
              const cardSaveKey = `${msg.id}_${activeIdx}`;
              const unitTablePrice = activeMenu
                ? activeMenu.pricePerTable ?? activeMenu.totalPrice ?? 0
                : 0;
              const effectiveTables = activeMenu?.tableCount && activeMenu.tableCount >= 1 ? activeMenu.tableCount : null;
              const effectiveGpt = activeMenu?.guestsPerTable === 10 ? 10 : 6;

              return (
                <div
                  key={msg.id}
                  className={`flex gap-2.5 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  {msg.role === 'assistant' && (
                    <div className="w-7 h-7 rounded-full bg-amber-100 border border-amber-300/80 flex items-center justify-center shrink-0 mt-0.5 text-amber-800 shadow-2xs">
                      <ChefHat className="w-4 h-4" />
                    </div>
                  )}

                  <div
                    className={`flex flex-col ${
                      msg.role === 'user' ? 'items-end max-w-[85%]' : 'items-start max-w-[92%]'
                    }`}
                  >
                    <div
                      className={`rounded-2xl px-4 py-3 text-[13px] leading-relaxed shadow-xs w-full ${
                        msg.role === 'user'
                          ? 'bg-amber-800 text-white rounded-tr-xs'
                          : 'bg-white text-stone-800 border border-stone-200/80 rounded-tl-xs'
                      }`}
                    >
                      {renderFormattedContent(msg.content)}

                      {/* Rich Dish Showcase Cards when customer asks about specific dishes / images */}
                      {msg.suggestedDishes && msg.suggestedDishes.length > 0 && (
                        <div className="mt-3 space-y-2">
                          {msg.suggestedDishes.map((d, dIdx) => {
                            const resolvedDishId = d.id ?? d.dishId;
                            const resolvedDishName = d.name || d.dishName || `Món #${dIdx + 1}`;
                            const photoSrc = d.imageUrl || DEFAULT_DISH_IMAGE;
                            return (
                              <div
                                key={`dish_card_${resolvedDishId ?? dIdx}_${dIdx}`}
                                className="rounded-xl border border-stone-200/90 bg-stone-50/75 p-2.5 shadow-2xs hover:border-amber-300 transition-colors space-y-2"
                              >
                                <div className="flex items-start gap-2.5">
                                  <button
                                    type="button"
                                    onClick={() => setPreviewDishPhoto({ url: photoSrc, name: resolvedDishName })}
                                    aria-label={`Phóng to ảnh món ${resolvedDishName}`}
                                    title="Bấm để phóng to hình ảnh món ăn"
                                    className="relative w-16 h-16 rounded-xl overflow-hidden border border-stone-200 bg-stone-200 shrink-0 group cursor-zoom-in"
                                  >
                                    <img
                                      src={photoSrc}
                                      alt={resolvedDishName}
                                      onError={handleImageError}
                                      loading="lazy"
                                      decoding="async"
                                      className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                                    />
                                  </button>

                                  <div className="min-w-0 flex-1 space-y-0.5">
                                    {d.categoryName && (
                                      <span className="inline-block rounded-md bg-amber-100/80 text-amber-900 px-1.5 py-0.5 text-[10px] font-bold">
                                        {d.categoryName}
                                      </span>
                                    )}
                                    <p className="text-xs font-bold text-stone-900 leading-snug truncate">
                                      {resolvedDishName}
                                    </p>
                                    {d.description && (
                                      <p className="text-[11px] text-stone-500 line-clamp-2 leading-snug">
                                        {d.description}
                                      </p>
                                    )}
                                    <div className="pt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] tabular-nums">
                                      <span className="font-extrabold text-amber-900">
                                        {d.price?.toLocaleString('vi-VN')} ₫/phần (Bàn 6)
                                      </span>
                                      {d.priceTable10 && (
                                        <span className="text-[10px] font-medium text-stone-500">
                                          • Bàn 10: {d.priceTable10.toLocaleString('vi-VN')} ₫
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {resolvedDishId && (
                                  <div className="flex items-center justify-end gap-1.5 pt-1 border-t border-stone-200/70">
                                    <FavoriteDishButton
                                      dishId={resolvedDishId}
                                      dishName={resolvedDishName}
                                      variant="button"
                                      className="!h-7 !px-2.5 !rounded-lg !text-[11px]"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleViewDishDetail(resolvedDishId)}
                                      aria-label={`Xem chi tiết món ${resolvedDishName}`}
                                      className="inline-flex items-center gap-1 h-7 px-2.5 rounded-lg bg-amber-700 hover:bg-amber-800 text-[11px] font-bold text-white shadow-2xs transition-colors cursor-pointer"
                                    >
                                      <span>Xem chi tiết</span>
                                      <ExternalLink className="w-3 h-3" />
                                    </button>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {/* Interactive Multi-Option Menu Recommendation Card */}
                      {activeMenu && (
                        <div className="mt-3 bg-amber-50/75 -mx-1.5 px-3 py-3 rounded-xl border border-amber-200/90 shadow-2xs space-y-2.5">
                          {/* Option Switcher Tabs when AI returned 2-3 options */}
                          {menusList.length > 1 && (
                            <div className="flex flex-wrap gap-1.5 pb-2 border-b border-amber-200/70">
                              {menusList.map((mOpt, mIdx) => {
                                const selected = mIdx === activeIdx;
                                return (
                                  <button
                                    key={mIdx}
                                    type="button"
                                    onClick={() => {
                                      setSelectedOptionByMsg((prev) => ({ ...prev, [msg.id]: mIdx }));
                                      setSavingKey(null);
                                    }}
                                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors cursor-pointer ${
                                      selected
                                        ? 'bg-amber-700 text-white shadow-2xs'
                                        : 'bg-white text-amber-900 border border-amber-200 hover:bg-amber-100/70'
                                    }`}
                                  >
                                    Phương án {mIdx + 1}
                                  </button>
                                );
                              })}
                            </div>
                          )}

                          {/* Menu Title & Price Header */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-amber-800">
                                <ChefHat className="w-3.5 h-3.5 text-amber-800 shrink-0" />
                                <span>
                                  Set thực đơn đề xuất
                                  {effectiveTables
                                    ? ` (${effectiveTables} bàn • Bàn ${effectiveGpt} khách)`
                                    : ''}
                                </span>
                              </span>
                              <p className="text-xs font-bold text-stone-900 mt-0.5">
                                {activeMenu.name}
                              </p>
                            </div>
                            <div className="text-right shrink-0">
                              <span className="block text-xs font-extrabold text-amber-900 tabular-nums">
                                {unitTablePrice.toLocaleString('vi-VN')} ₫/bàn
                              </span>
                              {activeMenu.totalOrderAmount && effectiveTables && effectiveTables > 1 && (
                                <span className="block text-[10px] font-semibold text-stone-500 tabular-nums">
                                  Tổng {effectiveTables} bàn: {activeMenu.totalOrderAmount.toLocaleString('vi-VN')} ₫
                                </span>
                              )}
                            </div>
                          </div>

                          {activeMenu.reason && (
                            <p className="text-[11px] text-stone-600 bg-white/80 rounded-lg px-2.5 py-1.5 border border-amber-100 leading-snug">
                              {activeMenu.reason}
                            </p>
                          )}

                          {/* Dish Rows with Thumbnail, Favorite & Direct "Chi tiết" Navigation Button */}
                          <div className="space-y-1.5">
                            {activeMenu.dishes?.map((d, dIdx) => {
                              const resolvedDishId = d.id ?? d.dishId;
                              const resolvedDishName = d.name || d.dishName || `Món #${dIdx + 1}`;
                              const qty = d.quantityPerTable && d.quantityPerTable > 1 ? d.quantityPerTable : 1;
                              const rowPrice = d.lineTotal ?? d.price * qty;
                              const photoSrc = d.imageUrl || DEFAULT_DISH_IMAGE;

                              return (
                                <div
                                  key={`${resolvedDishId ?? dIdx}_${dIdx}`}
                                  className="flex items-center justify-between gap-2 text-[11px] text-stone-700 bg-white/95 px-2 py-1.5 rounded-lg border border-stone-200/70 hover:border-amber-300 transition-colors"
                                >
                                  <button
                                    type="button"
                                    onClick={() => setPreviewDishPhoto({ url: photoSrc, name: resolvedDishName })}
                                    aria-label={`Phóng to ảnh món ${resolvedDishName}`}
                                    title="Bấm để phóng to hình ảnh món ăn"
                                    className="w-10 h-10 rounded-lg overflow-hidden border border-stone-200 bg-stone-100 shrink-0 cursor-zoom-in"
                                  >
                                    <img
                                      src={photoSrc}
                                      alt={resolvedDishName}
                                      onError={handleImageError}
                                      loading="lazy"
                                      decoding="async"
                                      className="h-full w-full object-cover"
                                    />
                                  </button>

                                  <div className="min-w-0 flex-1">
                                    <div className="font-semibold text-stone-900 truncate">
                                      {dIdx + 1}. {resolvedDishName}
                                    </div>
                                    <div className="text-[10px] text-stone-500 flex items-center gap-1.5 tabular-nums">
                                      {d.categoryName && <span>{d.categoryName} •</span>}
                                      <span>
                                        {qty > 1 ? `${qty} phần × ` : ''}
                                        {d.price?.toLocaleString('vi-VN')} ₫
                                      </span>
                                      {qty > 1 && (
                                        <span className="font-semibold text-stone-700">
                                          (= {rowPrice?.toLocaleString('vi-VN')} ₫)
                                        </span>
                                      )}
                                    </div>
                                  </div>

                                  {resolvedDishId && (
                                    <div className="flex items-center gap-1 shrink-0">
                                      <FavoriteDishButton
                                        dishId={resolvedDishId}
                                        dishName={resolvedDishName}
                                        variant="icon"
                                        className="!h-7 !w-7 !rounded-lg"
                                      />
                                      <button
                                        type="button"
                                        onClick={() => handleViewDishDetail(resolvedDishId)}
                                        aria-label={`Xem chi tiết món ${resolvedDishName}`}
                                        title={`Mở trang chi tiết món ${resolvedDishName}`}
                                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-amber-200 bg-amber-50/80 hover:bg-amber-100 text-[10px] font-bold text-amber-900 shrink-0 transition-colors cursor-pointer"
                                      >
                                        <span>Chi tiết</span>
                                        <ExternalLink className="w-2.5 h-2.5" />
                                      </button>
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>

                          {/* Inline Save Menu Form */}
                          {savingKey === cardSaveKey && (
                            <div className="bg-white rounded-xl p-2.5 border border-amber-300 space-y-2">
                              <label className="block text-[10px] font-bold uppercase text-stone-600">
                                Đặt tên thực đơn để lưu vào tài khoản
                              </label>
                              <div className="flex items-center gap-1.5">
                                <input
                                  type="text"
                                  aria-label="Tên thực đơn lưu từ Chatbot"
                                  value={saveTitleInput}
                                  onChange={(e) => setSaveTitleInput(e.target.value)}
                                  maxLength={120}
                                  className="flex-1 rounded-lg border border-stone-300 px-2.5 py-1.5 text-xs text-stone-900 focus:border-amber-600 focus:outline-none"
                                />
                                <button
                                  type="button"
                                  disabled={submittingSave}
                                  onClick={() => handleConfirmSaveMenuInline(activeMenu)}
                                  className="px-2.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-bold cursor-pointer disabled:opacity-50 shrink-0"
                                >
                                  {submittingSave ? 'Đang lưu...' : 'Xác nhận lưu'}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSavingKey(null)}
                                  className="px-2 py-1.5 rounded-lg border border-stone-200 text-stone-600 hover:bg-stone-100 text-[11px] font-semibold cursor-pointer shrink-0"
                                >
                                  Hủy
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Primary + Secondary Menu Actions */}
                          <div className="space-y-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => handleLoadMenuToBuilder(activeMenu)}
                              className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-amber-700 hover:bg-amber-800 text-white text-xs font-bold shadow-xs transition-colors cursor-pointer active:scale-98"
                            >
                              <ChefHat className="w-3.5 h-3.5" />
                              <span>Nạp vào Bàn Phối Món & Tùy chỉnh</span>
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>

                            <div className="grid grid-cols-2 gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleOpenSaveMenuInline(cardSaveKey, activeMenu)}
                                className="inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg border border-amber-300 bg-white hover:bg-amber-50 text-amber-900 text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                <BookmarkPlus className="w-3.5 h-3.5 text-amber-700" />
                                <span>Lưu thực đơn</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDirectCheckoutMenu(activeMenu)}
                                className="inline-flex items-center justify-center gap-1 py-1.5 px-2.5 rounded-lg bg-stone-900 hover:bg-stone-800 text-white text-[11px] font-bold transition-colors cursor-pointer"
                              >
                                <ShoppingBag className="w-3.5 h-3.5" />
                                <span>Đặt tiệc ngay</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Message Footer Actions (Timestamp + Copy + Feedback) */}
                    <div className="flex items-center gap-2 mt-1 px-1 text-[11px] text-stone-400">
                      <span>{msg.timestamp}</span>

                      {msg.role === 'assistant' && (
                        <div className="flex items-center gap-1 ml-1">
                          <button
                            type="button"
                            onClick={() => handleCopyMessage(msg.id, msg.content)}
                            className="p-0.5 rounded hover:text-stone-700 transition-colors cursor-pointer"
                            title="Sao chép câu trả lời"
                          >
                            {copiedId === msg.id ? (
                              <Check className="w-3 h-3 text-emerald-600" />
                            ) : (
                              <Copy className="w-3 h-3" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'like')}
                            className={`p-0.5 rounded transition-colors cursor-pointer ${
                              msg.feedback === 'like' ? 'text-amber-700 font-bold' : 'hover:text-stone-700'
                            }`}
                            title="Hài lòng"
                          >
                            <ThumbsUp className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleFeedback(msg.id, 'dislike')}
                            className={`p-0.5 rounded transition-colors cursor-pointer ${
                              msg.feedback === 'dislike' ? 'text-rose-600 font-bold' : 'hover:text-stone-700'
                            }`}
                            title="Chưa hài lòng"
                          >
                            <ThumbsDown className="w-3 h-3" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Follow-up Question Chips */}
                    {msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2.5">
                        {msg.suggestedQuestions.map((q, qIdx) => (
                          <button
                            key={qIdx}
                            type="button"
                            onClick={() => handleSendMessage(q)}
                            disabled={isLoading}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs bg-white border border-amber-200/90 text-amber-900 hover:bg-amber-50 hover:border-amber-400 transition-[color,background-color,border-color,box-shadow] shadow-2xs cursor-pointer text-left disabled:opacity-50"
                          >
                            <span>{q}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {msg.role === 'user' && (
                    <div className="w-7 h-7 rounded-full bg-stone-200 flex items-center justify-center shrink-0 mt-0.5 text-stone-600 shadow-2xs">
                      <User className="w-4 h-4" />
                    </div>
                  )}
                </div>
              );
            })}

            {isLoading && (
              <div className="flex items-start gap-2.5">
                <div className="w-7 h-7 rounded-full bg-amber-100 border border-amber-300/80 flex items-center justify-center shrink-0 text-amber-800 shadow-2xs">
                  <ChefHat className="w-4 h-4" />
                </div>
                <div className="bg-white border border-stone-200/80 rounded-2xl rounded-tl-xs px-4 py-3 shadow-2xs flex items-center gap-2">
                  <div className="flex gap-1.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-bounce [animation-delay:-0.3s]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-bounce [animation-delay:-0.15s]"></span>
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-700 animate-bounce"></span>
                  </div>
                  <span className="text-xs text-stone-500 font-medium">
                    Đang đối soát tồn kho & soạn gợi ý...
                  </span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Footer Input */}
          <div className="p-3 bg-white border-t border-stone-200/80 shrink-0 space-y-2">
            {detectedSummary && !advisorOpen && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-amber-50 border border-amber-200/80 px-2.5 py-1 text-[10px] text-amber-900">
                <span className="truncate">
                  <strong className="font-bold">Tự nhận diện:</strong> {detectedSummary}
                </span>
                <button
                  type="button"
                  onClick={() => setAdvisorOpen(true)}
                  className="font-bold text-amber-800 underline shrink-0 cursor-pointer"
                >
                  Chỉnh thêm
                </button>
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSendMessage();
              }}
              className="flex items-center gap-1.5"
            >
              <button
                type="button"
                onClick={() => setAdvisorOpen((v) => !v)}
                aria-label="Bộ lọc gợi ý thực đơn AI"
                title="Cấu hình số bàn, ngân sách & món kiêng để AI phối 3 phương án thực đơn"
                className={`inline-flex items-center justify-center w-9 h-9 rounded-xl border transition-colors cursor-pointer shrink-0 ${
                  advisorOpen
                    ? 'bg-amber-100 border-amber-400 text-amber-900'
                    : 'bg-stone-50 border-stone-200 text-amber-800 hover:bg-amber-50 hover:border-amber-300'
                }`}
              >
                <SlidersHorizontal className="w-4 h-4" />
              </button>

              <input
                ref={inputRef}
                type="text"
                value={inputMessage}
                onChange={(e) => handleInputTextChange(e.target.value)}
                placeholder="Hỏi về món ăn, ngân sách, hợp đồng..."
                disabled={isLoading}
                className="flex-1 bg-stone-50 border border-stone-200/90 rounded-2xl px-3.5 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:outline-none focus:ring-2 focus:ring-amber-500/20 focus:border-amber-600 transition-[color,background-color,border-color,box-shadow] disabled:opacity-50"
              />
              <button
                type="submit"
                disabled={!inputMessage.trim() || isLoading}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl bg-amber-700 hover:bg-amber-800 disabled:bg-stone-200 text-white disabled:text-stone-400 transition-colors cursor-pointer disabled:cursor-not-allowed shadow-xs shrink-0"
                title="Gửi tin nhắn"
              >
                {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              </button>
            </form>

            <div className="flex items-center justify-between text-[10px] text-stone-400 px-1">
              <span>BanquetHub • Tư vấn & Phối thực đơn AI trực tuyến</span>
              <span
                className="flex items-center gap-1 text-amber-800 font-semibold cursor-pointer"
                onClick={() => window.open('tel:19008899')}
              >
                <PhoneCall className="w-2.5 h-2.5" /> 1900 8899
              </span>
            </div>
          </div>
        </div>
      )}

      {previewDishPhoto &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Ảnh phóng to món ${previewDishPhoto.name}`}
            className="fixed inset-0 z-[140] bg-stone-950/90 backdrop-blur-sm flex flex-col items-center justify-center p-4"
            onClick={() => setPreviewDishPhoto(null)}
          >
            <button
              type="button"
              onClick={() => setPreviewDishPhoto(null)}
              aria-label="Đóng ảnh phóng to"
              className="absolute top-4 right-4 h-10 w-10 rounded-full bg-white/10 hover:bg-white/20 text-white flex items-center justify-center border border-white/20 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={previewDishPhoto.url}
              alt={previewDishPhoto.name}
              onError={handleImageError}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] max-w-[92vw] object-contain rounded-2xl shadow-2xl border border-white/15"
            />
            <p className="mt-3 text-sm font-bold text-white tracking-tight">{previewDishPhoto.name}</p>
          </div>,
          document.body
        )}
    </>
  );
};
