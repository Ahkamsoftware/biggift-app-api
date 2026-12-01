import React, { useState, useEffect } from "react";
import {
  LayoutDashboard,
  Package,
  Store,
  Users,
  UserCheck,
  CreditCard,
  Settings as SettingsIcon,
  FileText,
  User,
  ShoppingCart as Cart,
  LogOut,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Badge } from "@/components/ui/badge";
import { useNavigate, useLocation } from "react-router-dom";
import clsx from "clsx";
import { brandConfig } from "@/config/brandConfig";
import { useDispatch } from "react-redux";
import { logoutAdmin } from "@/lib/features/authenticationSlice";
import { AppDispatch } from "@/lib/store";
import { vendorAdminApi } from "@/api/vendorAdminApi";
import productRequestsAdminApi from "@/api/productRequestsAdminApi";

interface AdminSidebarProps {
  // activeTab: string;
  onTabChange?: (tab: string) => void;
}

interface SidebarItem {
  title: string;
  icon: React.ComponentType<any>;
  id: string;
  path: string;
  badge?: string;
}

const sidebarItems: SidebarItem[] = [
  { title: "Dashboard", icon: LayoutDashboard, id: "dashboard", path: "/admin/dashboard" },
  { title: "User Management", icon: Users, id: "users", path: "/admin/user-management" },
  { title: "Product Management", icon: Package, id: "products", path: "/admin/product-management" },
  { title: "Brand Stores", icon: Store, id: "brand-stores", path: "/admin/brand-stores" },
  { title: "Voucher & Transactions", icon: CreditCard, id: "vouchers", path: "/admin/voucher-transactions" },
    { title: "Orders", icon: Cart, id: "orders", path: "/admin/orders" }, // example path

  { title: "Product Requests", icon: Package, id: "product-requests", path: "/admin/product-requests" },
  // { title: "Customer Inquiries", icon: UserCheck, id: "customer-inquiries", path: "/admin/customer-inquiries", badge: "3 new" },
    { title: "Content Management", icon: FileText, id: "content", path: "/admin/content-management" }, // example path

  { title: "Role Management", icon: Users, id: "roles", path: "/admin/role-management" },
  // { title: "Settings", icon: SettingsIcon, id: "settings", path: "/admin/settings" },
];
const profileItem: SidebarItem[] = [
  { title: "Profile", icon: User, id: "profile", path: "/admin/profile" },
];



const AdminSidebar: React.FC<AdminSidebarProps> = ({ onTabChange }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();

  const [pendingBrandStores, setPendingBrandStores] = useState(0);
  const [pendingProductRequests, setPendingProductRequests] = useState(0);

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        const brandStoreMeta = await vendorAdminApi.getBrandStoreMeta();
        setPendingBrandStores(brandStoreMeta.pending_count);

        const productRequestsMeta = await productRequestsAdminApi.getProductRequestsMeta();
        setPendingProductRequests(productRequestsMeta.total_items);
      } catch (error) {
        console.error("Failed to fetch sidebar counts:", error);
      }
    };
    fetchCounts();
  }, []);

  const getBadge = (id: string, defaultBadge?: string) => {
    if (id === "brand-stores" && pendingBrandStores > 0) return `${pendingBrandStores} pending`;
    if (id === "product-requests" && pendingProductRequests > 0) return `${pendingProductRequests} new`;
    return defaultBadge;
  };

  const handleNavigation = (path: string, id: string) => {
    navigate(path);
    onTabChange?.(id);
  };

  const getActiveState = (path: string) =>
    location.pathname.startsWith(path);

  const handleLogout = async () => {
    try {
      await dispatch(logoutAdmin()).unwrap();
      navigate("/admin/login");
    } catch (error) {
      console.error("Logout failed:", error);
      // Fallback
      navigate("/admin/login");
    }
  };

  return (
    <Sidebar className="w-64 sm:w-72 lg:w-64 xl:w-72">
      <SidebarContent className="bg-card flex flex-col">

        {/* Header */}
        <div className="p-3 sm:p-4 border-b">
          <div className="text-lg sm:text-xl font-bold text-primary">
            {brandConfig.appName} Admin
          </div>
          <div className="text-xs sm:text-sm text-muted-foreground">
            Platform Management
          </div>
        </div>

        {/* MAIN MENU (scrollable) */}
        <div className="flex-1 overflow-y-auto">
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu className="space-y-1 !px-0">
                {sidebarItems.map((item) => {
                  const badgeText = getBadge(item.id, item.badge);
                  return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      onClick={() => handleNavigation(item.path, item.id)}
                      isActive={getActiveState(item.path)}
                      className={clsx(
                        "w-full justify-start h-9 sm:h-10 md:h-11 px-2 sm:px-3 rounded-md transition-colors",
                        getActiveState(item.path)
                          ? "bg-primary text-primary-foreground font-medium"
                          : "hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <item.icon className="h-3 w-3 sm:h-4 sm:w-4 mr-2 sm:mr-3" />
                      <span className="flex-1 text-sm sm:text-base truncate">
                        {item.title}
                      </span>

                      {badgeText && (
                        <Badge
                          variant={getActiveState(item.path) ? "secondary" : "default"}
                          className="ml-auto text-[10px] sm:text-xs px-1 sm:px-2 py-0.5"
                        >
                          {badgeText}
                        </Badge>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        </div>

        {/* Divider before profile */}
<div className="h-px bg-border mx-3 my-3 shrink-0" />

        {/* PROFILE (fixed bottom) */}
        <SidebarMenu className="!px-0 pb-3">
          {profileItem.map((item) => (
            <SidebarMenuItem key={item.id}>
              <SidebarMenuButton
                onClick={() => handleNavigation(item.path, item.id)}
                isActive={getActiveState(item.path)}
                className={clsx(
                  "w-full justify-start h-9 sm:h-10 md:h-11 px-2 sm:px-3 rounded-md transition-colors",
                  getActiveState(item.path)
                    ? "bg-primary text-primary-foreground font-medium"
                    : "hover:bg-accent hover:text-accent-foreground"
                )}
              >
                <item.icon className="h-3 w-3 sm:h-4 sm:w-4 mr-2 sm:mr-3" />
                <span className="flex-1 text-sm sm:text-base truncate">
                  {item.title}
                </span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          ))}

          {/* Logout Button */}
          <SidebarMenuItem>
            <SidebarMenuButton
              onClick={handleLogout}
              className="w-full justify-start h-9 sm:h-10 md:h-11 px-2 sm:px-3 rounded-md transition-colors hover:bg-red-50 hover:text-red-600 text-gray-700 mt-1"
            >
              <LogOut className="h-3 w-3 sm:h-4 sm:w-4 mr-2 sm:mr-3" />
              <span className="flex-1 text-sm sm:text-base truncate">
                Logout
              </span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

      </SidebarContent>
    </Sidebar>
  );
};
export default AdminSidebar;