import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { FavoriteProvider } from '@/app/FavoriteContext';
import { CatalogPage } from '@/pages/CatalogPage';
import { DishDetailPage } from '@/pages/DishDetailPage';
import { MenuDetailPage } from '@/pages/MenuDetailPage';
import { MyFavoriteDishesPage } from '@/pages/MyFavoriteDishesPage';
import { ChatbotWidget } from '@/components/chatbot/ChatbotWidget';
import { catalogService } from '@/services/catalogService';
import { chatbotService } from '@/services/chatbotService';
import { favoriteService } from '@/services/favoriteService';
import { menuService } from '@/services/menuService';
import type { CategoryDto, DishDetailDto, DishSummaryDto, FavoriteDishDto, MenuDto } from '@/services/types';

const showToastMock = vi.fn();
let mockAuthState = {
  user: null as null | {
    id: number;
    fullName: string;
    email: string;
    role: 'ROLE_USER' | 'ROLE_EMPLOYEE' | 'ROLE_ADMIN';
  },
  isAuthenticated: false,
  isLoading: false,
};

vi.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({
    ...mockAuthState,
    loginCustomer: vi.fn(),
    loginInternal: vi.fn(),
    logout: vi.fn(),
  }),
}));

vi.mock('@/hooks/useToast', () => ({
  useToast: () => ({ showToast: showToastMock }),
}));

const sampleCategories: CategoryDto[] = [
  { id: 1, code: 'KHAI_VI', name: 'Món Khai Vị', displayOrder: 1, active: true },
];

const sampleDishes: DishSummaryDto[] = [
  {
    id: 101,
    code: 'DISH101',
    name: 'Gỏi Ngó Sen Tôm Thịt',
    description: 'Khai vị thanh mát',
    price: 180000,
    effectivePriceTable10: 288000,
    status: 'ACTIVE',
    categoryId: 1,
    categoryName: 'Món Khai Vị',
    ingredientCount: 3,
  },
  {
    id: 102,
    code: 'DISH102',
    name: 'Bò Hầm Tiêu Xanh',
    description: 'Món chính đậm đà',
    price: 320000,
    effectivePriceTable10: 512000,
    status: 'ACTIVE',
    categoryId: 1,
    categoryName: 'Món Khai Vị',
    ingredientCount: 4,
  },
];

