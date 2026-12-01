import axiosClient from './axiosClient';

// --- Public Blog Types ---
export interface ContentBlock {
  type: string;
  value: any;
  order: number;
}

export interface BlogPublicResponse {
  id: number;
  title: string;
  slug: string;
  step: number;
  status: string;
  created_at: string;
  updated_at: string;
  content?: {
    description?: string | null;
    content_blocks?: ContentBlock[] | null;
  } | null;
  media?: {
    desktop_banner?: string | null;
    mobile_banner?: string | null;
    thumbnail?: string | null;
  } | null;
  target?: {
    target_page?: string | null;
    redirect_url?: string | null;
  } | null;
  seo?: {
    meta_description?: string | null;
  } | null;
  schedule?: {
    is_active?: boolean;
    always_active?: boolean;
    start_date?: string | null;
    end_date?: string | null;
  } | null;
}

export interface BlogPaginationMeta {
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface BlogPublicPaginationResponse {
  data: BlogPublicResponse[];
  meta: BlogPaginationMeta;
}

export const blogPublicApi = {
  /**
   * List published blogs (public, no auth required)
   */
  getBlogs: async (params?: {
    target_page?: string;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<BlogPublicPaginationResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/public/public/blogs/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list public blogs:', error);
      throw error;
    }
  },

  /**
   * Get a single published blog by slug (public, no auth required)
   */
  getBlog: async (slug: string): Promise<BlogPublicResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/public/public/blogs/${slug}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get public blog "${slug}":`, error);
      throw error;
    }
  },
};

export default blogPublicApi;
