import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { LogOut, Users, ShoppingCart, Wallet, UserPlus, CreditCard, List, TrendingUp, TrendingDown, Minus, Activity } from "lucide-react";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import VendorSidebar from "./VendorSidebar";
import VendorOrders from "./VendorOrders";
import VendorCatalog from "./VendorCatalog";
import VendorWallet from "./VendorWallet";
import dashboardApi, { DashboardData, MetricItem } from "@/api/dashboardApi";
import vendorAdminApi from "@/api/vendorAdminApi";

interface VendorDashboardProps {
  onLogout: () => void;
}

const TrendIndicator = ({ metric }: { metric?: MetricItem | null }) => {
  if (!metric || !metric.trend) return null;

  if (metric.trend === 'INCREASE') {
    return <span className="text-xs font-medium text-success-600 flex items-center mt-2"><TrendingUp className="w-3 h-3 mr-1" /> +{metric.percentage_change}% vs last month</span>;
  }
  if (metric.trend === 'DECREASE') {
    return <span className="text-xs font-medium text-brand-600 flex items-center mt-2"><TrendingDown className="w-3 h-3 mr-1" /> -{metric.percentage_change}% vs last month</span>;
  }
  return <span className="text-xs font-medium text-gray-500 flex items-center mt-2"><Minus className="w-3 h-3 mr-1" /> Stable vs last month</span>;
};

