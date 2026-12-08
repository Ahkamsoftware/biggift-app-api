import React, { Suspense, lazy, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "./lib/store";
import { fetchFavorites, addToFavorites } from "./lib/features/favoritesSlice";
import { addToWishlist } from "./lib/features/wishlistSlice";
import { fetchBackendCart } from "./lib/features/cartSlice";
import ScrollToTop from "./components/ScrollToTop";
import { Provider } from "react-redux";
import { store } from "./lib/store";
import { MenuProvider } from "./contexts/MenuContext";
import { HelmetProvider } from "react-helmet-async";
import { CartProvider } from "./contexts/CartContext";
import { BrowserRouter, Routes, Route, useLocation, Outlet, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import HomeScreen from "./components/screens/HomeScreen";
import ClientAdminLayout from "./components/admin/ClientAdminLayout";
import { Loader2 } from "lucide-react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";

// Helper Loading Screen component
function LoadingScreen() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] w-full bg-gray-50/50">
      <Loader2 className="w-10 h-10 animate-spin text-brand-600 mb-2" />
      <span className="text-sm font-medium text-gray-500">Loading page...</span>
    </div>
  );
}

// Lazy-loaded page components (default exports)
const BlogListPage = lazy(() => import("./pages/BlogListPage"));
const CaseStudyListPage = lazy(() => import("./pages/CaseStudyListPage"));
const CatalogueListPage = lazy(() => import("./pages/CateloqueListPage"));
const BlogViewPage = lazy(() => import("./pages/BlogViewPage"));
const CaseStudyViewPage = lazy(() => import("./pages/CaseStudyViewPage"));
const BrandStorePage = lazy(() => import("./pages/BrandStorePage"));
const ThemesPage = lazy(() => import("./pages/ThemesPage"));
const ThemeViewPage = lazy(() => import("./pages/ThemeViewPage"));
const AboutUsPage = lazy(() => import("./pages/AboutUsPage"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const MyProfilePage = lazy(() => import("./pages/MyProfilePage"));
const ProductDetailPage = lazy(() => import("./pages/ProductDetailPage"));
const ProductManagementPage = lazy(() => import("./pages/admin/ProductManagementPage"));
const BrandStoresPage = lazy(() => import("./pages/admin/BrandStoresPage"));
const VoucherTransactionsPage = lazy(() => import("./pages/admin/VoucherTransactionsPage"));
const ProductRequestsPage = lazy(() => import("./pages/admin/ProductRequestsPage"));
const CustomerInquiriesPage = lazy(() => import("./pages/admin/CustomerInquiriesPage"));
const RoleManagementPage = lazy(() => import("./pages/admin/RoleManagementPage"));
const SettingsPage = lazy(() => import("./pages/admin/SettingsPage"));
const UserManagementPage = lazy(() => import("./pages/admin/UserManagementPage"));
const ContentManagementPage = lazy(() => import("./pages/admin/ContentManagementPage"));
const IssueVoucherPage = lazy(() => import("./pages/admin/IssueVoucherPage"));
const OrdersManagementPage = lazy(() => import("./pages/admin/OrdersManagementPage"));
const ProfileSettingsPage = lazy(() => import("./pages/admin/ProfileSettingsPage"));
const CompanyEmployeesPage = lazy(() => import("./pages/admin/CompanyEmployeesPage"));

const ClientEmployeeDashboard = lazy(() => import("./pages/client-employee/Dashboard"));
const ClientEmployeeOrders = lazy(() => import("./pages/client-employee/MyOrders"));
const ClientEmployeeProfile = lazy(() => import("./pages/client-employee/Profile"));
const ClientEmployeeWallet = lazy(() => import("./pages/client-employee/Wallet"));
const ClientEmployeeTransactionHistory = lazy(() => import("./pages/client-employee/TransactionHistory"));

const ClientAdminDashboard = lazy(() => import("./pages/client-admin/Dashboard"));
const EmployeeManagement = lazy(() => import("./pages/client-admin/EmployeeManagement"));
const EmployeeList = lazy(() => import("./pages/client-admin/EmployeeList"));
const VoucherPurchase = lazy(() => import("./pages/client-admin/VoucherPurchase"));
const VoucherTracker = lazy(() => import("./pages/client-admin/VoucherTracker"));
const ProductRequests = lazy(() => import("./pages/client-admin/ProductRequests"));
const Orders = lazy(() => import("./pages/client-admin/Orders"));
const Profile = lazy(() => import("./pages/client-admin/Profile"));

// Lazy-loaded page components (named exports)
const EmployeeLoginPage = lazy(() =>
  import("./pages/EmployeeLoginPage").then((m) => ({ default: m.EmployeeLoginPage }))
);
const NormalUserLoginPage = lazy(() =>
  import("./pages/NormalUserLoginPage").then((m) => ({ default: m.NormalUserLoginPage }))
);
const AdminLogin = lazy(() =>
  import("./pages/AdminLogin").then((m) => ({ default: m.AdminLogin }))
);
const ProductScreen = lazy(() =>
  import("./pages/Products").then((m) => ({ default: m.ProductScreen }))
);
const CustomizeProductPage = lazy(() =>
  import("./pages/CustomizeProductPage").then((m) => ({ default: m.CustomizeProductPage }))
);

// Layout component to conditionally render Navbar
function AppLayout() {
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const token = useSelector((state: RootState) => state.authentication.token);
  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);
  const favorites = useSelector((state: RootState) => state.favorites.favorites);

  // Fetch favorites from server whenever a user logs in (token changes)
  const prevTokenRef = useRef<string | null>(null);
  useEffect(() => {
    if (token && token !== prevTokenRef.current) {
      dispatch(fetchFavorites());
      dispatch(fetchBackendCart());
    }
    prevTokenRef.current = token;
  }, [token, dispatch]);

  // After fetching favorites, upload any locally-liked items not yet on the server
  useEffect(() => {
    if (!token || wishlistItems.length === 0 || favorites.length === 0) return;
    const serverIds = new Set(favorites.map((f) => f.id));
    const localOnlyItems = wishlistItems.filter((item) => !serverIds.has(item.id));
    localOnlyItems.forEach((item) => {
      dispatch(addToFavorites(item.id) as any);
    });
  }, [favorites, token, dispatch]);
  // Note: wishlistItems is intentionally omitted so this only triggers after a server fetch.
  // List all admin-only paths
  const adminPrefixes = [
    "/admin/dashboard",
    "/client-employee",
    "/admin/product-management",
    "/admin/brand-stores",
    "/admin/voucher-transactions",
    "/admin/product-requests",
    "/admin/customer-inquiries",
    "/admin/role-management",
    "/admin/settings",
    "/admin/user-management",
    "/admin/content-management"
  ];
  // Hide navbar on admin views
  const isAdminScreen = adminPrefixes.some(prefix => location.pathname.startsWith(prefix));
  return (
    // Grey page background only on the content area: the navbar strip is transparent
    // (floating Liquid Glass capsule), so it sits on the white body, not a grey band.
    <div className="min-h-screen flex flex-col">
      {!isAdminScreen && <Navbar />}
      <div className="flex-1 bg-gray-50">
        <Suspense fallback={<LoadingScreen />}>
          <Outlet />
        </Suspense>
      </div>
    </div>
  );
}

function App() {
  return (
    <Provider store={store}>
      <HelmetProvider>
        <MenuProvider>
          <CartProvider>
            <Toaster />
            <Sonner />
            <BrowserRouter>
            <ScrollToTop />
            <Suspense fallback={<LoadingScreen />}>
              <Routes>
                {/* Main layout for public/non-admin pages */}
                <Route path="/" element={<AppLayout />}>
                  <Route index element={<HomeScreen />} />
                  <Route path="products" element={<ProductScreen />} />
                  <Route path="product/:id" element={<ProductDetailPage />} />
                  <Route path="products/:id/customize" element={<CustomizeProductPage />} />

                  <Route path="blog" element={<BlogListPage />} />
                  <Route path="blog/:id" element={<BlogViewPage />} />
                  <Route path="case-studies" element={<CaseStudyListPage />} />
                  <Route path="case-studies/:id" element={<CaseStudyViewPage />} />
                  <Route path="catalogue" element={<CatalogueListPage />} />
                  <Route path="brand-store" element={<BrandStorePage />} />
                  <Route path="themes" element={<ThemesPage />} />
                  <Route path="themes/:id" element={<ThemeViewPage />} />
                  <Route path="about-us" element={<AboutUsPage />} />

                  <Route path="login/normal" element={<NormalUserLoginPage />} />
                  <Route path="login/client-admin" element={<AdminLogin />} />
                  <Route path="login/admin" element={<AdminLogin />} />
                  <Route path="login/employee" element={<EmployeeLoginPage />} />
                  <Route path="profile" element={<MyProfilePage />} />
                  <Route path="dashboard" element={<MyProfilePage />} />

                  <Route path="client-employee/dashboard" element={<ClientEmployeeDashboard />} />
                  <Route path="client-employee/orders" element={<ClientEmployeeOrders />} />
                  <Route path="client-employee/profile" element={<ClientEmployeeProfile />} />
                  <Route path="client-employee/wallet" element={<ClientEmployeeWallet />} />
                  <Route path="client-employee/transaction-history" element={<ClientEmployeeTransactionHistory />} />
                  {/* fallback to home */}
                  <Route path="*" element={<HomeScreen />} />
                </Route>
                
                <Route path="/client-admin/*" element={
                  <ClientAdminLayout>
                    <Suspense fallback={<LoadingScreen />}>
                      <Routes>
                        <Route path="dashboard" element={<ClientAdminDashboard />} />
                        <Route path="employees" element={<EmployeeManagement />} />
                        <Route path="employee-list" element={<EmployeeList />} />
                        <Route path="voucher-purchase" element={<VoucherPurchase />} />
                        <Route path="voucher-tracker" element={<VoucherTracker />} />
                        <Route path="product-requests" element={<ProductRequests />} />
                        <Route path="orders" element={<Orders />} />
                        <Route path="profile" element={<Profile />} />
                        <Route path="*" element={<Navigate to="/client-admin/dashboard" replace />} />
                      </Routes>
                    </Suspense>
                  </ClientAdminLayout>
                }
                />
                
                {/* Admin-only routes: don't render Navbar */}
                <Route path="/admin/dashboard" element={<AdminDashboard />} />
                <Route path="/admin/product-management" element={<ProductManagementPage />} />
                <Route path="/admin/brand-stores" element={<BrandStoresPage />} />
                <Route path="/admin/voucher-transactions" element={<VoucherTransactionsPage />} />
                <Route path="/admin/issue-voucher" element={<IssueVoucherPage />} />
                <Route path="/admin/orders" element={<OrdersManagementPage />} />
                <Route path="/admin/profile" element={<ProfileSettingsPage />} />
                <Route path="/admin/product-requests" element={<ProductRequestsPage />} />
                <Route path="/admin/customer-inquiries" element={<CustomerInquiriesPage />} />
                <Route path="/admin/role-management" element={<RoleManagementPage />} />
                <Route path="/admin/settings" element={<SettingsPage />} />
                <Route path="/admin/user-management" element={<UserManagementPage />} />
                <Route path="/admin/content-management" element={<ContentManagementPage />} />
                <Route
                  path="/admin/brand-stores/:companyId/employees"
                  element={<CompanyEmployeesPage />}
                />
              </Routes>
            </Suspense>
          </BrowserRouter>
          </CartProvider>
        </MenuProvider>
      </HelmetProvider>
    </Provider>
  );
}

export default App;