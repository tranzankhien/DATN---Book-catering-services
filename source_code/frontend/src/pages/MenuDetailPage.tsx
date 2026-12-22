import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Sliders,
  CheckCircle2,
  Users,
  ShieldCheck,
  ArrowRight,
  Share2,
  MapPin,
  Clock,
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
  Check,
} from 'lucide-react';
import { menuService } from '../services/menuService';
import type { MenuDto, MenuItemDto } from '../services/types';
import { formatVnd } from '../hooks/useFormatters';
import { LoadingState, ErrorState } from '../components/StatusStates';
import { extractErrorMessage } from '../services/apiClient';
import { DEFAULT_MENU_IMAGE, DEFAULT_DISH_IMAGE, handleImageError } from '../lib/imageConstants';
import { FavoriteDishButton } from '../components/dishes/FavoriteDishButton';
import { useToast } from '../hooks/useToast';

interface GalleryItem {
  url: string;
  caption: string;
  dishId?: number;
}

export const MenuDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [menu, setMenu] = useState<MenuDto | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  // Quick party booking fields in right-hand "Thông tin tiệc" card
  const [tableCount, setTableCount] = useState<number>(6);
  const [guestsPerTable, setGuestsPerTable] = useState<6 | 10>(6);
  const [partyAddress, setPartyAddress] = useState<string>('');
  const [partyDate, setPartyDate] = useState<string>('');
  const [partyTime, setPartyTime] = useState<string>('18:00');

  // Fullscreen gallery lightbox
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const minDateIso = useMemo(() => {
    const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000);
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Ho_Chi_Minh',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(tomorrow);
  }, []);

  useEffect(() => {
    if (!id) return;
    let mounted = true;
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await menuService.getMenuById(Number(id));
        if (mounted) {
          setMenu(data);
        }
      } catch (err) {
        if (mounted) {
          setError(extractErrorMessage(err));
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    })();
    return () => {
      mounted = false;
    };
  }, [id]);

  // Group dishes by categoryName preserving menu order
  const categoryGroups = useMemo(() => {
    if (!menu?.items) return [] as Array<{ categoryName: string; items: MenuItemDto[] }>;
    const map = new Map<string, MenuItemDto[]>();
    for (const it of menu.items) {
      const cat = it.categoryName?.trim() || 'Món yến tiệc';
      const existing = map.get(cat);
      if (existing) {
        existing.push(it);
      } else {
        map.set(cat, [it]);
      }
    }
    return Array.from(map.entries()).map(([categoryName, items]) => ({
      categoryName,
      items,
    }));
  }, [menu]);

  // Dynamic category summary line (e.g. "2 khai vị, 3 hải sản, 2 món chính, 1 tráng miệng")
  const categorySummaryText = useMemo(() => {
    if (categoryGroups.length === 0) {
      return `${menu?.itemsCount ?? 0} món tiệc chuẩn`;
    }
    return categoryGroups
      .map((g) => `${g.items.length} ${g.categoryName.toLowerCase()}`)
      .join(', ');
  }, [categoryGroups, menu?.itemsCount]);

  // Build gallery photos for 5-tile mosaic + full lightbox
  const galleryPhotos = useMemo<GalleryItem[]>(() => {
    if (!menu) return [];
    const list: GalleryItem[] = [];
    const seenUrls = new Set<string>();

    if (menu.imageUrl) {
      seenUrls.add(menu.imageUrl);
      list.push({ url: menu.imageUrl, caption: menu.name });
    }
    for (const item of menu.items || []) {
      const url = item.dishImageUrl || DEFAULT_DISH_IMAGE;
      if (!seenUrls.has(url)) {
        seenUrls.add(url);
        list.push({ url, caption: item.dishName, dishId: item.dishId });
      }
    }
    if (list.length === 0) {
      list.push({ url: DEFAULT_MENU_IMAGE, caption: menu.name });
    }
    return list;
  }, [menu]);

  // Ensure 5 tiles for the 1 + 2x2 mosaic collage when at least 1 photo exists
  const mosaicTiles = useMemo<GalleryItem[]>(() => {
    if (galleryPhotos.length === 0) return [];
    const tiles: GalleryItem[] = [];
    for (let i = 0; i < 5; i++) {
      tiles.push(galleryPhotos[i % galleryPhotos.length]);
    }
    return tiles;
  }, [galleryPhotos]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setLightboxIndex(null);
      } else if (e.key === 'ArrowRight' && galleryPhotos.length > 1) {
        setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % galleryPhotos.length));
      } else if (e.key === 'ArrowLeft' && galleryPhotos.length > 1) {
        setLightboxIndex((prev) =>
          prev === null ? null : (prev - 1 + galleryPhotos.length) % galleryPhotos.length
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [lightboxIndex, galleryPhotos.length]);

  const handleShareMenu = async () => {
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    try {
      if (typeof navigator !== 'undefined' && navigator.share && menu) {
        await navigator.share({
          title: menu.name,
          text: `${menu.name} - Thực đơn yến tiệc BanquetHub`,
          url: shareUrl,
        });
        return;
      }
      if (typeof navigator !== 'undefined' && navigator.clipboard && shareUrl) {
        await navigator.clipboard.writeText(shareUrl);
        showToast('Đã sao chép liên kết thực đơn vào bộ nhớ tạm!', 'success');
      }
    } catch {
      // ignore user cancel
    }
  };

  const handleProceedCheckout = () => {
    if (!menu) return;
    const estimatedGuests = tableCount * guestsPerTable;
    const params = new URLSearchParams({
      menuId: String(menu.id),
      tables: String(tableCount),
      guests: String(estimatedGuests),
      guestsPerTable: String(guestsPerTable),
    });
    if (partyAddress.trim()) {
      params.set('location', partyAddress.trim());
    }
    if (partyDate) {
      params.set('date', partyDate);
    }
    if (partyTime) {
      params.set('time', partyTime);
    }
    navigate(`/checkout?${params.toString()}`);
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-16">
        <LoadingState label="Đang tải chi tiết thực đơn..." />
      </div>
    );
  }

  if (error || !menu) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 space-y-4">
        <ErrorState
          message={error || 'Không tìm thấy thực đơn.'}
          onRetry={() => window.location.reload()}
        />
        <div className="text-center">
          <Link
            to="/menus"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 hover:text-amber-900"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Quay lại danh sách thực đơn</span>
          </Link>
        </div>
      </div>
    );
  }

  const unitTablePrice =
    guestsPerTable === 10
      ? Number(menu.pricePerTable10 ?? menu.pricePerTable)
      : Number(menu.pricePerTable);
  const perGuestPrice = Math.round(unitTablePrice / guestsPerTable);
  const totalEstimate = unitTablePrice * tableCount;
  const estimatedGuests = tableCount * guestsPerTable;
  const extraPhotosCount = Math.max(0, galleryPhotos.length - 5);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6 animate-fade-up-1">
      {/* Top Back Button + Breadcrumb (Reference Header Navigation) */}
      <nav className="flex items-center gap-2.5 text-xs sm:text-sm text-stone-500">
        <Link
          to="/menus"
          aria-label="Quay lại tìm thực đơn"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-stone-200 bg-white text-stone-700 hover:bg-stone-100 hover:text-stone-900 transition-colors shadow-2xs shrink-0"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>
        <Link to="/menus" className="font-semibold text-stone-700 hover:text-amber-800 transition-colors">
          Tìm thực đơn
        </Link>
        <span className="text-stone-300">/</span>
        <span className="text-stone-500 truncate max-w-xs sm:max-w-md">{menu.name}</span>
      </nav>

      {/* Editorial Menu Header Block */}
      <header className="space-y-3.5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-stone-900 tracking-tight leading-tight">
            {menu.name}
          </h1>

          <button
            type="button"
            onClick={handleShareMenu}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white hover:bg-stone-50 px-3.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors cursor-pointer shadow-2xs shrink-0"
          >
            <Share2 className="h-3.5 w-3.5 text-stone-500" />
            <span>Chia sẻ</span>
          </button>
        </div>

        {/* Dark Certification Pill & Menu Code */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Xuất hóa đơn VAT</span>
          </span>
          <span className="inline-flex items-center rounded-full border border-stone-200 bg-stone-100/80 px-2.5 py-1 text-[11px] font-bold text-stone-600 tabular-nums">
            {menu.code}
          </span>
        </div>

        {/* Scale Pill, Table Tier Switcher & Category Summary Line */}
        <div className="flex flex-wrap items-center gap-2.5 text-xs sm:text-sm text-stone-600">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 border border-stone-200/80 px-3 py-1 text-xs font-semibold text-stone-800">
            <Users className="h-3.5 w-3.5 text-stone-600" />
            <span>Từ {guestsPerTable} khách / bàn</span>
          </span>

          <div className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white p-0.5 shadow-2xs">
            {([6, 10] as const).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setGuestsPerTable(g)}
                className={`px-3 py-1 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  guestsPerTable === g
                    ? 'bg-amber-700 text-white'
                    : 'text-stone-600 hover:bg-stone-100'
                }`}
              >
                Bàn {g} khách
              </button>
            ))}
          </div>

          <span className="text-stone-600 font-medium">{categorySummaryText}</span>
        </div>

        {/* Price Headline Row */}
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 pt-0.5">
          <div className="flex items-baseline gap-1.5">
            <span className="text-xl sm:text-2xl font-extrabold text-stone-900 tabular-nums">
              Từ {formatVnd(perGuestPrice)}
            </span>
            <span className="text-xs sm:text-sm font-medium text-stone-600">/khách</span>
          </div>
          <span className="text-stone-300">•</span>
          <span className="text-sm sm:text-base font-bold text-amber-900 tabular-nums">
            {formatVnd(unitTablePrice)}/bàn ({guestsPerTable} khách)
          </span>
          <span className="text-xs text-stone-500">
            Giá niêm yết theo bàn · trọn gói chế biến &amp; phục vụ tận nơi
          </span>
        </div>

        {menu.description && (
          <p className="text-xs sm:text-sm text-stone-600 max-w-4xl leading-relaxed">
            {menu.description}
          </p>
        )}
      </header>

      {/* 5-Photo Bento / Mosaic Gallery (1 Large Left + 2x2 Grid Right) */}
      {mosaicTiles.length >= 5 && (
        <section aria-label="Bộ sưu tập hình ảnh thực đơn" className="grid grid-cols-1 md:grid-cols-12 gap-2.5 sm:gap-3">
          {/* Large Hero Tile (Left 6 Cols) */}
          <button
            type="button"
            onClick={() => setLightboxIndex(0)}
            aria-label={`Xem ảnh ${mosaicTiles[0].caption} toàn màn hình`}
            className="md:col-span-6 relative h-64 sm:h-80 md:h-[380px] w-full overflow-hidden rounded-2xl md:rounded-r-none md:rounded-l-2xl bg-stone-200 group cursor-zoom-in text-left focus:outline-none"
          >
            <img
              src={mosaicTiles[0].url}
              alt={mosaicTiles[0].caption}
              onError={handleImageError}
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-stone-950/35 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
            <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-xl bg-stone-950/75 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-xs opacity-0 group-hover:opacity-100 transition-opacity">
              <Maximize2 className="h-3.5 w-3.5" />
              <span>Xem bộ ảnh ({galleryPhotos.length} ảnh)</span>
            </span>
          </button>

          {/* Right 2x2 Sub-Grid (Right 6 Cols) */}
          <div className="md:col-span-6 grid grid-cols-2 grid-rows-2 gap-2.5 sm:gap-3 h-64 sm:h-80 md:h-[380px]">
            {mosaicTiles.slice(1, 5).map((tile, subIdx) => {
              const actualPhotoIdx = (subIdx + 1) % galleryPhotos.length;
              const isLastTile = subIdx === 3;
              const cornerClass =
                subIdx === 1
                  ? 'md:rounded-tr-2xl'
                  : subIdx === 3
                  ? 'md:rounded-br-2xl'
                  : '';
              return (
                <button
                  key={`mosaic_${subIdx}`}
                  type="button"
                  onClick={() => setLightboxIndex(actualPhotoIdx)}
                  aria-label={`Xem ảnh ${tile.caption} toàn màn hình`}
                  className={`relative h-full w-full overflow-hidden rounded-xl md:rounded-none ${cornerClass} bg-stone-200 group cursor-zoom-in text-left focus:outline-none`}
                >
                  <img
                    src={tile.url}
                    alt={tile.caption}
                    onError={handleImageError}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-stone-950/15 opacity-0 group-hover:opacity-100 transition-opacity" />
                  {isLastTile && extraPhotosCount > 0 && (
                    <div className="absolute inset-0 bg-stone-950/55 flex items-center justify-center text-white font-bold text-sm sm:text-base backdrop-blur-[1px]">
                      +{extraPhotosCount} ảnh món
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Main Content Split: Left "Thực đơn" Category Cards + Right "Thông tin tiệc" Sticky Card */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start pt-2">
        {/* Left Column (7 Cols): Category-Grouped Menu Cards */}
        <div className="lg:col-span-7 xl:col-span-8 space-y-4">
          <div className="space-y-1">
            <p className="text-xs sm:text-sm text-stone-600 font-medium">{categorySummaryText}</p>
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-xl sm:text-2xl font-extrabold text-stone-900 tracking-tight">
                Thực đơn
              </h2>
              <span className="text-xs font-semibold text-stone-500 tabular-nums">
                Tổng cộng {menu.items.length} món / bàn
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {categoryGroups.map((group) => (
              <div
                key={group.categoryName}
                className="rounded-2xl border border-stone-200/85 bg-[#faf8f6] p-4 sm:p-5 space-y-3.5 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2 border-b border-stone-200/70 pb-2.5">
                  <h3 className="text-sm sm:text-base font-bold text-stone-900">
                    {group.categoryName}
                  </h3>
                  <span className="text-xs font-bold text-amber-800 tabular-nums">
                    Đã bao gồm {group.items.length}/{group.items.length}
                  </span>
                </div>

                <div className="space-y-2.5">
                  {group.items.map((item) => {
                    const linePrice =
                      guestsPerTable === 10
                        ? item.lineTotalPerTable10 ?? item.lineTotalPerTable
                        : item.lineTotalPerTable;
                    const photoUrl = item.dishImageUrl || DEFAULT_DISH_IMAGE;
                    const photoIdx = galleryPhotos.findIndex((p) => p.url === photoUrl);

                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 rounded-xl bg-white p-2.5 border border-stone-200/70 hover:border-amber-300 transition-colors group"
                      >
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-amber-700 text-white">
                          <Check className="h-3.5 w-3.5" />
                        </span>

                        <button
                          type="button"
                          onClick={() => setLightboxIndex(photoIdx >= 0 ? photoIdx : 0)}
                          aria-label={`Xem ảnh món ${item.dishName}`}
                          title="Bấm để phóng to ảnh món ăn"
                          className="h-11 w-11 rounded-lg overflow-hidden bg-stone-100 border border-stone-200 shrink-0 cursor-zoom-in"
                        >
                          <img
                            src={photoUrl}
                            alt={item.dishName}
                            onError={handleImageError}
                            loading="lazy"
                            decoding="async"
                            className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                        </button>

                        <div className="min-w-0 flex-1">
                          <Link
                            to={`/dishes/${item.dishId}`}
                            className="block text-xs sm:text-sm font-bold text-stone-900 hover:text-amber-800 truncate transition-colors"
                            title="Xem chi tiết món & bảng định lượng nguyên liệu"
                          >
                            {item.dishName}
                          </Link>
                          <div className="flex items-center gap-1.5 text-[11px] text-stone-500 tabular-nums">
                            <span>{item.quantityPerTable} phần/bàn</span>
                            <span>•</span>
                            <span className="font-semibold text-stone-700">{formatVnd(linePrice)}</span>
                          </div>
                        </div>

                        <FavoriteDishButton
                          dishId={item.dishId}
                          dishName={item.dishName}
                          variant="icon"
                          className="!h-8 !w-8 !rounded-lg"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Right Column (5 Cols): Sticky "Thông tin tiệc" Card (Reference Right Panel) */}
        <aside className="lg:col-span-5 xl:col-span-4 sticky top-24">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm space-y-4">
            <h3 className="text-base sm:text-lg font-extrabold text-stone-900 tracking-tight">
              Thông tin tiệc
            </h3>

            {/* Party Location Input */}
            <div className="space-y-1.5">
              <label htmlFor="menuPartyAddress" className="block text-xs font-semibold text-stone-700">
                Địa chỉ tổ chức tiệc
              </label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400" />
                <input
                  id="menuPartyAddress"
                  type="text"
                  value={partyAddress}
                  onChange={(e) => setPartyAddress(e.target.value)}
                  placeholder="Nhập địa chỉ sảnh / tư gia..."
                  className="w-full rounded-full border border-stone-300 bg-white pl-9 pr-4 py-2.5 text-xs text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:outline-none transition-colors"
                />
              </div>
            </div>

            {/* Date & Time Row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="menuPartyDate" className="block text-xs font-semibold text-stone-700">
                  Ngày diễn ra tiệc
                </label>
                <div className="relative">
                  <input
                    id="menuPartyDate"
                    type="date"
                    min={minDateIso}
                    value={partyDate}
                    onChange={(e) => setPartyDate(e.target.value)}
                    className="w-full rounded-full border border-stone-300 bg-white px-3.5 py-2 text-xs text-stone-900 focus:border-amber-600 focus:outline-none transition-colors tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="menuPartyTime" className="block text-xs font-semibold text-stone-700">
                  Giờ bắt đầu sự kiện
                </label>
                <div className="relative">
                  <Clock className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-stone-400" />
                  <input
                    id="menuPartyTime"
                    type="time"
                    value={partyTime}
                    onChange={(e) => setPartyTime(e.target.value)}
                    className="w-full rounded-full border border-stone-300 bg-white pl-8 pr-3 py-2 text-xs text-stone-900 focus:border-amber-600 focus:outline-none transition-colors tabular-nums"
                  />
                </div>
              </div>
            </div>

            {/* Table Count Stepper */}
            <div className="space-y-1.5">
              <label htmlFor="menuTableStepper" className="block text-xs font-semibold text-stone-700">
                Quy mô bàn tiệc ({guestsPerTable} khách/bàn)
              </label>
              <div className="flex items-center justify-between bg-stone-50 px-3.5 py-2 rounded-full border border-stone-200">
                <span className="text-xs text-stone-600">
                  <strong className="text-stone-900 text-sm tabular-nums">{tableCount}</strong> bàn (~{estimatedGuests} khách)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setTableCount((prev) => Math.max(1, prev - 1))}
                    className="h-7 w-7 rounded-full border border-stone-300 bg-white hover:bg-stone-100 font-bold text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
                    title="Giảm 1 bàn"
                  >
                    -
                  </button>
                  <input
                    id="menuTableStepper"
                    type="number"
                    min="1"
                    max="500"
                    value={tableCount}
                    onChange={(e) => setTableCount(Math.max(1, parseInt(e.target.value, 10) || 1))}
                    className="w-12 rounded-full border border-stone-300 bg-white py-1 text-center font-bold text-xs text-stone-900 focus:border-amber-600 focus:outline-none tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setTableCount((prev) => prev + 1)}
                    className="h-7 w-7 rounded-full border border-stone-300 bg-white hover:bg-stone-100 font-bold text-stone-700 flex items-center justify-center transition-colors cursor-pointer"
                    title="Tăng 1 bàn"
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            {/* Pricing Summary */}
            <div className="rounded-xl bg-stone-50 p-3.5 border border-stone-100 space-y-2 text-xs">
              <div className="flex justify-between text-stone-600">
                <span>Đơn giá 01 bàn ({guestsPerTable} khách):</span>
                <span className="font-semibold text-stone-900 tabular-nums">{formatVnd(unitTablePrice)}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Số lượng bàn tiệc:</span>
                <span className="font-semibold text-stone-900 tabular-nums">{tableCount} bàn</span>
              </div>
              <div className="border-t border-stone-200 pt-2 flex justify-between items-baseline text-sm font-bold text-stone-900">
                <span>Tổng chi phí dự tính:</span>
                <span className="text-lg sm:text-xl font-extrabold text-amber-900 tabular-nums">
                  {formatVnd(totalEstimate)}
                </span>
              </div>
            </div>

            {/* Primary & Secondary Actions */}
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={handleProceedCheckout}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full bg-amber-700 hover:bg-amber-800 text-white font-bold text-xs py-3 shadow-xs transition-colors cursor-pointer"
              >
                <Calendar className="h-4 w-4" />
                <span>Tiến hành đặt tiệc</span>
                <ArrowRight className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => navigate(`/menu-builder?menuId=${menu.id}`)}
                className="w-full inline-flex items-center justify-center gap-2 rounded-full border border-stone-300 bg-white hover:bg-stone-50 text-stone-800 font-semibold text-xs py-2.5 transition-colors cursor-pointer"
              >
                <Sliders className="h-3.5 w-3.5 text-amber-700" />
                <span>Tùy biến thêm/bớt món</span>
              </button>
            </div>

            <div className="rounded-xl bg-amber-50/70 border border-amber-200/80 p-3 text-[11px] text-amber-900 flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-700 shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                Hệ thống tự động khóa giữ nguyên liệu trong <strong>15 phút</strong> ngay khi khởi tạo đơn đặt tiệc.
              </p>
            </div>
          </div>
        </aside>
      </div>

      {/* Fullscreen Photo Gallery Lightbox Portal */}
      {lightboxIndex !== null &&
        galleryPhotos[lightboxIndex] &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Xem ảnh thực đơn toàn màn hình"
            onClick={() => setLightboxIndex(null)}
            className="fixed inset-0 z-[140] bg-stone-950/92 backdrop-blur-sm flex flex-col items-center justify-center p-4 sm:p-8"
          >
            <button
              type="button"
              onClick={() => setLightboxIndex(null)}
              aria-label="Đóng xem ảnh toàn màn hình"
              className="absolute top-4 right-4 sm:top-6 sm:right-6 h-11 w-11 rounded-full bg-white/10 hover:bg-white/20 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>

            {galleryPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex - 1 + galleryPhotos.length) % galleryPhotos.length);
                  }}
                  aria-label="Ảnh trước"
                  className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/10 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronLeft className="h-6 w-6" />
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setLightboxIndex((lightboxIndex + 1) % galleryPhotos.length);
                  }}
                  aria-label="Ảnh tiếp theo"
                  className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 h-11 w-11 rounded-full bg-white/10 hover:bg-white/25 text-white border border-white/20 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <ChevronRight className="h-6 w-6" />
                </button>
              </>
            )}

            <img
              src={galleryPhotos[lightboxIndex].url}
              alt={galleryPhotos[lightboxIndex].caption}
              onError={handleImageError}
              onClick={(e) => e.stopPropagation()}
              className="max-h-[80vh] max-w-[90vw] w-auto h-auto object-contain rounded-2xl shadow-2xl border border-white/15 select-none"
            />

            <div
              onClick={(e) => e.stopPropagation()}
              className="mt-4 flex flex-col items-center gap-1.5 text-center"
            >
              <span className="text-xs font-semibold text-stone-400 tabular-nums">
                Ảnh {lightboxIndex + 1} / {galleryPhotos.length}
              </span>
              <p className="text-sm sm:text-base font-bold text-white">
                {galleryPhotos[lightboxIndex].caption}
              </p>
              {galleryPhotos[lightboxIndex].dishId && (
                <Link
                  to={`/dishes/${galleryPhotos[lightboxIndex].dishId}`}
                  onClick={() => setLightboxIndex(null)}
                  className="text-xs font-semibold text-amber-300 hover:text-amber-200 underline"
                >
                  Xem chi tiết món &amp; công thức định lượng →
                </Link>
              )}
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
