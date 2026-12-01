import axiosClient from './axiosClient';

// --- Interfaces for Step 1 ---
export interface Step1ThemeCreate {
  theme_name: string;
  theme_description: string;
  theme_type: 'PLATFORM' | 'VENDOR' | 'CAMPAIGN';
  meta_description?: string | null;
  meta_keywords?: string | null;
  og_title?: string | null;
  og_description?: string | null;
  key_features?: string[];
  is_featured?: boolean;
  campaign_start_date?: string | null;
  campaign_end_date?: string | null;
  vendor_id?: number | null;
}

export interface Step1ThemeResponse {
  theme_id: number;
  title: string;
  slug: string;
  theme_type: string;
  vendor_id: number | null;
  status: string;
  current_step: number;
  wizard_completeness: Record<string, boolean>;
  created_by_user_id: number;
  created_at: string;
}

// --- Interfaces for Step 2 ---
export interface Step2ThemeResponse {
  theme_id: number;
  title: string;
  thumbnail_image_url: string | null;
  banner_image_url: string | null;
  og_image_url: string | null;
  status: string;
  current_step: number;
  wizard_completeness: Record<string, boolean>;
}

// --- Interfaces for Step 3 ---
export interface MappedProductInfo {
  product_id: number;
  product_name: string;
  sku: string;
  base_price: string;
  status: string;
  display_order: number;
}

export interface Step3ThemeResponse {
  theme_id: number;
  title: string;
  mapped_products_count: number;
  products: MappedProductInfo[];
  status: string;
  current_step: number;
  wizard_completeness: Record<string, boolean>;
  warnings: string[];
}

// --- List & Complete Details ---
export interface AdminThemeListItem {
  id: number;
  title: string;
  slug: string;
  theme_type: string;
  vendor_id: number | null;
  status: string;
  is_featured: boolean;
  thumbnail_image_url: string | null;
  products_count: number;
  wizard_completeness: Record<string, boolean>;
  created_at: string;
  published_at: string | null;
}

export interface AdminThemeListResponse {
  themes: AdminThemeListItem[];
  total: number;
  page: number;
  page_size: number;
}

export interface ThemeDetailsResponse {
  id: number;
  title: string;
  slug: string;
  description: string;
  theme_type: string;
  vendor_id: number | null;
  status: string;
  visibility: string;
  thumbnail_image_url: string | null;
  banner_image_url: string | null;
  og_image_url: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  key_features: string[];
  is_featured: boolean;
  campaign_start_date: string | null;
  campaign_end_date: string | null;
  wizard_completeness: Record<string, boolean>;
  products: MappedProductInfo[];
  products_count: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
}

export const themeMultiStepApi = {
  // --- Step 1: Create Theme Draft ---
  createStep1: async (data: Step1ThemeCreate): Promise<Step1ThemeResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/themes/multi-step/step-1', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create Step 1 theme draft:', error);
      throw error;
    }
  },

  // --- Step 1: Update Theme Draft ---
  updateStep1: async (themeId: number, data: Step1ThemeCreate): Promise<Step1ThemeResponse> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/themes/multi-step/${themeId}/step-1`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update Step 1 theme draft for ID ${themeId}:`, error);
      throw error;
    }
  },

  // --- Step 2: Upload Thumbnail ---
  uploadThumbnail: async (themeId: number, file: File): Promise<Step2ThemeResponse> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await axiosClient.post(
        `/api/v1/admin/themes/multi-step/${themeId}/step-2/upload-thumbnail`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload thumbnail for theme ${themeId}:`, error);
      throw error;
    }
  },

  // --- Step 2: Delete Thumbnail ---
  deleteThumbnail: async (themeId: number): Promise<Step2ThemeResponse> => {
    try {
      const response = await axiosClient.delete(`/api/v1/admin/themes/multi-step/${themeId}/step-2/upload-thumbnail`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to delete thumbnail for theme ${themeId}:`, error);
      throw error;
    }
  },

  // --- Step 3: Map Products to Theme ---
  mapProducts: async (themeId: number, productIds: number[]): Promise<Step3ThemeResponse> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/themes/multi-step/${themeId}/step-3`, {
        product_ids: productIds
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to map products for theme ${themeId}:`, error);
      throw error;
    }
  },

  // --- List Admin Themes ---
  listThemes: async (params?: {
    page?: number;
    page_size?: number;
    status_filter?: string;
    theme_type?: string;
    vendor_id?: number;
  }): Promise<AdminThemeListResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/themes/multi-step/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list admin themes:', error);
      throw error;
    }
  },

  // --- Get Theme Details ---
  getThemeDetails: async (themeId: number): Promise<ThemeDetailsResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/themes/multi-step/${themeId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch details for theme ${themeId}:`, error);
      throw error;
    }
  },

  // --- Get Theme Progress ---
  getThemeProgress: async (themeId: number): Promise<any> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/themes/multi-step/${themeId}/progress`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch progress for theme ${themeId}:`, error);
      throw error;
    }
  },

  // --- Validate Theme for Publish ---
  validatePublish: async (themeId: number): Promise<any> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/themes/multi-step/${themeId}/validate-publish`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to validate publish for theme ${themeId}:`, error);
      throw error;
    }
  },

  // --- Publish Theme ---
  publishTheme: async (themeId: number, reason?: string): Promise<any> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/themes/multi-step/${themeId}/publish`, {
        reason: reason || 'Published via admin interface'
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to publish theme ${themeId}:`, error);
      throw error;
    }
  },

  // --- Unpublish Theme ---
  unpublishTheme: async (themeId: number): Promise<any> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/themes/multi-step/${themeId}/unpublish`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to unpublish theme ${themeId}:`, error);
      throw error;
    }
  },

  // --- Delete Draft Theme ---
  deleteTheme: async (themeId: number): Promise<any> => {
    try {
      const response = await axiosClient.delete(`/api/v1/admin/themes/multi-step/${themeId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to delete theme ${themeId}:`, error);
      throw error;
    }
  }
};

export default themeMultiStepApi;
