import { ThemeProvider } from "@/theme/ThemeProvider";
import React, { Suspense, lazy, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "./lib/store";
import { fetchFavorites, addToFavorites } from "./lib/features/favoritesSlice";
import { addToWishlist } from "./lib/features/wishlistSlice";
import { clearAccountCart, syncCartAfterLogin } from "./lib/features/cartSlice";
import { getRole } from "./lib/session";
import ScrollToTop from "./components/ScrollToTop";
import { MotionProvider } from "@/motion/MotionProvider";
import { RouteTransition } from "@/motion/PageTransition";
import { Provider } from "react-redux";
import { store } from "./lib/store";
import { MenuProvider } from "./contexts/MenuContext";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter, Routes, Route, useLocation, Outlet, Navigate } from "react-router-dom";
import Navbar from "./components/Navbar/Navbar";
import HomeScreen from "./components/screens/HomeScreen";
import ClientAdminLayout from "./components/admin/ClientAdminLayout";
import { BiggyLoader } from "@/components/errors/BiggyLoader";
import { OfflineGate } from "@/components/errors/OfflineGate";
import { Toaster } from "@/components/ui/toaster";
import ConfirmDialogHost from "@/components/feedback/ConfirmDialogHost";
import { RouteSeo } from "@/components/Seo";
import ErrorBoundary from "@/components/ErrorBoundary";
import { RequireRole, SessionExpiryHandler } from "@/components/Auth/RequireRole";

