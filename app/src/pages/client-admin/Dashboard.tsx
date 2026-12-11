// pages/client/ClientAdminDashboard.tsx
import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { AppDispatch, RootState } from '@/lib/store';
import { fetchMyVendorStatsThunk } from '@/lib/features/vendorAdminSlice';
import dashboardApi, { DashboardData } from '@/api/dashboardApi';
import {
  Users,
  TrendingUp,
  TrendingDown,
  ShoppingCart,
  Wallet,
  List
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { MetricsGrid } from '@/components/MetricsGrid';
import { QuickActionsGrid } from '@/components/QuickActionsGrid';

export default function ClientAdminDashboard() {
  const dispatch = useDispatch<AppDispatch>();
  const { myVendorStats, loading } = useSelector((state: RootState) => state.vendorAdmin);
  const { user } = useSelector((state: RootState) => state.authentication);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    dispatch(fetchMyVendorStatsThunk());
    
    const fetchDashboard = async () => {
      try {
        setIsLoadingDashboard(true);
        const res = await dashboardApi.getDashboardData();
        setDashboardData(res.data);
      } catch (err) {
        console.error('Failed to fetch dashboard api data:', err);
      } finally {
        setIsLoadingDashboard(false);
      }
    };
    fetchDashboard();
  }, [dispatch]);

  const getTrendString = (metric: any) => {
    if (!metric || !metric.trend) return "0%";
    if (metric.trend === 'INCREASE') return `+${metric.percentage_change}%`;
    if (metric.trend === 'DECREASE') return `-${metric.percentage_change}%`;
    return "0%";
  };

  const getTrendType = (metric: any): 'up' | 'down' => {
    if (!metric || !metric.trend) return 'up';
    if (metric.trend === 'DECREASE') return 'down';
    return 'up';
  };

  const metrics = [
    {
      title: "Total Employees",
      value: isLoadingDashboard ? "..." : dashboardData?.metrics?.team_members?.display_value || "0",
      trend: getTrendString(dashboardData?.metrics?.team_members),
      trendType: getTrendType(dashboardData?.metrics?.team_members),
      icon: Users,
      color: "bg-blue-500"
    },
    {
      title: "Vouchers Distributed",
      value: isLoadingDashboard ? "..." : dashboardData?.metrics?.vouchers_distributed?.display_value || "₹0",
      trend: getTrendString(dashboardData?.metrics?.vouchers_distributed),
      trendType: getTrendType(dashboardData?.metrics?.vouchers_distributed),
      icon: Wallet,
      color: "bg-green-500"
    },
    {
      title: "Total Orders",
      value: isLoadingDashboard ? "..." : dashboardData?.metrics?.total_orders?.display_value || "0",
      trend: getTrendString(dashboardData?.metrics?.total_orders),
      trendType: getTrendType(dashboardData?.metrics?.total_orders),
      icon: ShoppingCart,
      color: "bg-purple-500"
    },
    {
      title: "Remaining Balance",
      value: isLoadingDashboard ? "..." : dashboardData?.metrics?.remaining_balance?.display_value || "₹0",
      trend: getTrendString(dashboardData?.metrics?.remaining_balance),
      trendType: getTrendType(dashboardData?.metrics?.remaining_balance),
      icon: Wallet,
      color: "bg-orange-500"
    }
  ];

  const quickActions = [
    {
      title: "Add Employee",
      description: "Add new employees to your brand store",
      icon: Users,
      color: "bg-blue-50 border-blue-200",
      iconColor: "text-blue-600",
      descriptionColor: "text-blue-600",
      onClick: () => navigate('/client-admin/employees')
    },
    {
      title: "Buy Vouchers",
      description: "Purchase vouchers for your employees",
      icon: Wallet,
      color: "bg-green-50 border-green-200",
      iconColor: "text-green-700",
      descriptionColor: "text-green-700",
      onClick: () => navigate('/client-admin/voucher-purchase')
    },
    {
      title: "View Employee List",
      description: "Manage and view all employees",
      icon: Users,
      color: "bg-purple-50 border-purple-200",
      iconColor: "text-purple-600",
      descriptionColor: "text-purple-600",
      onClick: () => navigate('/client-admin/employee-list')
    },
    {
      title: "Request New Product",
      description: "Submit product requests to BIGGIFT",
      icon: ShoppingCart,
      color: "bg-orange-50 border-orange-200",
      iconColor: "text-orange-700",
      descriptionColor: "text-orange-700",
      onClick: () => navigate('/client-admin/product-requests')
    }
  ];

  const recentActivity = dashboardData?.recent_activities?.map(activity => {
    let icon = List;
    let iconBg = "bg-gray-100";
    let iconColor = "text-gray-600";
    
    const kind = (activity.type || '').toLowerCase();
    if (kind === 'orders' || kind === 'order') {
      icon = ShoppingCart;
      iconBg = "bg-purple-100";
      iconColor = "text-purple-600";
    } else if (kind === 'product') {
      icon = ShoppingCart;
      iconBg = "bg-orange-100";
      iconColor = "text-orange-600";
    } else if (kind === 'user') {
      icon = Users;
      iconBg = "bg-blue-100";
      iconColor = "text-blue-600";
    } else if (kind === 'wallet') {
      icon = Wallet;
      iconBg = "bg-green-100";
      iconColor = "text-green-600";
    }
    
    return {
      title: activity.description || activity.title,
      time: new Date(activity.timestamp).toLocaleString(),
      icon,
      iconBg,
      iconColor
    };
  }) || [];

  const welcomeName = user?.first_name || 'Vendor Admin';
  const companyName = myVendorStats?.company_name || '...';

  return (
    <div className="space-y-6">
      {/* Welcome Section */}
      <div>
        <h1 className="text-3xl font-bold text-gray-900 mb-2">
          Welcome Back, {welcomeName}!
        </h1>
        <p className="text-gray-600">
          Here's what's happening with {companyName}'s brand store today.
        </p>
      </div>

      {/* Metrics Grid */}
      <MetricsGrid metrics={metrics} />
    
      {/* Quick Actions and Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Quick Actions - Takes 2 columns */}
        <div className="lg:col-span-2">
         <QuickActionsGrid actions={quickActions} />
        </div>

        {/* Recent Activity - Takes 1 column */}
        <div className="lg:col-span-1">
          <Card className="border-gray-200 shadow-sm h-full">
            <CardContent className="p-6 flex flex-col h-full">
              <h2 className="text-xl font-bold text-gray-900 mb-6">Recent Activity</h2>
              
              <div className="space-y-4 flex-1">
                {isLoadingDashboard ? (
                  <p className="text-sm text-gray-500">Loading activities...</p>
                ) : recentActivity.length > 0 ? (
                  recentActivity.slice(0, 4).map((activity, index) => (
                    <div key={index} className="flex items-start gap-3">
                      <div className={`${activity.iconBg} p-2 rounded-lg flex-shrink-0`}>
                        <activity.icon className={`w-5 h-5 ${activity.iconColor}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 leading-snug mb-1 line-clamp-2" title={activity.title}>
                          {activity.title}
                        </p>
                        <p className="text-xs text-gray-500">{activity.time}</p>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState
                    size="sm"
                    title="No recent activity"
                    description="Vouchers, orders and team updates will show up here."
                  />
                )}
              </div>

              <Button 
                variant="outline" 
                className="w-full mt-6 border-gray-300 hover:bg-gray-50"
              >
                View All Activity
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
