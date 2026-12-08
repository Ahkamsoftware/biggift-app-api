// // components/client/ClientAdminLayout.tsx
// import React from "react";
// import ClientAdminSidebar from "./ClientAdminSidebar";
// import { SidebarProvider } from "@/components/ui/sidebar";
// import { Menu, User } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { useLocation } from "react-router-dom";

// interface ClientAdminLayoutProps {
//   children: React.ReactNode;
// }

// export default function ClientAdminLayout({ children }: ClientAdminLayoutProps) {
//   const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
//   const location = useLocation();

//   return (
//     <SidebarProvider>
//       <div className="min-h-screen bg-background w-full">
//         {/* Fixed Header */}
//         <header className="fixed top-0 left-0 right-0 bg-white shadow-sm border-b z-50">
//           <div className="flex items-center justify-between px-3 sm:px-4 md:px-6 py-3 md:py-4">
//             <div className="flex items-center space-x-4">
//               <Button
//                 variant="ghost"
//                 size="icon"
//                 className="lg:hidden h-8 w-8 md:h-10 md:w-10"
//                 onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
//               >
//                 <Menu className="h-4 w-4 md:h-5 md:w-5" />
//               </Button>
              
//               {/* Logo */}
//               <div className="flex items-center space-x-3">
//                 <div className="flex items-center space-x-2">
//                   <div className="text-brand-600 font-bold text-xl">ORACLE</div>
//                   <div className="flex flex-col">
//                     <span className="text-brand-600 font-bold text-sm leading-tight">BIGGY</span>
//                     <span className="text-gray-600 text-xs leading-tight">BRAND STORE</span>
//                   </div>
//                 </div>
//               </div>

//               {/* Title */}
//               <div className="hidden md:block border-l pl-4 ml-4">
//                 <h1 className="text-lg font-semibold text-gray-900">
//                   Client Admin Dashboard
//                 </h1>
//               </div>
//             </div>

//             {/* User Profile */}
//             <div className="flex items-center space-x-3">
//               <div className="hidden sm:block text-right">
//                 <div className="text-sm font-semibold text-gray-900">Admin</div>
//                 <div className="text-xs text-gray-500">Tech Solutions Inc</div>
//               </div>
//               <div className="h-10 w-10 bg-brand-600 rounded-full flex items-center justify-center">
//                 <User className="h-5 w-5 text-white" />
//               </div>
//             </div>
//           </div>
//         </header>

//         {/* Main Layout */}
//         <div className="flex pt-[65px]">
//           {/* Sidebar */}
//           <div
//             className={`
//             fixed lg:static inset-0 z-40 
//             transform lg:transform-none transition-transform duration-200 ease-in-out
//             ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
//           `}
//           >
//             {/* Backdrop for mobile */}
//             <div
//               className={`fixed inset-0 bg-black/50 lg:hidden ${
//                 isMobileMenuOpen ? "block" : "hidden"
//               }`}
//               onClick={() => setIsMobileMenuOpen(false)}
//             ></div>

//             {/* Sidebar Content */}
//             <div className="relative z-50 h-[calc(100vh-65px)] w-64 bg-white border-r overflow-hidden">
//               <ClientAdminSidebar
//                 onTabChange={(tab) => {
//                   setIsMobileMenuOpen(false);
//                 }}
//               />
//             </div>
//           </div>

//           {/* Main Content */}
//           <main className="flex-1 min-w-0">
//             <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 md:py-6 bg-gray-50">
//               {children}
//             </div>
//           </main>
//         </div>

//         {/* Contact Us Button */}
//         <button className="fixed left-0 top-1/2 -translate-y-1/2 bg-brand-600 text-white px-3 py-8 rounded-r-lg shadow-lg hover:bg-brand-700 transition-colors z-30 writing-mode-vertical">
//           <span className="text-sm font-semibold tracking-wider" style={{ writingMode: 'vertical-rl' }}>
//             Contact Us
//           </span>
//         </button>
//       </div>
//     </SidebarProvider>
//   );
// }
import React, { useEffect } from "react";
import ClientAdminSidebar from "./ClientAdminSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Menu, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "@/lib/store";
import { fetchMyVendorAdminProfileThunk } from "@/lib/features/vendorAdminSlice";

