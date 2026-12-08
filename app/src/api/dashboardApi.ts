import axiosClient from './axiosClient';

export interface MetricDetail {
  label: string;
  count: number;
  percentage_change: number;
  trend: 'INCREASE' | 'DECREASE' | 'STABLE' | string;
  display_value: string;
}

export interface DashboardMetrics {
  total_users?: number | MetricDetail | null;
  active_products?: number | MetricDetail | null;
  brand_stores?: number | MetricDetail | null;
  revenue?: string | number | MetricDetail | null;
  // Client-admin (vendor) dashboard
  total_orders?: MetricDetail | null;
  team_members?: MetricDetail | null;
  vouchers_distributed?: MetricDetail | null;
  remaining_balance?: MetricDetail | null;
}

export type DashboardPriority = 'high' | 'medium' | 'low';

export interface PendingTask {
  id: string;
  title: string;
  count: number;
  priority: DashboardPriority;
  module: string;
  link?: string | null;
}

export interface RecentActivity {
  id: number;
  type: string;
  title: string;
  description: string;
  icon?: string | null;
  timestamp: string;
  metadata?: any | null;
}

export interface TopProduct {
  id: number;
  name: string;
  sku: string;
  total_orders: number;
  revenue: string;
  display_revenue: string;
  rank: number;
}

export interface DashboardData {
  metrics?: DashboardMetrics | null;
  pending_tasks?: PendingTask[] | null;
  recent_activities?: RecentActivity[] | null;
  top_products?: TopProduct[] | null;
}

export interface DashboardResponse {
  status?: string;
  message?: string;
  data: DashboardData;
}

export const dashboardApi = {
  getDashboardData: async (): Promise<DashboardResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/dashboard');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch dashboard data:', error);
      throw error;
    }
  }
};

export default dashboardApi;