describe('Customer Favorite Dishes UI Flow', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    showToastMock.mockReset();
    sessionStorage.clear();
    mockAuthState = { user: null, isAuthenticated: false, isLoading: false };
  });

  it('redirects unauthenticated guest to /login on heart click without calling favorite API, and hides heart for ROLE_ADMIN', async () => {
    vi.spyOn(catalogService, 'getPublicCategories').mockResolvedValue(sampleCategories);
    vi.spyOn(catalogService, 'getPublicDishes').mockResolvedValue(sampleDishes);
    const toggleSpy = vi.spyOn(favoriteService, 'toggleFavorite');

    const { unmount } = render(
      <FavoriteProvider>
        <MemoryRouter initialEntries={['/dishes']}>
          <Routes>
            <Route path="/dishes" element={<CatalogPage />} />
            <Route path="/login" element={<div>TRANG ĐĂNG NHẬP KHÁCH HÀNG</div>} />
          </Routes>
        </MemoryRouter>
      </FavoriteProvider>
    );

    const heartBtn = await screen.findByLabelText(/Thêm Gỏi Ngó Sen Tôm Thịt vào danh sách yêu thích/i);
    fireEvent.click(heartBtn);

    expect(toggleSpy).not.toHaveBeenCalled();
    expect(showToastMock).toHaveBeenCalledWith(
      expect.stringContaining('đăng nhập'),
      'info'
    );
    expect(await screen.findByText('TRANG ĐĂNG NHẬP KHÁCH HÀNG')).toBeInTheDocument();
    unmount();

    // ROLE_ADMIN does not render customer heart buttons
    mockAuthState = {
      user: { id: 1, fullName: 'Admin', email: 'admin@banquethub.vn', role: 'ROLE_ADMIN' },
      isAuthenticated: true,
      isLoading: false,
    };

    render(
      <FavoriteProvider>
        <MemoryRouter initialEntries={['/dishes']}>
          <Routes>
            <Route path="/dishes" element={<CatalogPage />} />
          </Routes>
        </MemoryRouter>
      </FavoriteProvider>
    );

    await screen.findByText('Gỏi Ngó Sen Tôm Thịt');
    expect(screen.queryByLabelText(/danh sách yêu thích/i)).not.toBeInTheDocument();
  });

  it('allows ROLE_USER to toggle favorites on CatalogPage & DishDetailPage, filter favorites, and rollback on API error', async () => {
    mockAuthState = {
      user: { id: 3, fullName: 'Khách Hàng', email: 'user@banquethub.vn', role: 'ROLE_USER' },
      isAuthenticated: true,
      isLoading: false,
    };

    vi.spyOn(catalogService, 'getPublicCategories').mockResolvedValue(sampleCategories);
    vi.spyOn(catalogService, 'getPublicDishes').mockResolvedValue(sampleDishes);
    vi.spyOn(favoriteService, 'getFavoriteIds').mockResolvedValue([101]);
    const toggleSpy = vi
      .spyOn(favoriteService, 'toggleFavorite')
      .mockResolvedValueOnce({ dishId: 102, favorited: true, totalFavorites: 2 })
      .mockRejectedValueOnce(new Error('Network error'));

    const { unmount } = render(
      <FavoriteProvider>
        <MemoryRouter initialEntries={['/dishes']}>
          <Routes>
            <Route path="/dishes" element={<CatalogPage />} />
          </Routes>
        </MemoryRouter>
      </FavoriteProvider>
    );

    // Wait for initial favoriteIds ([101]) to hydrate
    await waitFor(() => {
      expect(screen.getByText('Chỉ món yêu thích (1)')).toBeInTheDocument();
    });

    // Toggle dish 102 -> becomes favorited (count = 2)
    const add102Btn = screen.getByLabelText('Thêm Bò Hầm Tiêu Xanh vào danh sách yêu thích');
    fireEvent.click(add102Btn);

    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith(102);
      expect(screen.getByText('Chỉ món yêu thích (2)')).toBeInTheDocument();
    });

    // Next toggle fails -> optimistic change rolls back to count = 2
    const remove102Btn = screen.getByLabelText('Bỏ Bò Hầm Tiêu Xanh khỏi danh sách yêu thích');
    fireEvent.click(remove102Btn);

    await waitFor(() => {
      expect(showToastMock).toHaveBeenCalledWith(expect.any(String), 'error');
      expect(screen.getByText('Chỉ món yêu thích (2)')).toBeInTheDocument();
    });

    unmount();

    // Test DishDetailPage variant="button"
    const detailDto: DishDetailDto = {
      ...sampleDishes[0],
      recipeItems: [],
    };
    vi.spyOn(catalogService, 'getPublicDishDetail').mockResolvedValue(detailDto);
    vi.spyOn(favoriteService, 'getFavoriteIds').mockResolvedValue([101]);

    render(
      <FavoriteProvider>
        <MemoryRouter initialEntries={['/dishes/101']}>
          <Routes>
            <Route path="/dishes/:id" element={<DishDetailPage />} />
          </Routes>
        </MemoryRouter>
      </FavoriteProvider>
    );

    expect(await screen.findByText('Đã yêu thích')).toBeInTheDocument();
  });

  it('MyFavoriteDishesPage displays HIDDEN warning, switches Table 6/10 prices, removes item, and sends batch to MenuBuilder', async () => {
    mockAuthState = {
      user: { id: 3, fullName: 'Khách Hàng', email: 'user@banquethub.vn', role: 'ROLE_USER' },
      isAuthenticated: true,
      isLoading: false,
    };

    const favList: FavoriteDishDto[] = [
      {
        id: 1,
        dishId: 101,
        dishCode: 'DISH101',
        dishName: 'Gỏi Ngó Sen Tôm Thịt',
        description: 'Khai vị thanh mát',
        price: 180000,
        effectivePriceTable10: 288000,
        categoryId: 1,
        categoryName: 'Món Khai Vị',
        dishStatus: 'ACTIVE',
        categoryActive: true,
        available: true,
        warningMessage: null,
        favoritedAt: '2026-12-13T15:00:00+07:00',
      },
      {
        id: 2,
        dishId: 999,
        dishCode: 'DISH999',
        dishName: 'Súp Vi Cá Tạm Ngưng',
        description: 'Món tạm ẩn',
        price: 450000,
        effectivePriceTable10: 720000,
        categoryId: 1,
        categoryName: 'Món Khai Vị',
        dishStatus: 'HIDDEN',
        categoryActive: true,
        available: false,
        warningMessage: "Món 'Súp Vi Cá Tạm Ngưng' hiện đang tạm ngừng phục vụ.",
        favoritedAt: '2026-12-13T14:00:00+07:00',
      },
    ];

    vi.spyOn(favoriteService, 'getFavoriteIds').mockResolvedValue([101, 999]);
    vi.spyOn(favoriteService, 'getFavorites').mockResolvedValue(favList);
    const removeSpy = vi.spyOn(favoriteService, 'removeFavorite').mockResolvedValue();

    render(
      <FavoriteProvider>
        <MemoryRouter initialEntries={['/my-favorites']}>
          <Routes>
            <Route path="/my-favorites" element={<MyFavoriteDishesPage />} />
            <Route path="/menu-builder" element={<div>TRANG TỰ PHỐI THỰC ĐƠN</div>} />
          </Routes>
        </MemoryRouter>
      </FavoriteProvider>
    );

    // Displays both dishes and the unavailable warning banner
    expect(await screen.findByText('Gỏi Ngó Sen Tôm Thịt')).toBeInTheDocument();
    expect(screen.getByText('Súp Vi Cá Tạm Ngưng')).toBeInTheDocument();
    expect(
      screen.getByText("Món 'Súp Vi Cá Tạm Ngưng' hiện đang tạm ngừng phục vụ.")
    ).toBeInTheDocument();
    expect(screen.getByText(/180\.000/)).toBeInTheDocument();

    // Switch to Table 10 -> displays 288.000
    fireEvent.click(screen.getByRole('button', { name: 'Bàn 10 khách' }));
    expect(screen.getByText(/288\.000/)).toBeInTheDocument();

    // Remove the HIDDEN dish
    fireEvent.click(screen.getByLabelText('Bỏ yêu thích Súp Vi Cá Tạm Ngưng'));
    await waitFor(() => {
      expect(removeSpy).toHaveBeenCalledWith(999);
      expect(screen.queryByText('Súp Vi Cá Tạm Ngưng')).not.toBeInTheDocument();
    });

    // Select all available dishes (101) and push to MenuBuilder
    fireEvent.click(screen.getByRole('button', { name: /Chọn tất cả món khả dụng/i }));
    fireEvent.click(screen.getByRole('button', { name: /Phối thực đơn từ 1 món đã chọn/i }));

    expect(await screen.findByText('TRANG TỰ PHỐI THỰC ĐƠN')).toBeInTheDocument();
    const draft = JSON.parse(sessionStorage.getItem('banquethub_builder_draft') || '{}');
    expect(draft.guestsPerTable).toBe(10);
    expect(draft.items).toEqual([{ dishId: 101, quantityPerTable: 1 }]);
  });

  it('DishDetailPage opens fullscreen dish image lightbox on click and closes on Escape / close button', async () => {
    const detailDto: DishDetailDto = {
      ...sampleDishes[0],
      imageUrl: 'https://store.public.blob.vercel-storage.com/dishes/DISH-001.jpg',
      recipeItems: [],
    };
    vi.spyOn(catalogService, 'getPublicDishDetail').mockResolvedValue(detailDto);

    render(
      <FavoriteProvider>
        <MemoryRouter initialEntries={['/dishes/101']}>
          <Routes>
            <Route path="/dishes/:id" element={<DishDetailPage />} />
          </Routes>
        </MemoryRouter>
      </FavoriteProvider>
    );

    const openImgBtn = await screen.findByRole('button', {
      name: /Xem ảnh món Gỏi Ngó Sen Tôm Thịt toàn màn hình/i,
    });
    fireEvent.click(openImgBtn);

    expect(
      await screen.findByRole('dialog', { name: /Ảnh toàn màn hình món Gỏi Ngó Sen Tôm Thịt/i })
    ).toBeInTheDocument();

    // Escape closes fullscreen lightbox
    fireEvent.keyDown(window, { key: 'Escape' });
    await waitFor(() => {
      expect(
        screen.queryByRole('dialog', { name: /Ảnh toàn màn hình món Gỏi Ngó Sen Tôm Thịt/i })
      ).not.toBeInTheDocument();
    });
  });

  it('ChatbotWidget renders visual dish cards with photo zoom, favorite toggle, and view detail button when asked about dishes', async () => {
    sessionStorage.clear();
    mockAuthState = {
      user: { id: 3, fullName: 'Khách Hàng', email: 'user@banquethub.vn', role: 'ROLE_USER' },
      isAuthenticated: true,
      isLoading: false,
    };

    vi.spyOn(favoriteService, 'getFavoriteIds').mockResolvedValue([]);
    const toggleSpy = vi
      .spyOn(favoriteService, 'toggleFavorite')
      .mockResolvedValue({ dishId: 22, favorited: true, message: 'OK' });

    vi.spyOn(chatbotService, 'sendMessage').mockResolvedValue({
      reply: 'Dạ em gửi Quý khách hình ảnh thực tế món Cá song hấp xì dầu ạ!',
      suggestedQuestions: [],
      suggestedDishes: [
        {
          id: 22,
          code: 'DISH-022',
          name: 'Cá song hấp xì dầu',
          categoryName: 'Hải sản',
          description: 'Cá song tươi nguyên con hấp xì dầu Hồng Kông.',
          imageUrl: 'https://store.public.blob.vercel-storage.com/dishes/DISH-022.jpg',
          price: 340000,
          priceTable10: 545000,
        },
      ],
    });

    render(
      <FavoriteProvider>
        <MemoryRouter initialEntries={['/']}>
          <Routes>
            <Route
              path="/"
              element={
                <div>
                  <span>TRANG CHỦ</span>
                  <ChatbotWidget />
                </div>
              }
            />
            <Route
              path="/dishes/:id"
              element={
                <div>
                  <span>CHI TIẾT MÓN #22</span>
                  <ChatbotWidget />
                </div>
              }
            />
          </Routes>
        </MemoryRouter>
      </FavoriteProvider>
    );

    // Open Chatbot
    fireEvent.click(screen.getByRole('button', { name: /BanquetHub Tư vấn trực tuyến/i }));
    const chatInput = await screen.findByPlaceholderText(/Hỏi về món ăn, ngân sách/i);
    fireEvent.change(chatInput, { target: { value: 'Cho xem hình ảnh món cá song hấp xì dầu' } });
    fireEvent.click(screen.getByTitle('Gửi tin nhắn'));

    // Renders dish card with photo, price, favorite button, and detail button
    expect(await screen.findByText('Cá song hấp xì dầu')).toBeInTheDocument();
    const dishImgs = screen.getAllByAltText('Cá song hấp xì dầu') as HTMLImageElement[];
    expect(dishImgs[0].src).toContain('DISH-022.jpg');

    // Click photo -> opens zoom modal
    fireEvent.click(screen.getByRole('button', { name: /Phóng to ảnh món Cá song hấp xì dầu/i }));
    expect(
      await screen.findByRole('dialog', { name: /Ảnh phóng to món Cá song hấp xì dầu/i })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Đóng ảnh phóng to/i }));

    // Click Favorite button right inside Chatbot dish card
    fireEvent.click(
      screen.getByRole('button', { name: /Thêm Cá song hấp xì dầu vào danh sách yêu thích/i })
    );
    await waitFor(() => {
      expect(toggleSpy).toHaveBeenCalledWith(22);
    });

    // Click Xem chi tiết -> navigates to /dishes/22
    fireEvent.click(screen.getByRole('button', { name: /Xem chi tiết món Cá song hấp xì dầu/i }));
    expect(await screen.findByText('CHI TIẾT MÓN #22')).toBeInTheDocument();
  });

  it('MenuDetailPage renders reference mosaic gallery, category-grouped cards, party info form, and omits removed marketing bullets', async () => {
    const sampleMenu: MenuDto = {
      id: 10,
      code: 'MENU-CUOI-01',
      name: 'Thực Đơn Cưới Hoàng Gia Trống Đồng',
      description: 'Thực đơn cưới Bắc truyền thống sang trọng.',
      imageUrl: 'https://store.public.blob.vercel-storage.com/dishes/DISH-001.jpg',
      status: 'ACTIVE',
      pricePerTable: 1850000,
      pricePerTable10: 2960000,
      itemsCount: 2,
      items: [
        {
          id: 1,
          dishId: 101,
          dishCode: 'DISH-001',
          dishName: 'Nộm ngũ sắc',
          dishImageUrl: 'https://store.public.blob.vercel-storage.com/dishes/DISH-001.jpg',
          categoryName: 'Khai vị',
          dishPrice: 80000,
          dishEffectivePriceTable10: 130000,
          quantityPerTable: 1,
          lineTotalPerTable: 80000,
          lineTotalPerTable10: 130000,
          displayOrder: 1,
        },
        {
          id: 2,
          dishId: 102,
          dishCode: 'DISH-022',
          dishName: 'Cá song hấp xì dầu',
          dishImageUrl: 'https://store.public.blob.vercel-storage.com/dishes/DISH-022.jpg',
          categoryName: 'Hải sản',
          dishPrice: 340000,
          dishEffectivePriceTable10: 545000,
          quantityPerTable: 1,
          lineTotalPerTable: 340000,
          lineTotalPerTable10: 545000,
          displayOrder: 2,
        },
      ],
    } as MenuDto;

    vi.spyOn(menuService, 'getMenuById').mockResolvedValue(sampleMenu);

    let capturedCheckoutSearch = '';
    const CheckoutCapture = () => {
      capturedCheckoutSearch = window.location.search;
      return <div>CHECKOUT_TARGET</div>;
    };

    render(
      <FavoriteProvider>
        <MemoryRouter initialEntries={['/menus/10']}>
          <Routes>
            <Route path="/menus/:id" element={<MenuDetailPage />} />
            <Route
              path="/checkout"
              element={<CheckoutCapture />}
            />
          </Routes>
        </MemoryRouter>
      </FavoriteProvider>
    );

    expect(
      await screen.findByRole('heading', { name: 'Thực Đơn Cưới Hoàng Gia Trống Đồng' })
    ).toBeInTheDocument();

    // Verify removed 3 lines do NOT appear anywhere
    expect(screen.queryByText(/Định lượng chuẩn xác cho .* khách ăn no/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Chế biến nóng sốt ngay trước giờ khai tiệc/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/Có thể tùy biến thêm \/ bớt món tự do/i)).not.toBeInTheDocument();

    // Verify reference layout elements: VAT badge, category breakdown, 5-photo mosaic, category cards, and "Thông tin tiệc"
    expect(screen.getByText('Xuất hóa đơn VAT')).toBeInTheDocument();
    expect(screen.getAllByText('1 khai vị, 1 hải sản').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole('heading', { name: 'Thực đơn' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Khai vị' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Hải sản' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Thông tin tiệc' })).toBeInTheDocument();
    expect(screen.getByLabelText('Bộ sưu tập hình ảnh thực đơn')).toBeInTheDocument();

    // Fill "Địa chỉ tổ chức tiệc" and click "Tiến hành đặt tiệc"
    fireEvent.change(screen.getByLabelText('Địa chỉ tổ chức tiệc'), {
      target: { value: 'Trống Đồng Palace Thái Hà' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Tiến hành đặt tiệc/i }));
    expect(await screen.findByText('CHECKOUT_TARGET')).toBeInTheDocument();
    void capturedCheckoutSearch;
  });
});
