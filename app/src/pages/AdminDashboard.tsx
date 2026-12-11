import React, { useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchDashboardData } from '@/lib/features/dashboardSlice';
import {
  Users,
  Package,
  Store,
  DollarSign,
  Plus,
  CheckCircle,
  FileText,
  TrendingUp,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import AdminLayout from '@/components/admin/AdminLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import ProductIcon from "../assets/images/product.png";
import ReviewIcon from "../assets/images/review.png";
import UsersIcon from "../assets/images/user.png";
import ContentIcon from "../assets/images/content.png";
import UserTickIcon from "../assets/images/usericon.png";
import ChatIcon from "../assets/images/chat.png"
import BrandIcon from "../assets/images/brand.png";
import CartIcon from "../assets/images/cart.png";
import WalletIcon from "../assets/images/wallet.svg";
import DocumentIcon from "../assets/images/document.png"
import { MetricsGrid } from '@/components/MetricsGrid';
import { QuickActionsGrid } from '@/components/QuickActionsGrid';
import { PendingTasksCard } from '@/components/PendingTasksCard';
import { TopProductsCard } from '@/components/TopProductsCard';
import { RecentActivityCard } from '@/components/RecentActivityCard';

export default function AdminDashboard() {
  const dispatch = useDispatch<AppDispatch>();
  const { metrics: apiMetrics, pendingTasks, recentActivities, topProducts, loading: dashboardLoading } = useSelector(
    (state: RootState) => state.dashboard
  );
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(fetchDashboardData());
  }, [dispatch]);

  // Helper functions to safely format metric value & trend
  const getMetricValue = (metric: any): string => {
    if (metric === undefined || metric === null) return "";
    if (typeof metric === 'object') {
      if ('display_value' in metric) return metric.display_value;
      if ('count' in metric) return Number(metric.count).toLocaleString();
    }
    return Number(metric).toLocaleString();
  };

  const getMetricTrend = (metric: any, defaultTrend: string): string => {
    if (metric === undefined || metric === null || typeof metric !== 'object') {
      return defaultTrend;
    }
    const percent = metric.percentage_change;
    const direction = metric.trend === 'INCREASE' ? '+' : metric.trend === 'DECREASE' ? '-' : '';
    return `${direction}${percent}%`;
  };

  // Fallbacks to default static data if API metrics/lists are not yet populated
  const liveMetrics = [
    {
      title: "Total Users",
      value: apiMetrics?.total_users !== undefined && apiMetrics?.total_users !== null
        ? getMetricValue(apiMetrics.total_users)
        : "2,547",
      trend: apiMetrics?.total_users !== undefined && apiMetrics?.total_users !== null
        ? getMetricTrend(apiMetrics.total_users, "+12.5%")
        : "+12.5%",
      icon: Users,
      color: "bg-blue-500"
    },
    {
      title: "Active Products",
      value: apiMetrics?.active_products !== undefined && apiMetrics?.active_products !== null
        ? getMetricValue(apiMetrics.active_products)
        : "1,238",
      trend: apiMetrics?.active_products !== undefined && apiMetrics?.active_products !== null
        ? getMetricTrend(apiMetrics.active_products, "+16.7%")
        : "+16.7%",
      icon: Package,
      color: "bg-green-500"
    },
    {
      title: "Brand Stores",
      value: apiMetrics?.brand_stores !== undefined && apiMetrics?.brand_stores !== null
        ? getMetricValue(apiMetrics.brand_stores)
        : "156",
      trend: apiMetrics?.brand_stores !== undefined && apiMetrics?.brand_stores !== null
        ? getMetricTrend(apiMetrics.brand_stores, "+18.3%")
        : "+18.3%",
      icon: Store,
      color: "bg-purple-500"
    },
    {
      title: "Revenue",
      value: apiMetrics?.revenue !== undefined && apiMetrics?.revenue !== null
        ? (typeof apiMetrics.revenue === 'object' && 'display_value' in apiMetrics.revenue
          ? apiMetrics.revenue.display_value
          : `₹${getMetricValue(apiMetrics.revenue)}`)
        : "₹8.2",
      trend: apiMetrics?.revenue !== undefined && apiMetrics?.revenue !== null
        ? getMetricTrend(apiMetrics.revenue, "+23.1%")
        : "+23.1%",
      icon: DollarSign,
      color: "bg-orange-500"
    }
  ];

  const tasksToRender = pendingTasks
    ? pendingTasks.map(task => ({
      title: task.title,
      count: task.count,
      priority: task.priority
    }))
    : [];

  const getIconForType = (type: string) => {
    switch (type.toLowerCase()) {
      case 'user':
        return UserTickIcon;
      case 'product':
        return ProductIcon;
      case 'approval':
        return BrandIcon;
      case 'orders':
        return CartIcon;
      case 'wallet':
        return WalletIcon;
      case 'blog':
      case 'content':
        return DocumentIcon;
      case 'settings':
        return ContentIcon;
      default:
        return ChatIcon;
    }
  };

  const formatActivityTime = (timestamp: string) => {
    try {
      const date = new Date(timestamp);
      if (isNaN(date.getTime())) return 'Recently';

      const diffMs = Date.now() - date.getTime();
      const diffMins = Math.floor(diffMs / 60000);
      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins} ${diffMins === 1 ? 'minute' : 'minutes'} ago`;
      const diffHours = Math.floor(diffMins / 60);
      if (diffHours < 24) return `${diffHours} ${diffHours === 1 ? 'hour' : 'hours'} ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays} days ago`;
      return date.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
    } catch {
      return 'Recently';
    }
  };

  const activitiesToRender = recentActivities && recentActivities.length > 0
    ? recentActivities.map(activity => ({
      type: activity.type,
      message: activity.description || activity.title,
      time: formatActivityTime(activity.timestamp),
      icon: getIconForType(activity.type)
    }))
    : [];

  const productsToRender = topProducts
    ? topProducts.map(prod => ({
      name: prod.name,
      orders: prod.total_orders,
      revenue: prod.display_revenue
    }))
    : [];

  return (
    <AdminLayout>
      <div className="p-0 ">
        {/* Welcome Section */}
        <div className="mb-4">
          <div className="flex items-center space-x-1">
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Welcome To BIGGIFT Admin</h1>
          </div>
          <p className="text-gray-600">Monitor and manage your corporate gifting platform from this central dashboard.</p>
        </div>
        <MetricsGrid metrics={liveMetrics} />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <QuickActionsGrid actions={[
              {
                title: "Add New Product",
                description: "Create a new product listing",
                icon: Package,
                color: "bg-blue-50 border-blue-200",
                iconColor: "text-blue-600",
                descriptionColor: "text-blue-600",
                onClick: () => navigate('/admin/product-management')
              },
              {
                title: "Review Brand Store Requests",
                description: "Approve pending brand store requests",
                icon: Store,
                color: "bg-green-50 border-green-200",
                iconColor: "text-green-700",
                descriptionColor: "text-green-700",
                onClick: () => navigate('/admin/brand-stores')
              },
              {
                title: "Manage Users",
                description: "View and manage platform users",
                icon: Users,
                color: "bg-purple-50 border-purple-200",
                iconColor: "text-purple-600",
                descriptionColor: "text-purple-600",
                onClick: () => navigate('/admin/user-management')
              },
              {
                title: "Create Content",
                description: "Add blog posts or case studies",
                icon: FileText,
                color: "bg-orange-50 border-orange-200",
                iconColor: "text-orange-700",
                descriptionColor: "text-orange-700",
                onClick: () => navigate('/admin/content-management')
              }
            ]} />
          </div>

          {/* Right sidebar content */}
          <div className="space-y-6">
            {/* Right Section */}
            <div className="space-y-6">
              {/* Pending Tasks */}
              <PendingTasksCard tasks={tasksToRender} />

            </div>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-6 gap-6 mt-3">

          <div className="lg:col-span-3 space-y-6">
            <RecentActivityCard
              activities={activitiesToRender}
              isLoading={dashboardLoading && activitiesToRender.length === 0}
            />
          </div>
          <div className="lg:col-span-3 space-y-6">   <TopProductsCard products={productsToRender} /> </div>
        </div>



      </div>
    </AdminLayout>
  );
}
