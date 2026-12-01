import axiosClient from './axiosClient';

export interface VendorCatalogProduct {
  id: number;
  name: string;
  sku: string;
  slug: string;
  description: string | null;
  thumbnail_url: string | null;
  is_customizable: boolean;
  base_price: string;
  offer_price: string | null;
  tax_rate: string;
  status: string;
  subcategory_id?: number;
  subcategory?: {
    id: number;
    name: string;
    slug: string;
  } | null;
}

export interface BrowseCatalogParams {
  page?: number;
  size?: number;
  search?: string;
  sort_by?: string;
  sort_desc?: boolean;
  category_id?: number;
}

export interface BrowseCatalogResponse {
  data: VendorCatalogProduct[];
  meta: {
    total_count: number;
    total_pages: number;
    current_page: number;
    page_size: number;
  };
}

export const vendorCatalogApi = {
  /**
   * GET /api/v1/vendor/catalog/browse
   * Browse published products curated specifically for the vendor.
   */
  browseCatalog: async (params?: BrowseCatalogParams): Promise<BrowseCatalogResponse> => {
    const response = await axiosClient.get('/api/v1/vendor/catalog/browse', { params });
    return response.data;
  },
};

export default vendorCatalogApi;
