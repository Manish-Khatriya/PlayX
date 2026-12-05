import { useEffect, lazy, Suspense } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { useToast } from './context/ToastContext';
import MainLayout from './layouts/MainLayout';
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute';
import HomePage from './pages/HomePage';

// Lazy-loaded pages for fast initial load & optimal bundle splitting
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage'));
const ShopPage = lazy(() => import('./pages/ShopPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const ProductDetailsPage = lazy(() => import('./pages/ProductDetailsPage'));
const CartPage = lazy(() => import('./pages/CartPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const WishlistPage = lazy(() => import('./pages/WishlistPage'));
const UserDashboardPage = lazy(() => import('./pages/UserDashboardPage'));
const OrderDetailsPage = lazy(() => import('./pages/OrderDetailsPage'));
const OrderSuccessPage = lazy(() => import('./pages/OrderSuccessPage'));

// Lazy-loaded Admin Portal pages (never downloaded by regular shoppers)
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminProductsPage = lazy(() => import('./pages/admin/AdminProductsPage'));
const AdminCategoriesPage = lazy(() => import('./pages/admin/AdminCategoriesPage'));
const AdminOffersPage = lazy(() => import('./pages/admin/AdminOffersPage'));
const AdminOrdersPage = lazy(() => import('./pages/admin/AdminOrdersPage'));
const AdminCustomersPage = lazy(() => import('./pages/admin/AdminCustomersPage'));
const AdminInventoryPage = lazy(() => import('./pages/admin/AdminInventoryPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'));
const AdminPaymentsPage = lazy(() => import('./pages/admin/AdminPaymentsPage'));
const AdminSettingsPage = lazy(() => import('./pages/admin/AdminSettingsPage'));

const IS_ADMIN_PORTAL = import.meta.env.VITE_APP_MODE === 'admin';
const EXPLICIT_ADMIN_URL = import.meta.env.VITE_ADMIN_URL;
const USE_SEPARATE_ADMIN_PORT = Boolean(EXPLICIT_ADMIN_URL) || !import.meta.env.PROD;
const ADMIN_PORTAL_URL = EXPLICIT_ADMIN_URL || 'http://localhost:5174';

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center bg-[#F6EFEE]">
      <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#E6D9EA] border-t-[#6D28D9]" />
    </div>
  );
}

function RedirectToAdminPortal() {
  useEffect(() => {
    window.location.replace(`${ADMIN_PORTAL_URL}/admin`);
  }, []);
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#F5F8FC] text-sm font-semibold text-[#1F3A5F]">
      Redirecting to PlayX Admin Portal ({ADMIN_PORTAL_URL})...
    </div>
  );
}

const adminRoutes = (
  <Route
    path="/admin"
    element={
      <AdminRoute>
        <AdminLayout />
      </AdminRoute>
    }
  >
    <Route index element={<AdminDashboardPage />} />
    <Route path="products" element={<AdminProductsPage />} />
    <Route path="categories" element={<AdminCategoriesPage />} />
    <Route path="offers" element={<AdminOffersPage />} />
    <Route path="orders" element={<AdminOrdersPage />} />
    <Route path="customers" element={<AdminCustomersPage />} />
    <Route path="inventory" element={<AdminInventoryPage />} />
    <Route path="analytics" element={<AdminAnalyticsPage />} />
    <Route path="payments" element={<AdminPaymentsPage />} />
    <Route path="settings" element={<AdminSettingsPage />} />
  </Route>
);

function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const target = document.getElementById(hash.slice(1));
      if (target) {
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }
    }
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [pathname, hash]);

  return null;
}

export default function App() {
  const { showToast } = useToast();

  useEffect(() => {
    if (sessionStorage.getItem('playx_logout_toast') === '1') {
      sessionStorage.removeItem('playx_logout_toast');
      showToast('Logged out successfully! See you soon.', 'success');
    }
  }, [showToast]);

  // Dedicated Admin Portal Server (Port 5174)
  if (IS_ADMIN_PORTAL) {
    return (
      <Suspense fallback={<PageLoader />}>
        <ScrollToTop />
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          {adminRoutes}
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </Suspense>
    );
  }

  // Customer Storefront (Port 5173 locally; unified with /admin in single-domain production deploy)
  return (
    <Suspense fallback={<PageLoader />}>
      <ScrollToTop />
      <Routes>
        {/* Standalone Auth Routes */}
        <Route path="/login" element={<LoginPage />} />
        <Route path="/admin/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />

        {/* Customer Storefront Routes */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/shop" element={<ShopPage />} />
          <Route path="/categories" element={<CategoriesPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/product/:id" element={<ProductDetailsPage />} />
          <Route path="/cart" element={<CartPage />} />
          <Route path="/wishlist" element={<WishlistPage />} />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <UserDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:id"
            element={
              <ProtectedRoute>
                <OrderDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/order-success/:id"
            element={
              <ProtectedRoute>
                <OrderSuccessPage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Separate port redirect in local dev; unified protected /admin routes in production */}
        {USE_SEPARATE_ADMIN_PORT ? (
          <Route path="/admin/*" element={<RedirectToAdminPortal />} />
        ) : (
          adminRoutes
        )}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
