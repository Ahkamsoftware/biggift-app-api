import axiosClient from './axiosClient';

export interface ThemePublicResponse {
  id: number;
  theme_type: string;
  vendor_id: number | null;
  title: string;
  description: string;
  slug: string;
  status: string;
  visibility: string;
  selection_mode: string;
  is_featured: boolean;
  version: number;
  created_at: string;
  updated_at: string;
  published_at: string | null;
  price_breakdown: any;
  is_available: boolean | null;
  image_url?: string;
  thumbnail_image_url?: string | null;
  banner_image_url?: string | null;
  og_image_url?: string | null;
  key_features?: string[];
}

export interface ThemePaginationMeta {
  total_count: number;
  current_page: number;
  page_size: number;
  total_pages: number;
}

export interface ThemePublicPaginationResponse {
  data: ThemePublicResponse[];
  meta: ThemePaginationMeta;
}

export const themePublicApi = {
  getThemes: async (params?: {
    page?: number;
    page_size?: number;
    search?: string;
  }): Promise<ThemePublicPaginationResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/public/themes/browse', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list public themes:', error);
      throw error;
    }
  },

  getTheme: async (slug: string): Promise<ThemePublicResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/public/themes/${slug}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get public theme "${slug}":`, error);
      throw error;
    }
  },
};

export default themePublicApi;
