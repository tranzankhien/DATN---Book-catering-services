import React, { Suspense, Component, useEffect, useLayoutEffect, type ReactNode } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { PublicLayout } from '../layouts/PublicLayout';
import { AdminLayout } from '../layouts/AdminLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { ALL_USER_ROLES, INTERNAL_ROLES, UserRole } from '../common/enums';
import { HomePage } from '../pages/HomePage';
import { LoadingState } from '../components/StatusStates';
import { openChatbotWidget } from '../services/chatbotService';

const AiMenuRedirectToChat: React.FC = () => {
  useEffect(() => {
    setTimeout(() => openChatbotWidget({ openAdvisorPanel: true }), 50);
  }, []);
  return <Navigate to="/" replace />;
};

const RouteScrollAndModalGuard: React.FC = () => {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (typeof window !== 'undefined' && 'scrollRestoration' in window.history) {
      try {
        window.history.scrollRestoration = 'manual';
      } catch {
        // ignore in non-browser test environments
      }
    }
  }, []);

  useLayoutEffect(() => {
    if (typeof window === 'undefined' || hash) return;

    const resetScrollTop = () => {
      try {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      } catch {
        window.scrollTo(0, 0);
      }
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
      const adminMain = document.querySelector<HTMLElement>('[data-scroll-container="admin-main"]');
      if (adminMain) {
        adminMain.scrollTop = 0;
      }
    };

    resetScrollTop();

    let userInteracted = false;
    const markInteracted = () => {
      userInteracted = true;
    };
    window.addEventListener('wheel', markInteracted, { passive: true, once: true });
    window.addEventListener('touchstart', markInteracted, { passive: true, once: true });
    window.addEventListener('keydown', markInteracted, { passive: true, once: true });

    const rafId = window.requestAnimationFrame(() => {
      if (!userInteracted) {
        resetScrollTop();
      }
    });

    const observer = new MutationObserver(() => {
      if (!userInteracted) {
        const adminMain = document.querySelector<HTMLElement>('[data-scroll-container="admin-main"]');
        if (
          window.scrollY > 0 ||
          document.documentElement.scrollTop > 0 ||
          document.body.scrollTop > 0 ||
          (adminMain && adminMain.scrollTop > 0)
        ) {
          resetScrollTop();
        }
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    const stopTimer = window.setTimeout(() => {
      observer.disconnect();
    }, 450);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(stopTimer);
      observer.disconnect();
      window.removeEventListener('wheel', markInteracted);
      window.removeEventListener('touchstart', markInteracted);
      window.removeEventListener('keydown', markInteracted);
    };
  }, [pathname, hash]);

  useEffect(() => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;

    const findScrollableInOverlay = (target: EventTarget | null, modalOverlay: Element): HTMLElement | null => {
      let node = target instanceof HTMLElement ? target : null;
      while (node && node !== document.body && node !== document.documentElement) {
        const inModalOrPortal =
          modalOverlay.contains(node) || Boolean(node.closest('body > :not(#root)'));
        if (!inModalOrPortal) {
          return null;
        }
        const style = window.getComputedStyle(node);
        const overflowY = style.overflowY;
        if ((overflowY === 'auto' || overflowY === 'scroll') && node.scrollHeight > node.clientHeight + 1) {
          return node;
        }
        if (node === modalOverlay) break;
        node = node.parentElement;
      }
      return null;
    };

    const handleWheel = (e: WheelEvent) => {
      const overlays = document.body.querySelectorAll(':scope > .fixed.inset-0');
      if (overlays.length === 0) return;
      const activeOverlay = overlays[overlays.length - 1];
      const scrollable = findScrollableInOverlay(e.target, activeOverlay);
      if (!scrollable) {
        e.preventDefault();
        return;
      }
      const atTop = scrollable.scrollTop <= 0 && e.deltaY < 0;
      const atBottom =
        scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 && e.deltaY > 0;
      if (atTop || atBottom) {
        e.preventDefault();
      }
    };

    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length > 0) {
        touchStartY = e.touches[0].clientY;
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      const overlays = document.body.querySelectorAll(':scope > .fixed.inset-0');
      if (overlays.length === 0) return;
      const activeOverlay = overlays[overlays.length - 1];
      const scrollable = findScrollableInOverlay(e.target, activeOverlay);
      if (!scrollable) {
        e.preventDefault();
        return;
      }
      const currentY = e.touches.length > 0 ? e.touches[0].clientY : touchStartY;
      const deltaY = touchStartY - currentY;
      const atTop = scrollable.scrollTop <= 0 && deltaY < 0;
      const atBottom =
        scrollable.scrollTop + scrollable.clientHeight >= scrollable.scrollHeight - 1 && deltaY > 0;
      if (atTop || atBottom) {
        e.preventDefault();
      }
    };

    document.addEventListener('wheel', handleWheel, { passive: false });
    document.addEventListener('touchstart', handleTouchStart, { passive: true });
    document.addEventListener('touchmove', handleTouchMove, { passive: false });
    return () => {
      document.removeEventListener('wheel', handleWheel);
      document.removeEventListener('touchstart', handleTouchStart);
      document.removeEventListener('touchmove', handleTouchMove);
    };
  }, []);

  return null;
};

