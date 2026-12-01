import axiosClient from './axiosClient';

export interface CataloguePublicResponse {
  id: number;
  title: string;
  slug: string;
  description: string | null;
  product_count: number;
  price_range: string | null;
  pages: number;
  status: string;
  is_featured: boolean;
  meta_description: string | null;
  published_at: string | null;
  category_id: number;
  file_url: string | null;
  thumbnail_url: string | null;
  created_at: string;
  updated_at: string;
  category: {
    id: number;
    name: string;
  } | null;
  themes: Array<{
    id: number;
    title: string;
    slug: string;
    thumbnail_image_url?: string | null;
  }>;
}

export interface CataloguePaginationMeta {
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface CataloguePublicPaginationResponse {
  data: CataloguePublicResponse[];
  meta: CataloguePaginationMeta;
}

export const cataloguePublicApi = {
  getCatalogues: async (params?: {
    category_id?: number;
    is_featured?: boolean;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<CataloguePublicPaginationResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/public/catalogues/browse', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list public catalogues:', error);
      throw error;
    }
  },

  getCatalogue: async (slug: string): Promise<CataloguePublicResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/public/catalogues/${slug}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get public catalogue "${slug}":`, error);
      throw error;
    }
  },

  getCategories: async (): Promise<Array<{ id: number; name: string }>> => {
    try {
      const response = await axiosClient.get('/api/v1/public/products/categories');
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to get categories:', error);
      return [];
    }
  },
};

export default cataloguePublicApi;
