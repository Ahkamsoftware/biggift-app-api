import axiosClient from './axiosClient';
import { PaginationMeta, PaginatedResponse } from './userAdminApi';

// --- Type definitions matching Swagger schemas ---
export type VendorStatus = 'PENDING' | 'ACTIVE' | 'REJECTED' | 'SUSPENDED' | 'ARCHIVED';
export type SubscriptionTier = 'FREE' | 'BRONZE' | 'SILVER' | 'GOLD' | 'PLATINUM' | 'ENTERPRISE';

export interface VendorApplySchema {
  company_name: string;
  contact_name: string;
  contact_email: string;
  contact_phone: string;
  industry: string;
  number_of_employees: string;
  business_address: string;
  application_message?: string | null;
}

export interface VendorResponseSchema {
  id: number;
  company_name: string;
  slug: string;
  business_registration_number: string | null;
  tax_id: string | null;
  business_address: string | null;
  company_logo_url: string | null;
  company_description: string | null;
  website: string | null;
  contact_name: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  industry: string | null;
  number_of_employees: string | null;
  application_message: string | null;
  wallet_threshold_limit: string;
  low_stock_notification: boolean;
  created_at: string;
  updated_at: string;
  approved_at: string | null;
  approved_by_id: number | null;
  rejected_at: string | null;
  rejected_by_id: number | null;
  rejection_reason: string | null;
  suspended_at: string | null;
  suspended_by_id: number | null;
  suspension_reason: string | null;
  status: VendorStatus;
  subscription_tier: SubscriptionTier;
}

export interface VendorCreateSchema {
  company_name: string;
  slug: string;
  business_registration_number?: string | null;
  tax_id?: string | null;
  business_address?: string | null;
  company_logo_url?: string | null;
  contact_name?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  industry?: string | null;
  number_of_employees?: string | null;
  application_message?: string | null;
  subscription_tier?: SubscriptionTier;
  metadata?: Record<string, any> | null;
}

export interface VendorUpdateSchema {
  company_name?: string | null;
  business_registration_number?: string | null;
  tax_id?: string | null;
  business_address?: string | null;
  company_logo_url?: string | null;
  contact_name?: string | null;
  contact_phone?: string | null;
  industry?: string | null;
  number_of_employees?: string | null;
  application_message?: string | null;
  subscription_tier?: SubscriptionTier | null;
  metadata?: Record<string, any> | null;
}

export interface VendorSuspendSchema {
  reason?: string | null;
}

export interface VendorStatsResponseSchema {
  vendor_id: number;
  company_name: string;
  status: string;
  subscription_tier: string;
  admin_count: number;
  employee_count: number;
  total_users: number;
  total_orders: number;
  total_revenue: number;
  vouchers_distributed: number;
  remaining_balance: number;
  created_at: string;
}

export interface VendorSelfUpdateSchema {
  business_address?: string | null;
  company_logo_url?: string | null;
  company_description?: string | null;
  industry?: string | null;
  website?: string | null;
  number_of_employees?: string | null;
  contact_phone?: string | null;
  wallet_threshold_limit?: number | string | null;
  low_stock_notification?: boolean | null;
}

export interface ProductCurationCreateSchema {
  product_ids: number[];
}