const lazyNamed = <T extends Record<string, React.ComponentType<any>>>(
  loader: () => Promise<T>,
  name: keyof T
) => React.lazy(() => loader().then((m) => ({ default: m[name] })));

class RouteErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error('RouteErrorBoundary caught error:', error, info);
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="mx-auto max-w-md px-4 py-16 text-center space-y-3">
          <p className="text-sm font-semibold text-stone-800">Không thể tải trang này. Vui lòng tải lại trình duyệt.</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-800 cursor-pointer"
          >
            Tải lại trang
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const CatalogPage = lazyNamed(() => import('../pages/CatalogPage'), 'CatalogPage');
const DishDetailPage = lazyNamed(() => import('../pages/DishDetailPage'), 'DishDetailPage');
const LoginPage = lazyNamed(() => import('../pages/LoginPage'), 'LoginPage');
const InternalLoginPage = lazyNamed(() => import('../pages/InternalLoginPage'), 'InternalLoginPage');
const RegisterPage = lazyNamed(() => import('../pages/RegisterPage'), 'RegisterPage');
const PaymentResultPage = lazyNamed(() => import('../pages/PaymentResultPage'), 'PaymentResultPage');
const MySavedMenusPage = lazyNamed(() => import('../pages/MySavedMenusPage'), 'MySavedMenusPage');
const MyFavoriteDishesPage = lazyNamed(() => import('../pages/MyFavoriteDishesPage'), 'MyFavoriteDishesPage');
const MyVouchersPage = lazyNamed(() => import('../pages/MyVouchersPage'), 'MyVouchersPage');
const MenusPage = lazyNamed(() => import('../pages/MenusPage'), 'MenusPage');
const MenuDetailPage = lazyNamed(() => import('../pages/MenuDetailPage'), 'MenuDetailPage');
const MenuBuilderPage = lazyNamed(() => import('../pages/MenuBuilderPage'), 'MenuBuilderPage');
const CheckoutPage = lazyNamed(() => import('../pages/CheckoutPage'), 'CheckoutPage');
const BookingConfirmationPage = lazyNamed(() => import('../pages/BookingConfirmationPage'), 'BookingConfirmationPage');
const MyOrdersPage = lazyNamed(() => import('../pages/MyOrdersPage'), 'MyOrdersPage');
const OrderDetailPage = lazyNamed(() => import('../pages/OrderDetailPage'), 'OrderDetailPage');
const UserProfilePage = lazyNamed(() => import('../pages/UserProfilePage'), 'UserProfilePage');

