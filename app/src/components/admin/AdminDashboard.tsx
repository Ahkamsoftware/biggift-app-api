
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut, Package, Users, ShoppingCart } from "lucide-react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import AdminSidebar from "./AdminSidebar";
import ModernProductManagement from "./ModernProductManagement";
import { useMenu } from "@/contexts/MenuContext";

interface AdminDashboardProps {
  
  onLogout: () => void;
}

const AdminDashboard = ({ onLogout }: AdminDashboardProps) => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const { navigateToAdminDashboard } = useMenu();

  // Navigate to admin dashboard on component mount if not already there
  useEffect(() => {
    navigateToAdminDashboard();
  }, [navigateToAdminDashboard]);

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <div className="space-y-8">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Products</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">24</div>
                  <p className="text-xs text-muted-foreground">Active products</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Orders</CardTitle>
                  <ShoppingCart className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">156</div>
                  <p className="text-xs text-muted-foreground">+12% from last month</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active Users</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">89</div>
                  <p className="text-xs text-muted-foreground">+5% from last week</p>
                </CardContent>
              </Card>
            </div>
          </div>
        );
      case "products":
        return <ModernProductManagement />;
      case "users":
        return (
          <Card>
            <CardHeader>
              <CardTitle>User Management</CardTitle>
              <CardDescription>Manage customer accounts and permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">User management interface coming soon...</p>
            </CardContent>
          </Card>
        );
      case "brand-stores":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Brand Stores</CardTitle>
              <CardDescription>Manage brand store requests and approvals</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Brand stores management interface coming soon...</p>
            </CardContent>
          </Card>
        );
      case "vouchers":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Voucher & Transactions</CardTitle>
              <CardDescription>Manage vouchers and transaction history</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Voucher and transactions interface coming soon...</p>
            </CardContent>
          </Card>
        );
      case "product-requests":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Product Requests</CardTitle>
              <CardDescription>Review and approve product requests</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Product requests interface coming soon...</p>
            </CardContent>
          </Card>
        );
      case "customer-inquiries":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Customer Inquiries</CardTitle>
              <CardDescription>Manage customer support inquiries</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Customer inquiries interface coming soon...</p>
            </CardContent>
          </Card>
        );
      case "banners":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Banner Management</CardTitle>
              <CardDescription>Manage promotional banners and content</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Banner management interface coming soon...</p>
            </CardContent>
          </Card>
        );
      case "roles":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Role Management</CardTitle>
              <CardDescription>Manage user roles and permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">Role management interface coming soon...</p>
            </CardContent>
          </Card>
        );
      case "profile":
        return (
          <Card className="max-w-xl">
            <CardHeader>
              <CardTitle>My Profile</CardTitle>
              <CardDescription>Manage your account</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground">
                Profile settings coming soon…
              </p>
            </CardContent>
          </Card>
        );
        default:
        return null;
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AdminSidebar />
        
        <div className="flex-1 flex flex-col min-w-0">
          {/* Header */}
          <header className="bg-card shadow-sm border-b">
            <div className="flex justify-between items-center h-12 sm:h-14 md:h-16 px-3 sm:px-4 md:px-6">
              <div className="flex items-center gap-2 sm:gap-4 min-w-0">
                <SidebarTrigger className="h-8 w-8 md:h-10 md:w-10" />
                <div className="flex items-center space-x-2 sm:space-x-4 min-w-0">
                  <div className="text-base sm:text-lg md:text-xl font-bold text-primary truncate">BIGGIFT Admin</div>
                  <div className="hidden sm:block text-xs md:text-sm text-muted-foreground">Platform Management</div>
                </div>
              </div>
              <div className="flex items-center space-x-2 sm:space-x-4">
                <div className="h-6 w-6 sm:h-8 sm:w-8 bg-primary rounded-full flex items-center justify-center">
                  <span className="text-primary-foreground text-xs sm:text-sm font-medium">SA</span>
                </div>
                <div className="hidden sm:block text-xs md:text-sm">
                  <div className="font-medium">Super Admin</div>
                  <div className="text-muted-foreground">super.admin</div>
                </div>
                <Button variant="outline" onClick={onLogout} size="sm" className="h-8 sm:h-9 md:h-10">
                  <LogOut className="h-3 w-3 sm:h-4 sm:w-4 mr-1 sm:mr-2" />
                  <span className="hidden sm:inline">Logout</span>
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-3 sm:p-4 md:p-6 bg-background overflow-auto">
            {renderContent()}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AdminDashboard;