export const vendorAdminApi = {
  // --- Public Vendor Application ---
  applyVendor: async (data: VendorApplySchema): Promise<VendorResponseSchema> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/vendors/apply', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to submit vendor application:', error);
      throw error;
    }
  },

  // --- Create Vendor (Admin) ---
  createVendor: async (data: VendorCreateSchema): Promise<VendorResponseSchema> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/vendors/', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create vendor:', error);
      throw error;
    }
  },

  // --- List All Vendors ---
  listVendors: async (params?: {
    status?: VendorStatus[];
    industry?: string;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<PaginatedResponse<VendorResponseSchema>> => {
    try {
      // Handle array query parameter serialization correctly
      const queryParams = { ...params };
      const response = await axiosClient.get('/api/v1/admin/vendors/', {
        params: queryParams,
        paramsSerializer: {
          indexes: null // serialize arrays as status=ACTIVE&status=PENDING
        }
      });
      return response.data;
    } catch (error) {
      console.error('Failed to list vendors:', error);
      throw error;
    }
  },

  // --- List Brand Stores ---
  listBrandStores: async (params?: {
    tab: 'pending' | 'active';
    search?: string;
    status?: string;
    page?: number;
    size?: number;
  }): Promise<any> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/brandstore', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list brand stores:', error);
      throw error;
    }
  },

  // --- Get Brand Store Meta Counts ---
  getBrandStoreMeta: async (): Promise<{ pending_count: number; active_count: number }> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/brandstore/meta');
      return response.data;
    } catch (error) {
      console.error('Failed to get brand store meta:', error);
      throw error;
    }
  },

  // --- Delete Brand Store ---
  deleteBrandStore: async (storeId: number | string): Promise<any> => {
    try {
      const response = await axiosClient.delete(`/api/v1/admin/brandstore/${storeId}`);
      return response.data;
    } catch (error) {
      console.error(`Failed to delete brand store ${storeId}:`, error);
      throw error;
    }
  },

  // --- Approve Vendor ---
  approveVendor: async (vendorId: number, data?: { admin_email?: string; send_notification?: boolean }): Promise<any> => {
    try {
      // Send as both query and body to be safe, or just query if body is empty.
      const response = await axiosClient.post(`/api/v1/admin/vendors/${vendorId}/approve`, data, { params: data });
      return response.data;
    } catch (error) {
      console.error(`Failed to approve vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Reject Vendor ---
  rejectVendor: async (vendorId: number, data: { reason: string; send_notification?: boolean }): Promise<any> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/vendors/${vendorId}/reject`, data);
      return response.data;
    } catch (error) {
      console.error(`Failed to reject vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Upload Vendor Logo ---
  uploadVendorLogo: async (vendorId: number, file: File): Promise<VendorResponseSchema> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await axiosClient.post(`/api/v1/admin/vendors/${vendorId}/upload-logo`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload logo for vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Get Vendor Details ---
  getVendor: async (vendorId: number): Promise<VendorResponseSchema> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/vendors/${vendorId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get vendor details for ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Update Vendor (Admin) ---
  updateVendor: async (vendorId: number, data: VendorUpdateSchema): Promise<VendorResponseSchema> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/vendors/${vendorId}`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Suspend Vendor ---
  suspendVendor: async (vendorId: number, data: VendorSuspendSchema): Promise<VendorResponseSchema> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/vendors/${vendorId}/suspend`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to suspend vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Activate Suspended Vendor ---
  activateVendor: async (vendorId: number): Promise<VendorResponseSchema> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/vendors/${vendorId}/activate`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to activate vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Get Vendor Statistics ---
  getVendorStats: async (vendorId: number): Promise<VendorStatsResponseSchema> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/vendors/${vendorId}/stats`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch stats for vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Get Vendor Tasks ---
  getVendorTasks: async (vendorId: number): Promise<any> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/vendors/${vendorId}/tasks`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch tasks for vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Get Vendor Analytics ---
  getVendorAnalytics: async (vendorId: number): Promise<any> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/vendors/${vendorId}/analytics`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch analytics for vendor ID ${vendorId}:`, error);
      throw error;
    }
  },

  // --- Get My Vendor Info (Self-service) ---
  getMyVendorInfo: async (): Promise<VendorResponseSchema> => {
    try {
      const response = await axiosClient.get('/api/v1/vendor/me/info');
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to fetch self vendor info:', error);
      throw error;
    }
  },

  // --- Get My Vendor Admin Profile (Self-service) ---
  getMyVendorAdminProfile: async (): Promise<any> => {
    try {
      const response = await axiosClient.get('/api/v1/vendor/me/profile');
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to fetch vendor admin profile:', error);
      throw error;
    }
  },

  // --- Update My Vendor Info (Self-service) ---
  updateMyVendorInfo: async (data: VendorSelfUpdateSchema): Promise<VendorResponseSchema> => {
    try {
      const response = await axiosClient.patch('/api/v1/vendor/me', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to update self vendor info:', error);
      throw error;
    }
  },

  // --- Get My Vendor Statistics (Self-service) ---
  getMyVendorStats: async (): Promise<VendorStatsResponseSchema> => {
    try {
      const response = await axiosClient.get('/api/v1/vendor/me/stats');
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to fetch self vendor stats:', error);
      throw error;
    }
  },

  // --- Get My Curated Products (Self-service) ---
  getMyCuratedProducts: async (): Promise<any> => {
    try {
      const response = await axiosClient.get('/api/v1/vendor/me/curation');
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to fetch curation list:', error);
      throw error;
    }
  },

  // --- Add Curated Products (Self-service) ---
  addCuratedProducts: async (data: ProductCurationCreateSchema): Promise<any> => {
    try {
      const response = await axiosClient.post('/api/v1/vendor/me/curation', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to add curated products:', error);
      throw error;
    }
  },

  // --- Remove Curated Product (Self-service) ---
  removeCuratedProduct: async (productId: number): Promise<any> => {
    try {
      const response = await axiosClient.delete(`/api/v1/vendor/me/curation/${productId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to remove curated product ID ${productId}:`, error);
      throw error;
    }
  }
};

export default vendorAdminApi;