const AdminOverviewPage = lazyNamed(() => import('../pages/admin/AdminOverviewPage'), 'AdminOverviewPage');
const AdminPaymentsPage = lazyNamed(() => import('../pages/admin/AdminPaymentsPage'), 'AdminPaymentsPage');
const AdminBookingSettingsPage = lazyNamed(() => import('../pages/admin/AdminBookingSettingsPage'), 'AdminBookingSettingsPage');
const AdminCatalogPage = lazyNamed(() => import('../pages/AdminCatalogPage'), 'AdminCatalogPage');
const AdminInventoryOverviewPage = lazyNamed(() => import('../pages/admin/AdminInventoryOverviewPage'), 'AdminInventoryOverviewPage');
const AdminIngredientsInventoryPage = lazyNamed(() => import('../pages/admin/AdminIngredientsInventoryPage'), 'AdminIngredientsInventoryPage');
const AdminSuppliersPage = lazyNamed(() => import('../pages/admin/AdminSuppliersPage'), 'AdminSuppliersPage');
const AdminStockReceiptsPage = lazyNamed(() => import('../pages/admin/AdminStockReceiptsPage'), 'AdminStockReceiptsPage');
const AdminStockReceiptCreatePage = lazyNamed(() => import('../pages/admin/AdminStockReceiptCreatePage'), 'AdminStockReceiptCreatePage');
const AdminStockReceiptDetailPage = lazyNamed(() => import('../pages/admin/AdminStockReceiptDetailPage'), 'AdminStockReceiptDetailPage');
const AdminStockExportsPage = lazyNamed(() => import('../pages/admin/AdminStockExportsPage'), 'AdminStockExportsPage');
const AdminStockMovementsPage = lazyNamed(() => import('../pages/admin/AdminStockMovementsPage'), 'AdminStockMovementsPage');
const AdminMenusPage = lazyNamed(() => import('../pages/admin/AdminMenusPage'), 'AdminMenusPage');
const AdminOrdersPage = lazyNamed(() => import('../pages/admin/AdminOrdersPage'), 'AdminOrdersPage');
const AdminOrderDetailPage = lazyNamed(() => import('../pages/admin/AdminOrderDetailPage'), 'AdminOrderDetailPage');
const AdminReservationsPage = lazyNamed(() => import('../pages/admin/AdminReservationsPage'), 'AdminReservationsPage');
const AdminVouchersPage = lazyNamed(() => import('../pages/admin/AdminVouchersPage'), 'AdminVouchersPage');
const AdminEmployeesPage = lazyNamed(() => import('../pages/admin/AdminEmployeesPage'), 'AdminEmployeesPage');
const AdminAttendancePage = lazyNamed(() => import('../pages/admin/AdminAttendancePage'), 'AdminAttendancePage');
const AdminPayrollPeriodsPage = lazyNamed(() => import('../pages/admin/AdminPayrollPeriodsPage'), 'AdminPayrollPeriodsPage');
const AdminPayrollsPage = lazyNamed(() => import('../pages/admin/AdminPayrollsPage'), 'AdminPayrollsPage');
const AdminSalaryPaymentsPage = lazyNamed(() => import('../pages/admin/AdminSalaryPaymentsPage'), 'AdminSalaryPaymentsPage');
const AdminDashboardPage = lazyNamed(() => import('../pages/admin/AdminDashboardPage'), 'AdminDashboardPage');
const AdminRevenueReportPage = lazyNamed(() => import('../pages/admin/AdminRevenueReportPage'), 'AdminRevenueReportPage');
const AdminInventoryReportPage = lazyNamed(() => import('../pages/admin/AdminInventoryReportPage'), 'AdminInventoryReportPage');
const AdminExpensesPage = lazyNamed(() => import('../pages/admin/AdminExpensesPage'), 'AdminExpensesPage');
const AdminPayrollReportPage = lazyNamed(() => import('../pages/admin/AdminPayrollReportPage'), 'AdminPayrollReportPage');
const AdminProfitReportPage = lazyNamed(() => import('../pages/admin/AdminProfitReportPage'), 'AdminProfitReportPage');
const AdminCashFlowReportPage = lazyNamed(() => import('../pages/admin/AdminCashFlowReportPage'), 'AdminCashFlowReportPage');
const AdminUsersPage = lazyNamed(() => import('../pages/admin/AdminUsersPage'), 'AdminUsersPage');