const VendorDashboard = ({ onLogout }: VendorDashboardProps) => {
  const [activeTab, setActiveTab] = useState("dashboard");
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [vendorName, setVendorName] = useState<string>("Loading...");
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setIsLoading(true);
        const [dashboardRes, vendorRes] = await Promise.all([
          dashboardApi.getDashboardData(),
          vendorAdminApi.getMyVendorInfo()
        ]);
        setDashboardData(dashboardRes.data);
        if (vendorRes && vendorRes.company_name) {
          setVendorName(vendorRes.company_name);
        }
      } catch (error) {
        console.error("Failed to fetch vendor dashboard data:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case "dashboard":
        return (
          <div className="space-y-8">
            <div>
              <h2 className="text-3xl font-bold tracking-tight text-gray-900">Welcome Back, Vendor Admin!</h2>
              <p className="text-muted-foreground mt-1 text-lg">
                Here's what's happening with {vendorName}'s brand store today.
              </p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
              <Card className="rounded-xl shadow-sm border-gray-100">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Total Employees</p>
                      <h3 className="text-3xl font-bold text-gray-900">
                        {isLoading ? "..." : dashboardData?.metrics?.team_members?.display_value || "0"}
                      </h3>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-blue-500 flex items-center justify-center text-white">
                      <Users className="h-6 w-6" />
                    </div>
                  </div>
                  {!isLoading && <TrendIndicator metric={dashboardData?.metrics?.team_members} />}
                </CardContent>
              </Card>

              <Card className="rounded-xl shadow-sm border-gray-100">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Vouchers Distributed</p>
                      <h3 className="text-3xl font-bold text-gray-900">
                        {isLoading ? "..." : dashboardData?.metrics?.vouchers_distributed?.display_value || "₹0"}
                      </h3>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-success-600 flex items-center justify-center text-white">
                      <Wallet className="h-6 w-6" />
                    </div>
                  </div>
                  {!isLoading && <TrendIndicator metric={dashboardData?.metrics?.vouchers_distributed} />}
                </CardContent>
              </Card>

              <Card className="rounded-xl shadow-sm border-gray-100">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Total Orders</p>
                      <h3 className="text-3xl font-bold text-gray-900">
                        {isLoading ? "..." : dashboardData?.metrics?.total_orders?.display_value || "0"}
                      </h3>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-purple-500 flex items-center justify-center text-white">
                      <ShoppingCart className="h-6 w-6" />
                    </div>
                  </div>
                  {!isLoading && <TrendIndicator metric={dashboardData?.metrics?.total_orders} />}
                </CardContent>
              </Card>

              <Card className="rounded-xl shadow-sm border-gray-100">
                <CardContent className="p-6">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-gray-500 mb-1">Remaining Balance</p>
                      <h3 className="text-3xl font-bold text-gray-900">
                        {isLoading ? "..." : dashboardData?.metrics?.remaining_balance?.display_value || "₹0"}
                      </h3>
                    </div>
                    <div className="w-12 h-12 rounded-xl bg-orange-500 flex items-center justify-center text-white">
                      <CreditCard className="h-6 w-6" />
                    </div>
                  </div>
                  {!isLoading && <TrendIndicator metric={dashboardData?.metrics?.remaining_balance} />}
                </CardContent>
              </Card>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
              {/* Quick Actions (Left - 2 Cols span) */}
              <div className="lg:col-span-2 space-y-4">
                <div className="flex items-center space-x-2 mb-2">
                  <Activity className="h-5 w-5" />
                  <h3 className="text-lg font-semibold">Quick Actions</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {/* Action 1 */}
                  <div className="border-2 border-dashed border-blue-200 bg-blue-50/50 rounded-xl p-6 cursor-pointer hover:bg-blue-50 transition-colors" onClick={() => setActiveTab('vendor-users')}>
                    <div className="flex items-center space-x-3 mb-2">
                      <UserPlus className="h-5 w-5 text-blue-500" />
                      <h4 className="font-semibold text-blue-600 text-lg">Add Employee</h4>
                    </div>
                    <p className="text-sm text-blue-400">Add new employees to your brand store</p>
                  </div>

                  {/* Action 2 */}
                  <div className="border-2 border-dashed border-success-200 bg-success-50/50 rounded-xl p-6 cursor-pointer hover:bg-success-50 transition-colors" onClick={() => setActiveTab('wallet')}>
                    <div className="flex items-center space-x-3 mb-2">
                      <Wallet className="h-5 w-5 text-success-600" />
                      <h4 className="font-semibold text-success-600 text-lg">Buy Vouchers</h4>
                    </div>
                    <p className="text-sm text-success-600">Purchase vouchers for your employees</p>
                  </div>

                  {/* Action 3 */}
                  <div className="border-2 border-dashed border-purple-200 bg-purple-50/50 rounded-xl p-6 cursor-pointer hover:bg-purple-50 transition-colors" onClick={() => setActiveTab('vendor-users')}>
                    <div className="flex items-center space-x-3 mb-2">
                      <Users className="h-5 w-5 text-purple-500" />
                      <h4 className="font-semibold text-purple-600 text-lg">View Employee List</h4>
                    </div>
                    <p className="text-sm text-purple-400">Manage and view all employees</p>
                  </div>

                  {/* Action 4 */}
                  <div className="border-2 border-dashed border-orange-200 bg-orange-50/50 rounded-xl p-6 cursor-pointer hover:bg-orange-50 transition-colors" onClick={() => setActiveTab('catalog')}>
                    <div className="flex items-center space-x-3 mb-2">
                      <ShoppingCart className="h-5 w-5 text-orange-500" />
                      <h4 className="font-semibold text-orange-600 text-lg">Request New Product</h4>
                    </div>
                    <p className="text-sm text-orange-400">Submit product requests to BIGGIFT</p>
                  </div>
                </div>
              </div>

              {/* Recent Activity (Right - 1 Col span) */}
              <div className="lg:col-span-1">
                <Card className="rounded-xl shadow-sm border-gray-100 h-full flex flex-col">
                  <CardHeader className="pb-4">
                    <CardTitle className="text-lg">Recent Activity</CardTitle>
                  </CardHeader>
                  <CardContent className="flex-1 flex flex-col justify-between">
                    <div className="space-y-6">
                      {isLoading ? (
                        <p className="text-sm text-muted-foreground">Loading activities...</p>
                      ) : dashboardData?.recent_activities && dashboardData.recent_activities.length > 0 ? (
                        dashboardData.recent_activities.slice(0, 4).map((activity, index) => (
                          <div key={activity.id || index} className="flex items-start space-x-4">
                            <div className={`p-2 rounded-xl flex-shrink-0 ${activity.type === 'ORDER' ? 'bg-purple-100 text-purple-600' :
                                activity.type === 'PRODUCT' ? 'bg-orange-100 text-orange-600' :
                                  activity.type === 'USER' ? 'bg-blue-100 text-blue-600' : 'bg-success-100 text-success-600'
                              }`}>
                              {activity.type === 'ORDER' ? <ShoppingCart className="h-4 w-4" /> :
                                activity.type === 'USER' ? <UserPlus className="h-4 w-4" /> :
                                  activity.type === 'WALLET' ? <Wallet className="h-4 w-4" /> :
                                    <List className="h-4 w-4" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 break-words">{activity.title}</p>
                              <p className="text-xs text-gray-500 mt-1">{new Date(activity.timestamp).toLocaleString()}</p>
                            </div>
                          </div>
                        ))
                      ) : (
                        <p className="text-sm text-muted-foreground">No recent activity.</p>
                      )}
                    </div>
                    <Button variant="outline" className="w-full mt-6 rounded-lg text-sm font-medium">
                      View All Activity
                    </Button>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        );
      case "products":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Product Management</CardTitle>
              <CardDescription>Manage your product catalog and inventory</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button>Add New Product</Button>
                <div className="border rounded-lg p-4">
                  <p className="text-muted-foreground">Product management interface will be implemented here...</p>
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span>Premium Corporate T-Shirt</span>
                      <span className="text-success-600">In Stock (50)</span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span>Branded Coffee Mug</span>
                      <span className="text-warning-600">Low Stock (8)</span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <span>Corporate Welcome Kit</span>
                      <span className="text-success-600">In Stock (25)</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      case "vendor-users":
        return (
          <Card>
            <CardHeader>
              <CardTitle>Vendor User Management</CardTitle>
              <CardDescription>Manage your team members and their permissions</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button>Invite Team Member</Button>
                <div className="border rounded-lg p-4">
                  <p className="text-muted-foreground">Team management interface will be implemented here...</p>
                  <div className="mt-4 space-y-2">
                    <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">Sarah Johnson</span>
                        <p className="text-sm text-gray-600">sarah@vendor.com</p>
                      </div>
                      <span className="text-blue-600">Admin</span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">Mike Chen</span>
                        <p className="text-sm text-gray-600">mike@vendor.com</p>
                      </div>
                      <span className="text-success-600">Manager</span>
                    </div>
                    <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                      <div>
                        <span className="font-medium">Alex Rivera</span>
                        <p className="text-sm text-gray-600">alex@vendor.com</p>
                      </div>
                      <span className="text-gray-600">Staff</span>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        );
      case "catalog":
        return <VendorCatalog />;
      case "wallet":
        return <VendorWallet />;
      case "orders":
        return <VendorOrders />;
      default:
        return null;
    }
  };

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-gray-50/50">
        <VendorSidebar activeTab={activeTab} onTabChange={setActiveTab} />

        <div className="flex-1 flex flex-col">
          {/* Header */}
          <header className="bg-white shadow-sm border-b">
            <div className="flex justify-between items-center h-16 px-6">
              <div className="flex items-center gap-4">
                <SidebarTrigger />
                <h1 className="text-2xl font-bold text-gray-900">Client Admin Dashboard</h1>
              </div>
              <div className="flex items-center gap-4">
                <div className="text-sm text-right hidden md:block">
                  <p className="font-medium text-gray-900">Admin</p>
                  <p className="text-gray-500">{vendorName}</p>
                </div>
                <div className="h-10 w-10 bg-brand-600 rounded-full flex items-center justify-center text-white cursor-pointer">
                  <Users className="h-5 w-5" />
                </div>
                <Button variant="ghost" size="icon" onClick={onLogout} className="text-gray-500 hover:text-gray-900 ml-2">
                  <LogOut className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </header>

          {/* Main Content */}
          <main className="flex-1 p-6 max-w-7xl mx-auto w-full">
            {renderContent()}
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default VendorDashboard;
