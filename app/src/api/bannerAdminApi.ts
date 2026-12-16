/** Pages a banner can target: must match the API's TargetPage enum. */
export const BANNER_TARGET_PAGES = [
  { value: "home", label: "Home Page" },
  { value: "product", label: "Product Pages" },
  { value: "category", label: "Category Pages" },
  { value: "offers", label: "Offers" },
  { value: "search", label: "Search Results" },
  { value: "all", label: "All Pages" },
] as const;

export const bannerTargetLabel = (v?: string | null) =>
  BANNER_TARGET_PAGES.find((p) => p.value === v)?.label ?? (v || "—");

import axiosClient from './axiosClient';

export interface BannerResponse {
  id: number;
  title: string;
  step: number;
  status: string;
  description: string | null;
  redirect_url: string | null;
  desktop_image_url: string | null;
  mobile_image_url: string | null;
  target_page: string;
  meta_description: string | null;
  is_active: boolean;
  always_active: boolean;
  start_date: string | null;
  end_date: string | null;
  clicks: number;
  impressions: number;
  position: number;
}

export interface BannerPaginationResponse {
  data: BannerResponse[];
  meta: {
    total: number;
    page: number;
    page_size: number;
    pages: number;
  };
}

export interface BannerCreateStep1 {
  title: string;
  target_page: string;
  description?: string | null;
  meta_description?: string | null;
  redirect_url?: string | null;
}

export interface BannerUpdateStep1 {
  title?: string | null;
  target_page?: string | null;
  description?: string | null;
  meta_description?: string | null;
  redirect_url?: string | null;
}

export interface BannerUpdateStep3 {
  is_active?: boolean;
  always_active?: boolean;
  start_date?: string | null;
  end_date?: string | null;
}

export const bannerAdminApi = {
  getBanners: async (params?: {
    target_page?: string;
    status_filter?: string;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<BannerPaginationResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/banners/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list banners:', error);
      throw error;
    }
  },

  getBanner: async (id: number): Promise<BannerResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/banners/${id}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get banner ${id}:`, error);
      throw error;
    }
  },

  createBannerStep1: async (data: BannerCreateStep1): Promise<BannerResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/banners/step-1', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create banner step-1:', error);
      throw error;
    }
  },

  updateBannerStep1: async (id: number, data: BannerUpdateStep1): Promise<BannerResponse> => {
    try {
      const response = await axiosClient.put(`/api/v1/admin/banners/${id}/step-1`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update banner step-1 for ${id}:`, error);
      throw error;
    }
  },

  updateBannerStep2: async (
    id: number,
    desktopImage?: File | null,
    mobileImage?: File | null
  ): Promise<BannerResponse> => {
    try {
      const formData = new FormData();
      if (desktopImage) {
        formData.append('desktop_image', desktopImage);
      }
      if (mobileImage) {
        formData.append('mobile_image', mobileImage);
      }
      const response = await axiosClient.put(`/api/v1/admin/banners/${id}/step-2`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload banner images for ${id}:`, error);
      throw error;
    }
  },

  updateBannerStep3: async (id: number, data: BannerUpdateStep3): Promise<BannerResponse> => {
    try {
      const response = await axiosClient.put(`/api/v1/admin/banners/${id}/step-3`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to complete banner step-3 for ${id}:`, error);
      throw error;
    }
  },

  deleteBanner: async (id: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/banners/${id}`);
    } catch (error) {
      console.error(`Failed to delete banner ${id}:`, error);
      throw error;
    }
  },
};

export default bannerAdminApi;