const EmployeeOrdersPage = lazyNamed(() => import('../pages/employee/EmployeeOrdersPage'), 'EmployeeOrdersPage');
const EmployeeOrderDetailPage = lazyNamed(() => import('../pages/employee/EmployeeOrderDetailPage'), 'EmployeeOrderDetailPage');
const EmployeeMyAttendancePage = lazyNamed(() => import('../pages/employee/EmployeeMyAttendancePage'), 'EmployeeMyAttendancePage');
const EmployeeMyPayrollsPage = lazyNamed(() => import('../pages/employee/EmployeeMyPayrollsPage'), 'EmployeeMyPayrollsPage');
const EmployeeStockExportsPage = lazyNamed(() => import('../pages/employee/EmployeeStockExportsPage'), 'EmployeeStockExportsPage');
const EmployeeSpoilageReportsPage = lazyNamed(
  () => import('../pages/employee/EmployeeSpoilageReportsPage'),
  'EmployeeSpoilageReportsPage'
);

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <RouteScrollAndModalGuard />
      <RouteErrorBoundary>
        <Suspense fallback={<div className="mx-auto max-w-7xl px-4 py-16"><LoadingState label="Đang tải giao diện..." /></div>}>
          <Routes>
        {/* Internal Operations Login (Admin & Employee) */}
        <Route path="/internal/login" element={<InternalLoginPage />} />
        <Route path="/admin/login" element={<InternalLoginPage />} />

        {/* Public & Customer Portal */}
        <Route element={<PublicLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/dishes" element={<CatalogPage />} />
          <Route path="/catalog" element={<Navigate to="/dishes" replace />} />
          <Route path="/dishes/:id" element={<DishDetailPage />} />
          <Route path="/menus" element={<MenusPage />} />
          <Route path="/menus/:id" element={<MenuDetailPage />} />
          <Route path="/menu-builder" element={<MenuBuilderPage />} />
          <Route path="/ai-menu" element={<AiMenuRedirectToChat />} />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute allowedRoles={[UserRole.USER]}>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/confirmation/:id"
            element={
              <ProtectedRoute allowedRoles={[UserRole.USER]}>
                <BookingConfirmationPage />
              </ProtectedRoute>
            }
          />
          <Route path="/payment/result" element={<PaymentResultPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Authenticated Customer Orders */}
          <Route
            path="/my-orders"
            element={
              <ProtectedRoute allowedRoles={ALL_USER_ROLES}>
                <MyOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-orders/:id"
            element={
              <ProtectedRoute allowedRoles={ALL_USER_ROLES}>
                <OrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-menus"
            element={
              <ProtectedRoute allowedRoles={[UserRole.USER]}>
                <MySavedMenusPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-favorites"
            element={
              <ProtectedRoute allowedRoles={[UserRole.USER]}>
                <MyFavoriteDishesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-vouchers"
            element={
              <ProtectedRoute allowedRoles={[UserRole.USER]}>
                <MyVouchersPage />
              </ProtectedRoute>
            }
          />

          {/* Employee Kitchen & Coordination Area */}
          <Route
            path="/employee/orders"
            element={
              <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
                <EmployeeOrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/orders/:id"
            element={
              <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
                <EmployeeOrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/attendance"
            element={
              <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
                <EmployeeMyAttendancePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/payrolls"
            element={
              <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
                <EmployeeMyPayrollsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/stock-exports"
            element={
              <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
                <EmployeeStockExportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/employee/spoilage-reports"
            element={
              <ProtectedRoute allowedRoles={INTERNAL_ROLES}>
                <EmployeeSpoilageReportsPage />
              </ProtectedRoute>
            }
          />

          {/* User Profile & Security */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={ALL_USER_ROLES}>
                <UserProfilePage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Protected Admin Area */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={[UserRole.ADMIN]}>
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminOverviewPage />} />
          <Route path="catalog" element={<AdminCatalogPage />} />
          <Route path="inventory/overview" element={<AdminInventoryOverviewPage />} />
          <Route path="inventory/ingredients" element={<AdminIngredientsInventoryPage />} />
          <Route path="inventory/receipts" element={<AdminStockReceiptsPage />} />
          <Route path="inventory/receipts/new" element={<AdminStockReceiptCreatePage />} />
          <Route path="inventory/receipts/:id" element={<AdminStockReceiptDetailPage />} />
          <Route path="inventory/exports" element={<AdminStockExportsPage />} />
          <Route path="inventory/movements" element={<AdminStockMovementsPage />} />
          <Route path="inventory/reservations" element={<AdminReservationsPage />} />
          <Route path="suppliers" element={<AdminSuppliersPage />} />
          <Route path="menus" element={<AdminMenusPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="orders/:id" element={<AdminOrderDetailPage />} />
          <Route path="booking-settings" element={<AdminBookingSettingsPage />} />
          <Route path="vouchers" element={<AdminVouchersPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="employees" element={<AdminEmployeesPage />} />
          <Route path="attendance" element={<AdminAttendancePage />} />
          <Route path="payroll-periods" element={<AdminPayrollPeriodsPage />} />
          <Route path="payrolls" element={<AdminPayrollsPage />} />
          <Route path="salary-payments" element={<AdminSalaryPaymentsPage />} />

          {/* Phase 7 Business Dashboard & Reports */}
          <Route path="dashboard" element={<AdminDashboardPage />} />
          <Route path="expenses" element={<AdminExpensesPage />} />
          <Route path="reports/revenue" element={<AdminRevenueReportPage />} />
          <Route path="reports/inventory" element={<AdminInventoryReportPage />} />
          <Route path="reports/payroll" element={<AdminPayrollReportPage />} />
          <Route path="reports/profit" element={<AdminProfitReportPage />} />
          <Route path="reports/cashflow" element={<AdminCashFlowReportPage />} />

          {/* Account Management & Profile */}
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="profile" element={<UserProfilePage />} />
        </Route>

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
        </Suspense>
      </RouteErrorBoundary>
    </BrowserRouter>
  );
};
