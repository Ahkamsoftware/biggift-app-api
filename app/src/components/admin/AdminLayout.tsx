import React from "react";
import AdminSidebar from "./AdminSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
// import Footer from "@/components/ui/footer";
import { Bell, Menu } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation, Link } from "react-router-dom";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const location = useLocation();

  const pathSegments = location.pathname.split("/").filter(Boolean);

  // Example:
  // "/admin/products/list" ➜ ["admin", "products", "list"]

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background w-full">
        {/* Fixed Header */}
        <header className="fixed top-0 left-0 right-0 bg-card shadow-sm border-b z-50">
          <div className="flex items-center justify-between px-3 sm:px-4 md:px-6 py-3 md:py-4">
            <div className="flex items-center space-x-2 sm:space-x-4 ">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden h-8 w-8 md:h-10 md:w-10"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              >
                <Menu className="h-4 w-4 md:h-5 md:w-5" />
              </Button>
              <div className="flex flex-col items-center space-x-2 sm:space-x-3">
                <div className="text-base sm:text-lg md:text-xl font-bold text-primary">
                  BIGGIFT Admin
                </div>
                <div
                  className="hidden sm:block !text-[15px] md:text-sm text-muted-foreground"
                  style={{ marginLeft: "0px" }}
                >
                  Platform Management
                </div>
              </div>
              {/* Breadcrumbs */}
              {pathSegments.length > 0 && (
                <nav className="text-sm text-muted-foreground  flex flex-wrap items-center !ml-28">
                  <Link to="/admin" className="hover:text-primary font-medium">
                    Home
                  </Link>
                  {pathSegments.map((segment, index) => {
                    const path =
                      "/" + pathSegments.slice(0, index + 1).join("/");
                    const isLast = index === pathSegments.length - 1;
                    const label =
                      segment.charAt(0).toUpperCase() +
                      segment.slice(1).replace(/-/g, " ");
                    return (
                      <span key={index} className="flex items-center">
                        <span className="mx-1 text-gray-400">{">"}</span>
                        {isLast ? (
                          <span className="text-gray-700 font-semibold">
                            {label}
                          </span>
                        ) : (
                          <Link
                            to={path}
                            className="hover:text-primary font-medium"
                          >
                            {label}
                          </Link>
                        )}
                      </span>
                    );
                  })}
                </nav>
              )}
            </div>

            <div className="flex items-center space-x-1 sm:space-x-2 md:space-x-4">
              <Button
                variant="ghost"
                size="icon"
                className="relative h-8 w-8 md:h-10 md:w-10"
              >
                <Bell className="h-4 w-4 md:h-5 md:w-5 text-muted-foreground" />
                <span className="absolute top-1 right-1 h-1.5 w-1.5 md:h-2 md:w-2 bg-destructive rounded-full"></span>
              </Button>
              <div className="flex items-center space-x-2 sm:space-x-3">
                <div className="hidden sm:block text-xs md:text-sm">
                  <div className="font-medium">Super Admin</div>
                  <div className="text-muted-foreground">super admin</div>
                </div>
                <div className="h-6 w-6 sm:h-8 sm:w-8 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-primary-foreground text-xs sm:text-sm font-medium">
                    SA
                  </span>
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Main Layout */}
        <div className="flex pt-[57px] sm:pt-[61px] md:pt-[65px]">
          {/* Sidebar - Hidden on mobile by default */}
          <div
            className={`
            fixed lg:static inset-0 z-40 
            transform lg:transform-none transition-transform duration-200 ease-in-out
            ${
              isMobileMenuOpen
                ? "translate-x-0"
                : "-translate-x-full lg:translate-x-0"
            }
          `}
          >
            {/* Backdrop for mobile */}
            <div
              className={`fixed inset-0 bg-black/50 lg:hidden ${
                isMobileMenuOpen ? "block" : "hidden"
              }`}
              onClick={() => setIsMobileMenuOpen(false)}
            ></div>

            {/* Sidebar Content */}
            <div className="relative z-50 h-full w-64 sm:w-72 lg:w-64 xl:w-72 bg-card">
              <AdminSidebar
                // activeTab="dashboard"
                onTabChange={(tab) => {
                  setIsMobileMenuOpen(false);
                  // Handle tab changes if needed
                }}
              />
            </div>
          </div>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            <div className="container mx-auto px-3 sm:px-4 md:px-4 py-4 md:py-6 bg-[#F8F9FA]">
              {children}
            </div>
          </main>
        </div>
            {/* <Footer /> */}
      </div>
    </SidebarProvider>
  );
}