// Inside the site layout: a slim top progress bar, then BIGGY if the page is slow
function RouteProgress() {
  return (
    <>
      <div className="route-progress" />
      <BiggyLoader delay={700} />
    </>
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
const BrandJourneyPage = lazy(() => import("./components/journey-v3/JourneyV3Page"));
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
const HeroSectionPage = lazy(() => import("./pages/admin/HeroSectionPage"));
const HeroPreviewPage = lazy(() => import("./pages/admin/HeroPreviewPage"));
const IssueVoucherPage = lazy(() => import("./pages/admin/IssueVoucherPage"));
const OrdersManagementPage = lazy(() => import("./pages/admin/OrdersManagementPage"));
const ProfileSettingsPage = lazy(() => import("./pages/admin/ProfileSettingsPage"));
const CompanyEmployeesPage = lazy(() => import("./pages/admin/CompanyEmployeesPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const ContactPage = lazy(() => import("./pages/Contact"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));
const SetupPassword = lazy(() => import("./pages/SetupPassword"));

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
      // Favorites and the server cart are shopper features (customer/employee accounts).
      const role = getRole();
      if (role === "customer" || role === "employee") {
        dispatch(fetchFavorites());
        dispatch(syncCartAfterLogin());
      }
    }
    if (!token && prevTokenRef.current) {
      dispatch(clearAccountCart());
    }
    prevTokenRef.current = token;
  }, [token, dispatch]);

  // After fetching favorites, upload any locally-liked items not yet on the server
  useEffect(() => {
    if (!token || wishlistItems.length === 0 || favorites.length === 0) return;
    const serverIds = new Set(favorites.map((f) => f.id));
    const localOnlyItems = wishlistItems.filter((item) => !serverIds.has(item.id));
    localOnlyItems.forEach((item) => {
      dispatch(addToFavorites(item.id));
    });
    // wishlistItems is intentionally omitted so this only runs after a server fetch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [favorites, token, dispatch]);
  // Employee portal pages live under this layout but have their own header.
  const isAdminScreen = location.pathname.startsWith("/client-employee");
  const isImmersive = location.pathname === "/our-journey";
  return (
    // Grey page background only on the content area: the navbar strip is transparent
    // (floating Liquid Glass capsule), so it sits on the white body, not a grey band.
    <div className={isImmersive ? "" : "min-h-screen flex flex-col"}>
      {!isAdminScreen && !isImmersive && <Navbar />}
      <div className={isImmersive ? "" : "flex-1 bg-gray-50"}>
        <ErrorBoundary resetKey={location.pathname}>
          <Suspense fallback={<RouteProgress />}>
            {/* Page change: old page fades out, the new one builds itself in.
                The employee portal gets the calm portal transition. */}
            <RouteTransition tone={isAdminScreen ? "calm" : "storefront"} />
          </Suspense>
        </ErrorBoundary>
      </div>
    </div>
  );
}

// Every error and loading screen, development builds only
const ErrorLabPage = import.meta.env.DEV ? lazy(() => import("./pages/ErrorLabPage")) : null;

// Header design preview, development builds only
const HeaderLabPage = import.meta.env.DEV ? lazy(() => import("./pages/HeaderLabPage")) : null;

function App() {
  return (
    <Provider store={store}>
      <HelmetProvider>
        <MenuProvider>
            <Toaster />
            <ConfirmDialogHost />
            <BrowserRouter>
            <MotionProvider>
            <ThemeProvider>
            <ScrollToTop />
            <RouteSeo />
            <SessionExpiryHandler />
            <OfflineGate />
            {/* also covers the navbar and screens outside the site layout */}
            <ErrorBoundary>
            <Suspense fallback={<BiggyLoader />}>
              <Routes>
                {/* Main layout for public/non-admin pages */}
                <Route path="/" element={<AppLayout />}>
                  <Route index element={<HomeScreen />} />
                  {ErrorLabPage && <Route path="error-lab" element={<ErrorLabPage />} />}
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
                  {HeaderLabPage && <Route path="design/headers" element={<HeaderLabPage />} />}
                  <Route path="our-journey" element={<BrandJourneyPage />} />
                  <Route path="contact" element={<ContactPage />} />
                  <Route path="about" element={<Navigate to="/about-us" replace />} />

                  <Route path="login/normal" element={<NormalUserLoginPage />} />
                  <Route path="login/client-admin" element={<AdminLogin />} />
                  <Route path="login/admin" element={<AdminLogin />} />
                  <Route path="login/employee" element={<EmployeeLoginPage />} />
                  {/* Old links */}
                  <Route path="login" element={<Navigate to="/login/normal" replace />} />
                  <Route path="admin/login" element={<Navigate to="/login/admin" replace />} />
                  <Route path="forgot-password" element={<Navigate to="/forgot-password/normal" replace />} />
                  <Route path="forgot-password/:type" element={<ForgotPassword />} />
                  {/* Employee invite emails link here */}
                  <Route path="setup-password" element={<SetupPassword />} />
                  {/* Old vendor URLs: the vendor portal is /client-admin */}
                  <Route path="vendor-login" element={<Navigate to="/login/client-admin" replace />} />
                  <Route path="vendor-admin/*" element={<Navigate to="/client-admin" replace />} />
                  <Route path="vendor-register" element={<Navigate to="/contact" replace />} />
                  <Route path="vendor-forgot-password" element={<Navigate to="/forgot-password/client-admin" replace />} />

                  <Route element={<RequireRole roles={["customer"]} />}>
                    <Route path="profile" element={<MyProfilePage />} />
                    <Route path="dashboard" element={<Navigate to="/profile" replace />} />
                    <Route path="orders" element={<Navigate to="/profile?tab=orders" replace />} />
                  </Route>

                  <Route element={<RequireRole roles={["employee"]} />}>
                    <Route path="client-employee/dashboard" element={<ClientEmployeeDashboard />} />
                    <Route path="client-employee/orders" element={<ClientEmployeeOrders />} />
                    <Route path="client-employee/profile" element={<ClientEmployeeProfile />} />
                    <Route path="client-employee/wallet" element={<ClientEmployeeWallet />} />
                    <Route path="client-employee/transaction-history" element={<ClientEmployeeTransactionHistory />} />
                  </Route>

                  <Route path="*" element={<NotFound />} />
                </Route>

                <Route path="/client-admin/*" element={
                  <RequireRole roles={["vendor"]}>
                    <ClientAdminLayout>
                      <ErrorBoundary resetKey="client-admin">
                        <Suspense fallback={<BiggyLoader />}>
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
                      </ErrorBoundary>
                    </ClientAdminLayout>
                  </RequireRole>
                }
                />

                {/* Admin portal: no public navbar */}
                <Route path="/admin" element={
                  <RequireRole roles={["admin"]}>
                    <ErrorBoundary resetKey="admin">
                      <Outlet />
                    </ErrorBoundary>
                  </RequireRole>
                }>
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboard />} />
                  <Route path="product-management" element={<ProductManagementPage />} />
                  <Route path="brand-stores" element={<BrandStoresPage />} />
                  <Route path="brand-stores/:companyId/employees" element={<CompanyEmployeesPage />} />
                  <Route path="voucher-transactions" element={<VoucherTransactionsPage />} />
                  <Route path="issue-voucher" element={<IssueVoucherPage />} />
                  <Route path="orders" element={<OrdersManagementPage />} />
                  <Route path="profile" element={<ProfileSettingsPage />} />
                  <Route path="product-requests" element={<ProductRequestsPage />} />
                  <Route path="customer-inquiries" element={<CustomerInquiriesPage />} />
                  <Route path="role-management" element={<RoleManagementPage />} />
                  <Route path="settings" element={<SettingsPage />} />
                  <Route path="user-management" element={<UserManagementPage />} />
                  <Route path="content-management" element={<ContentManagementPage />} />
                  <Route path="hero-section" element={<HeroSectionPage />} />
                  <Route path="hero-preview" element={<HeroPreviewPage />} />
                  <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                </Route>
              </Routes>
            </Suspense>
            </ErrorBoundary>
            </ThemeProvider>
            </MotionProvider>
          </BrowserRouter>
        </MenuProvider>
      </HelmetProvider>
    </Provider>
  );
}

export default App;