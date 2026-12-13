import { ThemeToggle } from "@/theme/ThemeToggle";
import { PortalContent } from "@/motion/PageTransition";
import React, { useEffect } from "react";
import AdminSidebar from "./AdminSidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { Menu, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLocation, Link } from "react-router-dom";

interface AdminLayoutProps {
  children: React.ReactNode;
}

export default function AdminLayout({ children }: AdminLayoutProps) {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const location = useLocation();

  const pathSegments = location.pathname.split("/").filter(Boolean);

  // Close the mobile menu after navigating, and on Escape.
  useEffect(() => setIsMobileMenuOpen(false), [location.pathname]);
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setIsMobileMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isMobileMenuOpen]);

  return (
    <SidebarProvider>
      <div className="min-h-screen bg-background w-full">
        {/* Fixed Header */}
        <header className="fixed top-0 left-0 right-0 bg-card shadow-sm border-b z-50">
          <div className="flex h-16 md:h-20 items-center justify-between px-3 sm:px-4 md:px-6">
            <div className="flex items-center space-x-2 sm:space-x-4 ">
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden h-8 w-8 md:h-10 md:w-10"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
                aria-expanded={isMobileMenuOpen}
                aria-controls="admin-sidebar"
              >
                {isMobileMenuOpen ? <X className="h-4 w-4 md:h-5 md:w-5" /> : <Menu className="h-4 w-4 md:h-5 md:w-5" />}
              </Button>
              <div className="flex flex-col items-center space-x-2 sm:space-x-3">
                <div className="text-base sm:text-lg md:text-xl font-bold text-primary">
                  BIGGIFT Admin
                </div>
                <div
                  className="hidden sm:block !text-sm md:text-sm text-muted-foreground"
                  style={{ marginLeft: "0px" }}
                >
                  Platform Management
                </div>
              </div>
              {/* Breadcrumbs */}
              {pathSegments.length > 0 && (
                <nav aria-label="Breadcrumb" className="hidden lg:flex text-sm text-muted-foreground flex-wrap items-center !ml-8 xl:!ml-16">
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
              <ThemeToggle />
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
        <div className="flex pt-16 md:pt-20">
          {/* Backdrop (mobile/tablet). Kept outside the sliding panel: a
              transformed parent would clip a fixed child to its own box. */}
          {isMobileMenuOpen && (
            <div
              aria-hidden="true"
              className="fixed inset-0 z-30 bg-black/50 lg:hidden"
              onClick={() => setIsMobileMenuOpen(false)}
            />
          )}

          {/* Sidebar: off-canvas below lg, sticky column from lg up */}
          <div
            id="admin-sidebar"
            className={`
            fixed left-0 bottom-0 top-16 md:top-20 z-40
            lg:sticky lg:top-20 lg:self-start lg:h-[calc(100dvh-5rem)]
            transition-transform duration-200 ease-in-out lg:translate-x-0
            ${isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"}
          `}
          >
            <div className="h-full w-64 sm:w-72 lg:w-64 xl:w-72 bg-card border-r overflow-y-auto">
              <AdminSidebar onTabChange={() => setIsMobileMenuOpen(false)} />
            </div>
          </div>

          {/* Main Content */}
          <main className="flex-1 min-w-0">
            <div className="container mx-auto px-3 sm:px-4 md:px-4 py-4 md:py-6 bg-gray-50">
              <PortalContent>{children}</PortalContent>
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
