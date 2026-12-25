import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RequireUserAuth } from './components/auth/RequireUserAuth';
import { ToastProvider } from './components/common/Toast';
import { Layout } from './components/layout/Layout';
import { AdminAuthProvider } from './context/AdminAuthContext';
import { AuthProvider } from './context/AuthContext';
import { CartProvider } from './context/CartContext';
import { WishlistProvider } from './context/WishlistContext';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminLayout } from './pages/admin/AdminLayout';
import { AdminOrdersPage } from './pages/admin/AdminOrdersPage';
import { AdminProductsPage } from './pages/admin/AdminProductsPage';
import { AdminServicesPage } from './pages/admin/AdminServicesPage';
import { AboutContactPage } from './pages/AboutContactPage';
import { CartPage } from './pages/CartPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { OrderResultPage } from './pages/OrderResultPage';
import { PlaceholderPage } from './pages/PlaceholderPage';
import { PrivacyPolicyPage } from './pages/PrivacyPolicyPage';
import { ProductDetailPage } from './pages/ProductDetailPage';
import { ProductsPage } from './pages/ProductsPage';
import { RefundPolicyPage } from './pages/RefundPolicyPage';
import { RegisterPage } from './pages/RegisterPage';
import { RepairBookingPage } from './pages/RepairBookingPage';
import { ShippingPolicyPage } from './pages/ShippingPolicyPage';
import { TermsPage } from './pages/TermsPage';
import { TrackOrderPage } from './pages/TrackOrderPage';
import { TrackRepairPage } from './pages/TrackRepairPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <AdminAuthProvider>
          <WishlistProvider>
            <CartProvider>
              <BrowserRouter>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<HomePage />} />
                <Route path="products" element={<ProductsPage />} />
                <Route path="products/:slug" element={<ProductDetailPage />} />
                <Route path="cart" element={<CartPage />} />
                <Route path="login" element={<LoginPage />} />
                <Route path="register" element={<RegisterPage />} />
                <Route path="forgot-password" element={<ForgotPasswordPage />} />
                <Route
                  path="checkout"
                  element={
                    <RequireUserAuth>
                      <CheckoutPage />
                    </RequireUserAuth>
                  }
                />
                <Route path="order-result" element={<OrderResultPage />} />
                <Route path="repair" element={<RepairBookingPage />} />
                <Route path="track-repair" element={<TrackRepairPage />} />
                <Route path="track-order" element={<TrackOrderPage />} />
                <Route path="about" element={<AboutContactPage />} />
                <Route path="contact" element={<AboutContactPage />} />
                <Route path="privacy-policy" element={<PrivacyPolicyPage />} />
                <Route path="terms-and-conditions" element={<TermsPage />} />
                <Route path="refund-policy" element={<RefundPolicyPage />} />
                <Route path="shipping-policy" element={<ShippingPolicyPage />} />

                {/* Admin Panel (Protected — uses unified /login) */}
                <Route path="admin/login" element={<Navigate to="/login" replace />} />
                <Route path="admin" element={<AdminLayout />}>
                  <Route index element={<AdminDashboardPage />} />
                  <Route path="products" element={<AdminProductsPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="services" element={<AdminServicesPage />} />
                </Route>

                <Route
                  path="*"
                  element={
                    <PlaceholderPage
                      title="Page Not Found"
                      phase="404"
                      description="The page you are looking for does not exist."
                    />
                  }
                />
              </Route>
            </Routes>
              </BrowserRouter>
            </CartProvider>
          </WishlistProvider>
        </AdminAuthProvider>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
