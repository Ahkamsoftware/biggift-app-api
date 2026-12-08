// // components/client/ClientAdminSidebar.tsx
// import React from "react";
// import {
//   LayoutDashboard,
//   Users,
//   CreditCard,
//   Receipt,
//   Package,
//   ShoppingCart,
//   UserCircle,
//   LogOut,
// } from "lucide-react";
// import { useNavigate, useLocation } from "react-router-dom";
// import clsx from "clsx";

// interface ClientAdminSidebarProps {
//   onTabChange?: (tab: string) => void;
// }

// interface SidebarItem {
//   title: string;
//   icon: React.ComponentType<any>;
//   id: string;
//   path: string;
// }

// const sidebarItems: SidebarItem[] = [
//   { title: "Dashboard", icon: LayoutDashboard, id: "dashboard", path: "/client-admin/dashboard" },
//   { title: "Employee Management", icon: Users, id: "employees", path: "/client-admin/employees" },
//   { title: "Employee List", icon: Users, id: "employee-list", path: "/client-admin/employee-list" },
//   { title: "Voucher Purchase", icon: CreditCard, id: "voucher-purchase", path: "/client-admin/voucher-purchase" },
//   { title: "Voucher Tracker", icon: Receipt, id: "voucher-tracker", path: "/client-admin/voucher-tracker" },
//   { title: "Product Requests", icon: Package, id: "product-requests", path: "/client-admin/product-requests" },
//   { title: "Orders", icon: ShoppingCart, id: "orders", path: "/client-admin/orders" },
//   { title: "Profile", icon: UserCircle, id: "profile", path: "/client-admin/profile" },
// ];

// const ClientAdminSidebar: React.FC<ClientAdminSidebarProps> = ({ onTabChange }) => {
//   const navigate = useNavigate();
//   const location = useLocation();

//   const handleNavigation = (path: string, id: string) => {
//     navigate(path);
//     onTabChange?.(id);
//   };

//   const getActiveState = (path: string) => location.pathname === path;

//   const handleLogout = () => {
//     // Add logout logic here
//     navigate("/login");
//   };

//   return (
//     // In ClientAdminSidebar.tsx, change the wrapper div:
// <div className="w-64 bg-white flex flex-col h-full">
//   {/* Main Menu - Scrollable */}
//   <div className="flex-1 overflow-y-auto py-4">
//     <nav className="space-y-1 px-3">
//           {sidebarItems.map((item) => (
//             <button
//               key={item.id}
//               onClick={() => handleNavigation(item.path, item.id)}
//               className={clsx(
//                 "w-full flex items-center h-11 px-4 rounded-lg transition-all text-left",
//                 getActiveState(item.path)
//                   ? "bg-brand-600 text-white font-medium shadow-sm"
//                   : "text-gray-700 hover:bg-gray-100"
//               )}
//             >
//               <item.icon className="h-5 w-5 mr-3 flex-shrink-0" />
//               <span className="text-sm">{item.title}</span>
//             </button>
//           ))}
//         </nav>
//       </div>

//       {/* Logout Button - Fixed at bottom */}
//       <div className="border-t p-3 shrink-0">
//         <button
//           onClick={handleLogout}
//           className="w-full flex items-center h-11 px-4 rounded-lg text-gray-700 hover:bg-gray-100 transition-all text-left"
//         >
//           <LogOut className="h-5 w-5 mr-3 flex-shrink-0" />
//           <span className="text-sm">Logout</span>
//         </button>
//       </div>
//     </div>
//   );
// };

// export default ClientAdminSidebar;
import React from "react";
import {
  LayoutDashboard,
  Users,
  CreditCard,
  Receipt,
  Package,
  ShoppingCart,
  UserCircle,
  LogOut,
  ListChecks,
} from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import clsx from "clsx";
import { useDispatch } from "react-redux";
import { logout } from "@/lib/features/authenticationSlice";

interface ClientAdminSidebarProps {
  onTabChange?: (tab: string) => void;
}

interface SidebarItem {
  title: string;
  icon: React.ComponentType<any>;
  id: string;
  path: string;
}

const sidebarItems: SidebarItem[] = [
  { 
    title: "Dashboard", 
    icon: LayoutDashboard, 
    id: "dashboard", 
    path: "/client-admin/dashboard" 
  },
  { 
    title: "Employee Management", 
    icon: Users, 
    id: "employees", 
    path: "/client-admin/employees" 
  },
  { 
    title: "Employee List", 
    icon: ListChecks, 
    id: "employee-list", 
    path: "/client-admin/employee-list" 
  },
  { 
    title: "Voucher Purchase", 
    icon: CreditCard, 
    id: "voucher-purchase", 
    path: "/client-admin/voucher-purchase" 
  },
  { 
    title: "Voucher Tracker", 
    icon: Receipt, 
    id: "voucher-tracker", 
    path: "/client-admin/voucher-tracker" 
  },
  { 
    title: "Product Requests", 
    icon: Package, 
    id: "product-requests", 
    path: "/client-admin/product-requests" 
  },
  { 
    title: "Orders", 
    icon: ShoppingCart, 
    id: "orders", 
    path: "/client-admin/orders" 
  },
  { 
    title: "Profile", 
    icon: UserCircle, 
    id: "profile", 
    path: "/client-admin/profile" 
  },
];

const ClientAdminSidebar: React.FC<ClientAdminSidebarProps> = ({ onTabChange }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const dispatch = useDispatch();

  const handleNavigation = (path: string, id: string) => {
    navigate(path);
    onTabChange?.(id);
  };

  const getActiveState = (path: string) => location.pathname === path;

  const handleLogout = () => {
    dispatch(logout());
    localStorage.clear();
    navigate("/");
  };

  return (
    <div className="w-64 bg-white flex flex-col h-full">
      {/* Main Menu - Scrollable */}
      <div className="flex-1 overflow-y-auto py-4">
        <nav className="space-y-1 px-3">
          {sidebarItems.map((item) => (
            <button
              key={item.id}
              onClick={() => handleNavigation(item.path, item.id)}
              className={clsx(
                "w-full flex items-center h-11 px-4 rounded-lg transition-all text-left group",
                getActiveState(item.path)
                  ? "bg-brand-600 text-white font-medium shadow-sm"
                  : "text-gray-700 hover:bg-gray-50"
              )}
            >
              <item.icon 
                className={clsx(
                  "h-5 w-5 mr-3 flex-shrink-0 transition-colors",
                  getActiveState(item.path) 
                    ? "text-white" 
                    : "text-gray-500 group-hover:text-gray-700"
                )} 
              />
              <span className="text-sm whitespace-nowrap">{item.title}</span>
            </button>
          ))}
        </nav>
      </div>

      {/* Logout Button - Fixed at bottom */}
      <div className="border-t border-gray-200 p-3 shrink-0 bg-white">
        <button
          onClick={handleLogout}
          className="w-full flex items-center h-11 px-4 rounded-lg text-gray-700 hover:bg-gray-50 transition-all text-left group"
        >
          <LogOut className="h-5 w-5 mr-3 flex-shrink-0 text-gray-500 group-hover:text-gray-700" />
          <span className="text-sm">Logout</span>
        </button>
      </div>
    </div>
  );
};

export default ClientAdminSidebar;
