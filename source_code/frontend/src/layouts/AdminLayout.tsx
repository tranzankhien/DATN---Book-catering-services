import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  UtensilsCrossed,
  ChefHat,
  Warehouse,
  ClipboardList,
  Users,
  BarChart3,
  LogOut,
  ShieldCheck,
  ExternalLink,
  PanelLeftClose,
  PanelLeftOpen,
  Pin,
  PinOff,
  Boxes,
  Receipt,
  History,
  Truck,
  Package,
  CalendarDays,
  Utensils,
  LayoutDashboard,
  CreditCard,
  Ticket,
  PackageCheck,
  CalendarRange,
  Banknote,
  UserCheck,
  TrendingUp,
  PieChart,
  Activity,
  SlidersHorizontal,
  Bell,
  AlertTriangle,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { useToast } from '../hooks/useToast';
import { Logo } from '../components/ui/Logo';
import { orderService } from '../services/orderService';
import type { CancellationRequestDto } from '../services/types';
import { subscribeOrderUpdated } from '../lib/orderEvents';
import { formatVnd, formatDateTimeVn } from '../hooks/useFormatters';

export const AdminLayout: React.FC = () => {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  // isPinned: Nếu true -> Sidebar luôn mở cố định (w-64).
  // Nếu false -> Sidebar ở chế độ Rail (w-20) và tự động bung mở (w-64) khi người dùng rê chuột vào.
  const [isPinned, setIsPinned] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem('banquethub_admin_sidebar_pinned');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });

  // isHovered: Đang rê chuột vào sidebar khi ở chế độ unpinned
  const [isHovered, setIsHovered] = useState<boolean>(false);
  const [mobileNavOpen, setMobileNavOpen] = useState<boolean>(false);

  // Sidebar mở nếu đang được Ghim HOẶC đang được rê chuột vào
  const isOpen = isPinned || isHovered || mobileNavOpen;

  const [openCancelRequests, setOpenCancelRequests] = useState<CancellationRequestDto[]>([]);
  const [notifOpen, setNotifOpen] = useState<boolean>(false);
  const notifContainerRef = useRef<HTMLDivElement | null>(null);

  const loadOpenCancellationRequests = async () => {
    try {
      const page = await orderService.getAdminCancellationRequests({ page: 0, size: 50 });
      const active = (page?.content || []).filter(
        (r) => r.status === 'PENDING_REVIEW' || r.status === 'APPROVED_REFUND_PENDING'
      );
      setOpenCancelRequests(active);
    } catch {
      // ignore polling error silently
    }
  };

  useEffect(() => {
    void loadOpenCancellationRequests();
    const unsubscribe = subscribeOrderUpdated(() => {
      void loadOpenCancellationRequests();
    });
    const onFocus = () => void loadOpenCancellationRequests();
    window.addEventListener('focus', onFocus);
    const interval = window.setInterval(() => {
      void loadOpenCancellationRequests();
    }, 30000);
    return () => {
      unsubscribe();
      window.removeEventListener('focus', onFocus);
      window.clearInterval(interval);
    };
  }, []);

  useEffect(() => {
    if (!notifOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (notifContainerRef.current && !notifContainerRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [notifOpen]);

  const togglePin = () => {
    setIsPinned((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('banquethub_admin_sidebar_pinned', String(next));
      } catch {
        // ignore
      }
      showToast(
        next
          ? 'Đã ghim mở rộng thanh điều hướng cố định.'
          : 'Đã bật chế độ tự động mở rộng khi rê chuột (Hover to expand).',
        'info'
      );
      return next;
    });
  };

  const handleLogout = () => {
    logout();
    showToast('Đã đăng xuất khỏi phiên Quản trị viên an toàn.', 'info');
    navigate('/internal/login', { replace: true, state: {} });
  };

  return (
    <div className="min-h-screen flex bg-stone-50 text-stone-900 font-sans">
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 bg-stone-950/50 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Executive Floating/Docked Sidebar with Auto/Pinned Expand & Mobile Drawer */}
      <aside
        onMouseEnter={() => !isPinned && setIsHovered(true)}
        onMouseLeave={() => !isPinned && setIsHovered(false)}
        className={`fixed inset-y-0 left-0 lg:sticky top-0 h-screen shrink-0 bg-stone-900 text-stone-200 border-r border-stone-800 flex flex-col justify-between transition-[width,transform] duration-300 ease-in-out select-none overflow-y-auto overflow-x-hidden ${
          mobileNavOpen ? 'translate-x-0 z-50 w-64 shadow-2xl' : '-translate-x-full lg:translate-x-0 lg:z-30'
        } ${
          isOpen
            ? 'w-64 shadow-xl'
            : 'w-20 shadow-sm'
        }`}
      >
          <div>
            {/* Brand Header */}
            <div
              className={`h-16 border-b border-stone-800 flex items-center px-3.5 transition-colors ${
                isOpen ? 'justify-between' : 'justify-center'
              }`}
            >
              {isOpen ? (
                <Logo size="sm" variant="light" />
              ) : (
                <Link to="/" title="Về trang chủ BanquetHub">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-amber-900/20 bg-stone-800 shadow-sm">
                    <img
                      src="/logo-icon.jpg"
                      alt="BanquetHub"
                      decoding="async"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </Link>
              )}

              {/* Pin / Unpin Button (Shown when expanded or hovered) */}
              {isOpen && (
                <button
                  type="button"
                  onClick={togglePin}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    isPinned
                      ? 'text-amber-400 hover:text-amber-300 hover:bg-stone-800'
                      : 'text-stone-400 hover:text-white hover:bg-stone-800'
                  }`}
                  title={
                    isPinned
                      ? 'Đang ghim cố định (Bấm để chuyển sang chế độ tự động mở khi rê chuột)'
                      : 'Bấm để ghim thanh điều hướng mở rộng cố định'
                  }
                >
                  {isPinned ? <Pin className="h-4 w-4" /> : <PinOff className="h-4 w-4" />}
                </button>
              )}
            </div>

            {/* Quick Status Pill */}
            <div className="px-3 pt-3">
              <div
                className={`rounded-xl border border-stone-800 bg-stone-950/70 p-2 flex items-center transition-colors ${
                  isOpen ? 'justify-between px-3' : 'justify-center px-0'
                }`}
                title="Hệ thống vận hành máy chủ PostgreSQL"
              >
                <div className="flex items-center gap-2">
                  <span className="relative flex h-2 w-2 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                  {isOpen && (
                    <span className="text-[11px] font-semibold text-stone-300 whitespace-nowrap">
                      Hệ thống sẵn sàng
                    </span>
                  )}
                </div>
                {isOpen && (
                  <span className="text-[10px] font-bold text-amber-400 whitespace-nowrap">
                    Trực tuyến
                  </span>
                )}
              </div>
            </div>

            {/* Navigation Menu */}
            <div className="px-2.5 py-3 space-y-4">
              <div>
                {isOpen && (
                  <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-stone-400 whitespace-nowrap">
                    Phân hệ vận hành
                  </p>
                )}
                <nav className="space-y-1">
                  <NavLink
                    to="/admin/inventory/overview"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Tổng Quan Kho & Giá Vốn' : undefined}
                  >
                    <Warehouse className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Tổng quan kho & giá vốn</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Tổng quan kho & giá vốn
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/catalog"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Thực đơn & công thức' : undefined}
                  >
                    <ChefHat className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Thực đơn & công thức</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Thực đơn & công thức
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/inventory/ingredients"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Nguyên liệu & tồn kho' : undefined}
                  >
                    <Boxes className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Nguyên liệu & tồn kho</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Nguyên liệu & tồn kho
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/inventory/receipts"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Nhập hàng (phiếu nhập)' : undefined}
                  >
                    <Receipt className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Nhập hàng (phiếu nhập)</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Nhập hàng (phiếu nhập)
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/inventory/exports"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Xuất kho theo đợt' : undefined}
                  >
                    <Boxes className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Xuất kho theo đợt</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Xuất kho theo đợt
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/inventory/movements"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Sổ biến động kho' : undefined}
                  >
                    <History className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Sổ biến động kho</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Sổ biến động kho
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/suppliers"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Nhà cung cấp' : undefined}
                  >
                    <Truck className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Nhà cung cấp</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Nhà cung cấp
                      </div>
                    )}
                  </NavLink>
                </nav>
              </div>

              {/* Phase 3 & 4: Quản lý tiệc & đơn hàng */}
              <div>
                {isOpen && (
                  <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 whitespace-nowrap">
                    Quản lý đặt tiệc
                  </p>
                )}
                <nav className="space-y-1">
                  <NavLink
                    to="/admin"
                    end
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Tổng quan vận hành' : undefined}
                  >
                    <LayoutDashboard className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Tổng quan vận hành</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Tổng quan vận hành
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/menus"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Thực đơn mẫu' : undefined}
                  >
                    <Utensils className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Thực đơn mẫu</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Thực đơn mẫu
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/orders"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3 justify-between' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={
                      !isOpen
                        ? openCancelRequests.length > 0
                          ? `Đơn đặt tiệc (${openCancelRequests.length} yêu cầu hủy)`
                          : 'Đơn đặt tiệc'
                        : undefined
                    }
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <CalendarDays className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                      {isOpen && (
                        <span className="whitespace-nowrap truncate">Đơn đặt tiệc</span>
                      )}
                    </span>
                    {isOpen && openCancelRequests.length > 0 && (
                      <span
                        className="ml-auto inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold bg-rose-500 text-white shadow-xs tabular-nums"
                        title={`${openCancelRequests.length} đơn đang yêu cầu hủy / chờ hoàn tiền`}
                      >
                        {openCancelRequests.length}
                      </span>
                    )}
                    {!isOpen && openCancelRequests.length > 0 && (
                      <span className="absolute top-1.5 right-2 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-stone-900" />
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Đơn đặt tiệc{openCancelRequests.length > 0 ? ` (${openCancelRequests.length} yêu cầu hủy)` : ''}
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/booking-settings"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Cấu hình nhận tiệc' : undefined}
                  >
                    <SlidersHorizontal className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Cấu hình nhận tiệc</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Cấu hình nhận tiệc
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/vouchers"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Quản lý Voucher' : undefined}
                  >
                    <Ticket className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Mã ưu đãi (Voucher)</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Mã ưu đãi (Voucher)
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/payments"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Thanh toán & đối soát' : undefined}
                  >
                    <CreditCard className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Thanh toán & đối soát</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Thanh toán & đối soát
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/inventory/reservations"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Theo dõi giữ kho' : undefined}
                  >
                    <PackageCheck className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Theo dõi giữ kho</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Theo dõi giữ kho
                      </div>
                    )}
                  </NavLink>
                </nav>
              </div>

              {/* Phase 6: Quản lý nhân sự & tiền lương */}
              <div>
                {isOpen && (
                  <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 whitespace-nowrap">
                    Nhân sự & Tiền lương
                  </p>
                )}
                <nav className="space-y-1">
                  <NavLink
                    to="/admin/employees"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Hồ sơ nhân viên' : undefined}
                  >
                    <Users className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Hồ sơ nhân viên</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Hồ sơ nhân viên
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/attendance"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Bảng chấm công' : undefined}
                  >
                    <CalendarDays className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Bảng chấm công</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Bảng chấm công
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/payroll-periods"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Kỳ tính lương & chốt sổ' : undefined}
                  >
                    <CalendarRange className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Kỳ tính lương & chốt sổ</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Kỳ tính lương & chốt sổ
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/payrolls"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Bảng lương nhân viên' : undefined}
                  >
                    <Receipt className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Bảng lương nhân viên</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Bảng lương nhân viên
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/salary-payments"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Nhật ký chi trả lương' : undefined}
                  >
                    <Banknote className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Nhật ký chi trả lương</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Nhật ký chi trả lương
                      </div>
                    )}
                  </NavLink>
                </nav>
              </div>

              {/* Phase 7: Báo cáo & Phân tích kinh doanh */}
              <div>
                {isOpen && (
                  <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 whitespace-nowrap">
                    Báo cáo & Phân tích
                  </p>
                )}
                <nav className="space-y-1">
                  <NavLink
                    to="/admin/dashboard"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Bảng điều khiển kinh doanh' : undefined}
                  >
                    <TrendingUp className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Dashboard kinh doanh</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Dashboard kinh doanh
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/reports/revenue"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Báo cáo doanh thu' : undefined}
                  >
                    <BarChart3 className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Báo cáo doanh thu</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Báo cáo doanh thu
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/reports/inventory"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Báo cáo kho & giá vốn' : undefined}
                  >
                    <Warehouse className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Báo cáo kho & giá vốn</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Báo cáo kho & giá vốn
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/expenses"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Chi phí vận hành khác' : undefined}
                  >
                    <Receipt className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Chi phí vận hành khác</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Chi phí vận hành khác
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/reports/payroll"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Báo cáo chi phí lương' : undefined}
                  >
                    <Users className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Báo cáo chi phí lương</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Báo cáo chi phí lương
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/reports/profit"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Báo cáo lợi nhuận ước tính' : undefined}
                  >
                    <PieChart className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Báo cáo lợi nhuận</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Báo cáo lợi nhuận
                      </div>
                    )}
                  </NavLink>

                  <NavLink
                    to="/admin/reports/cashflow"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Dòng tiền mô phỏng' : undefined}
                  >
                    <Activity className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Dòng tiền mô phỏng</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Dòng tiền mô phỏng
                      </div>
                    )}
                  </NavLink>
                </nav>
              </div>

              {/* Hệ thống & Quản lý tài khoản */}
              <div>
                {isOpen && (
                  <p className="px-2.5 mb-1.5 text-[10px] font-bold uppercase tracking-wider text-amber-400 whitespace-nowrap">
                    Hệ thống & Phân quyền
                  </p>
                )}
                <nav className="space-y-1">
                  <NavLink
                    to="/admin/users"
                    className={({ isActive }) =>
                      `relative flex items-center rounded-lg py-2.5 text-xs font-semibold transition-colors group ${
                        isOpen ? 'gap-2.5 px-3' : 'justify-center px-0'
                      } ${
                        isActive
                          ? 'bg-amber-700 text-white shadow-sm'
                          : 'text-stone-300 hover:bg-stone-800 hover:text-white'
                      }`
                    }
                    title={!isOpen ? 'Quản lý tài khoản' : undefined}
                  >
                    <UserCheck className="h-4 w-4 shrink-0 text-amber-300 group-hover:scale-110 transition-transform" />
                    {isOpen && (
                      <span className="whitespace-nowrap truncate">Quản lý tài khoản</span>
                    )}
                    {!isOpen && (
                      <div className="pointer-events-none absolute left-full ml-2.5 z-50 hidden rounded-lg bg-stone-900 border border-stone-700 px-2.5 py-1 text-xs font-semibold text-white shadow-xl whitespace-nowrap group-hover:block">
                        Quản lý tài khoản
                      </div>
                    )}
                  </NavLink>
                </nav>
              </div>
            </div>
          </div>

          {/* User Footer Panel */}
          <div className="p-2.5 border-t border-stone-800 bg-stone-950/50 m-2 rounded-xl space-y-2">
            {isOpen ? (
              <>
                <div className="flex items-center gap-2.5">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 shrink-0">
                    <ShieldCheck className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-bold text-white">{user?.fullName}</p>
                    <p className="truncate text-[10px] text-stone-400">{user?.email}</p>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-1.5 pt-1">
                  <Link
                    to="/admin/profile"
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-stone-800 bg-stone-900 px-2 py-1.5 text-[11px] font-semibold text-stone-300 hover:text-white hover:bg-stone-800 transition-colors col-span-2"
                    title="Hồ sơ cá nhân & Đổi mật khẩu"
                  >
                    <UserCheck className="h-3 w-3 text-amber-400" />
                    <span>Hồ sơ & Đổi mật khẩu</span>
                  </Link>
                  <Link
                    to="/dishes"
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-stone-800 bg-stone-900 px-2 py-1.5 text-[11px] font-semibold text-stone-300 hover:text-white hover:bg-stone-800 transition-colors"
                    title="Xem thực đơn bên phía khách hàng"
                  >
                    <span>Trang Khách</span>
                    <ExternalLink className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="inline-flex items-center justify-center gap-1 rounded-lg border border-rose-900/40 bg-rose-950/30 px-2 py-1.5 text-[11px] font-semibold text-rose-300 hover:bg-rose-900/50 transition-colors cursor-pointer"
                    title="Đăng xuất khỏi hệ thống"
                  >
                    <LogOut className="h-3 w-3" />
                    <span>Đăng Xuất</span>
                  </button>
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center gap-2 py-1">
                <div
                  className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400 border border-amber-500/20 cursor-help"
                  title={`${user?.fullName} (${user?.email})`}
                >
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex h-7 w-7 items-center justify-center rounded-lg text-stone-400 hover:text-rose-400 hover:bg-rose-950/40 transition-colors cursor-pointer"
                  title="Đăng xuất"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>
        </aside>

      {/* Main Content Viewport: Adaptive width that expands and contracts smoothly with aside */}
      <div className="flex-1 flex flex-col min-w-0 transition-colors duration-300 ease-in-out">
        {/* Executive Header Bar */}
        <header className="h-16 border-b border-stone-200 bg-white px-3.5 sm:px-8 flex items-center justify-between gap-2 shadow-xs sticky top-0 z-20">
          <div className="flex items-center gap-2.5 min-w-0">
            {/* Mobile Drawer Toggle Button */}
            <button
              type="button"
              onClick={() => setMobileNavOpen((prev) => !prev)}
              aria-label="Mở thanh điều hướng"
              className="lg:hidden flex items-center justify-center rounded-lg border border-stone-200 bg-white hover:bg-stone-50 p-1.5 text-stone-700 cursor-pointer shadow-xs shrink-0"
            >
              {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>

            {/* Pin Toggle Button on Header Bar */}
            <button
              type="button"
              onClick={togglePin}
              className="hidden lg:flex items-center gap-1.5 rounded-lg border border-stone-200 bg-white hover:bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition-colors cursor-pointer shadow-xs shrink-0"
              title={
                isPinned
                  ? 'Bấm để chuyển sang chế độ tự động mở khi rê chuột'
                  : 'Bấm để ghim thanh điều hướng mở rộng cố định'
              }
            >
              {isPinned ? (
                <>
                  <PanelLeftClose className="h-4 w-4 text-stone-500" />
                  <span className="hidden sm:inline">Thu gọn</span>
                </>
              ) : (
                <>
                  <PanelLeftOpen className="h-4 w-4 text-amber-700" />
                  <span className="hidden sm:inline text-amber-800">Mở rộng</span>
                </>
              )}
            </button>

            <div className="space-y-0.5 min-w-0">
              <div className="flex items-center gap-1.5 text-xs text-stone-500 truncate">
                <span className="hidden sm:inline">Quản trị tiệc</span>
                <span className="hidden sm:inline">/</span>
                <span className="font-semibold text-stone-900 truncate">Vận hành thực đơn & kho</span>
              </div>
              <p className="text-[11px] text-stone-500 hidden md:block">
                Cơ sở tiệc & kho trung tâm • Tiền tệ VND (UTC+7)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Notification Bell for Customer Cancellation Requests */}
            <div className="relative" ref={notifContainerRef}>
              <button
                type="button"
                aria-label="Thông báo yêu cầu hủy tiệc"
                onClick={() => setNotifOpen((prev) => !prev)}
                className={`relative inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer shadow-xs ${
                  openCancelRequests.length > 0
                    ? 'border-rose-300 bg-rose-50 text-rose-800 hover:bg-rose-100'
                    : 'border-stone-200 bg-white text-stone-700 hover:bg-stone-50'
                }`}
              >
                <Bell className={`h-3.5 w-3.5 ${openCancelRequests.length > 0 ? 'text-rose-600' : 'text-stone-500'}`} />
                <span className="hidden sm:inline">Yêu cầu hủy</span>
                {openCancelRequests.length > 0 && (
                  <span className="inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold tabular-nums">
                    {openCancelRequests.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-stone-200 bg-white shadow-xl z-50 overflow-hidden">
                  <div className="flex items-center justify-between px-4 py-3 border-b border-stone-100 bg-stone-50/80">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-rose-600" />
                      <span className="text-xs font-bold text-stone-900">
                        Yêu cầu hủy tiệc cần xử lý ({openCancelRequests.length})
                      </span>
                    </div>
                    <Link
                      to="/admin/orders?hasCancellationRequest=true"
                      onClick={() => setNotifOpen(false)}
                      className="text-[11px] font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                    >
                      Xem tất cả
                    </Link>
                  </div>

                  {openCancelRequests.length === 0 ? (
                    <div className="p-6 text-center text-xs text-stone-500">
                      Hiện không có yêu cầu hủy tiệc nào đang chờ duyệt hoặc chờ hoàn tiền.
                    </div>
                  ) : (
                    <div className="max-h-80 overflow-y-auto divide-y divide-stone-100">
                      {openCancelRequests.map((req) => (
                        <button
                          key={req.id}
                          type="button"
                          onClick={() => {
                            setNotifOpen(false);
                            navigate(`/admin/orders/${req.orderId}`);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-rose-50/50 transition-colors cursor-pointer space-y-1"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-stone-900 tabular-nums">
                              {req.orderCode} • {req.customerName}
                            </span>
                            <span
                              className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                                req.status === 'PENDING_REVIEW'
                                  ? 'bg-rose-50 text-rose-800 border-rose-200'
                                  : 'bg-amber-50 text-amber-800 border-amber-200'
                              }`}
                            >
                              {req.status === 'PENDING_REVIEW' ? 'Chờ duyệt hủy' : 'Chờ hoàn tiền'}
                            </span>
                          </div>
                          <p className="text-[11px] text-stone-600 line-clamp-2">
                            Lý do: {req.reason}
                          </p>
                          <div className="flex items-center justify-between text-[10px] text-stone-400 tabular-nums">
                            <span>Hoàn dự kiến: {formatVnd(req.refundAmount)}</span>
                            <span>{formatDateTimeVn(req.createdAt)}</span>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>

            <Link
              to="/dishes"
              className="hidden sm:inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition-colors"
            >
              <span>Xem trang khách</span>
              <ExternalLink className="h-3 w-3" />
            </Link>

            <a
              href="/swagger-ui.html"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:border-stone-400 transition-colors shadow-xs"
            >
              <span>Tài liệu API</span>
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>
        </header>

        {/* Viewport content */}
        <main className="flex-1 p-6 sm:p-8 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