interface ClientAdminLayoutProps {
  children: React.ReactNode;
}

export default function ClientAdminLayout({ children }: ClientAdminLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const location = useLocation();
  const dispatch = useDispatch<AppDispatch>();
  const { myAdminProfile } = useSelector((state: RootState) => state.vendorAdmin);

  useEffect(() => {
    if (!myAdminProfile) {
      dispatch(fetchMyVendorAdminProfileThunk());
    }
  }, [dispatch, myAdminProfile]);

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background w-full">
        {/* Fixed Header */}
        <header className="fixed top-0 left-0 right-0 bg-white shadow-sm border-b z-50">
          <div className="flex items-center justify-between px-3 sm:px-4 md:px-6 py-3 md:py-4">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden h-8 w-8 md:h-10 md:w-10"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <Menu className="h-4 w-4 md:h-5 md:w-5" />
              </Button>
              
              {/* Logo */}
              <div className="flex items-center space-x-3">
                <div className="flex items-center space-x-2">
                  {myAdminProfile?.company_logo_url ? (
                    <img src={myAdminProfile.company_logo_url} alt="Logo" className="h-8 max-w-24 object-contain" />
                  ) : (
                    <div className="text-brand-600 font-bold text-xl">ORACLE</div>
                  )}
                  <div className="flex flex-col">
                    <span className="text-brand-600 font-bold text-sm leading-tight">BIGGY</span>
                    <span className="text-gray-600 text-xs leading-tight">BRAND STORE</span>
                  </div>
                </div>
              </div>

              {/* Title */}
              <div className="hidden md:block border-l pl-4 ml-4">
                <h1 className="text-lg font-semibold text-gray-900">
                  Client Admin Dashboard
                </h1>
              </div>
            </div>

            {/* User Profile */}
            <div className="flex items-center space-x-3">
              <div className="hidden sm:block text-right">
                <div className="text-sm font-semibold text-gray-900">{myAdminProfile?.display_name || "Admin"}</div>
                <div className="text-xs text-gray-500">{myAdminProfile?.company_name || "Tech Solutions Inc"}</div>
              </div>
              <div className="h-10 w-10 bg-brand-600 rounded-full flex items-center justify-center overflow-hidden">
                <User className="h-5 w-5 text-white" />
              </div>
            </div>
          </div>
        </header>

        {/* Main Layout */}
        <div className="flex pt-[65px]">
          {/* Sidebar - FIXED POSITION */}
          <aside
            className={`
            fixed top-[65px] left-0 bottom-0 z-40 w-64
            transform lg:transform-none transition-transform duration-200 ease-in-out
            ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
          `}
          >
            {/* Backdrop for mobile */}
            {isMobileMenuOpen && (
              <div
                className="fixed inset-0 bg-black/50 lg:hidden -z-10"
                onClick={() => setIsMobileMenuOpen(false)}
              ></div>
            )}

            {/* Sidebar Content */}
            <div className="h-full w-64 bg-white border-r shadow-sm">
              <ClientAdminSidebar
                onTabChange={(tab) => {
                  setIsMobileMenuOpen(false);
                }}
              />
            </div>
          </aside>

          {/* Main Content - With left margin for sidebar */}
          <main className="flex-1 min-w-0 lg:ml-64">
            <div className="container mx-auto px-3 sm:px-4 md:px-6 py-4 md:py-6 bg-gray-50 min-h-[calc(100vh-65px)]">
              {children}
            </div>
          </main>
        </div>

        {/* Contact Us Button */}
        {/* <button className="fixed left-0 top-1/2 -translate-y-1/2 bg-brand-600 text-white px-3 py-8 rounded-r-lg shadow-lg hover:bg-brand-700 transition-colors z-30 lg:left-64">
          <span className="text-sm font-semibold tracking-wider" style={{ writingMode: 'vertical-rl' }}>
            Contact Us
          </span>
        </button> */}
      </div>
    </SidebarProvider>
  );
}
