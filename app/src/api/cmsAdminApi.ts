import axiosClient from './axiosClient';

// --- Blogs Types ---
export interface BlogResponse {
  id: number;
  title: string;
  slug: string;
  step: number;
  status: string;
  created_at: string;
  updated_at: string;
  content?: Record<string, any> | null;
  media?: {
    desktop_image_url?: string | null;
    mobile_image_url?: string | null;
    thumbnail_image_url?: string | null;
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

export interface BlogPaginationResponse {
  data: BlogResponse[];
  meta: {
    total: number;
    page: number;
    page_size: number;
    pages: number;
  };
}

export interface ContentBlockFull {
  type: string;
  value: any;
  order: number;
}

export interface BlogCreateStep1 {
  title: string;
  target_page: string;
  description?: string | null;
  meta_description?: string | null;
  redirect_url?: string | null;
  content_blocks?: ContentBlockFull[] | null;
}

export interface BlogUpdateStep1 {
  title?: string | null;
  target_page?: string | null;
  description?: string | null;
  meta_description?: string | null;
  redirect_url?: string | null;
  content_blocks?: ContentBlockFull[] | null;
}

export interface BlogUpdateStep3 {
  is_active?: boolean;
  always_active?: boolean;
  start_date?: string | null;
  end_date?: string | null;
}

// --- Case Study Types ---
export interface CaseStudyResponse {
  id: number;
  title: string;
  slug: string;
  status: string;
  client_name: string;
  industry: string;
  employee_count: number | null;
  position: string | null;
  author_name: string | null;
  duration: string | null;
  budget: number | null;
  published_at: string | null;
  is_featured: boolean;
  challenge: string;
  solution: string;
  result: string;
  implementation_process: string | null;
  implementation_details: string | null;
  desktop_banner_url: string | null;
  mobile_banner_url: string | null;
  thumbnail_url: string | null;
  meta_description: string | null;
  highlights: string[];
}

export interface CaseStudyPaginationResponse {
  data: CaseStudyResponse[];
  meta: {
    total: number;
    page: number;
    page_size: number;
    pages: number;
  };
}

export interface CaseStudyCreate {
  title: string;
  slug?: string | null;
  status?: string;
  is_featured?: boolean;
  client_name: string;
  industry: string;
  employee_count?: number | null;
  position?: string | null;
  author_name?: string | null;
  duration?: string | null;
  budget?: number | null;
  published_at?: string | null;
  challenge: string;
  solution: string;
  result: string;
  implementation_process?: string | null;
  implementation_details?: string | null;
  highlights?: string[] | string;
  meta_description?: string | null;
}

export interface CaseStudyUpdate {
  title?: string;
  slug?: string | null;
  status?: string;
  is_featured?: boolean;
  client_name?: string;
  industry?: string;
  employee_count?: number | null;
  position?: string | null;
  author_name?: string | null;
  duration?: string | null;
  budget?: number | null;
  published_at?: string | null;
  challenge?: string;
  solution?: string;
  result?: string;
  implementation_process?: string | null;
  implementation_details?: string | null;
  highlights?: string[] | string;
  meta_description?: string | null;
}

// --- Catalogue Types ---
export interface CatalogueResponse {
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
    name: string;
  }>;
}

export interface CataloguePaginationResponse {
  data: CatalogueResponse[];
  meta: {
    total: number;
    page: number;
    page_size: number;
    pages: number;
  };
}

export interface CatalogueCreate {
  title: string;
  slug: string;
  description?: string | null;
  product_count?: number;
  price_range?: string | null;
  pages?: number;
  status?: string;
  is_featured?: boolean;
  meta_description?: string | null;
  published_at?: string | null;
  category_id: number;
  theme_ids?: number[];
}

export interface CatalogueUpdate {
  title?: string;
  slug?: string;
  description?: string | null;
  product_count?: number;
  price_range?: string | null;
  pages?: number;
  status?: string;
  is_featured?: boolean;
  meta_description?: string | null;
  published_at?: string | null;
  category_id?: number;
  theme_ids?: number[];
}

// --- CMS Leads Types ---
export interface CMSLeadResponse {
  id: number;
  source: string;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  designation: string | null;
  message: string | null;
  status: string;
  lead_score: number;
  created_at: string;
  updated_at: string;
}

export interface CMSLeadPaginationResponse {
  items: CMSLeadResponse[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export const cmsAdminApi = {
  // --- Blogs Admin APIs ---
  getBlogs: async (params?: {
    target_page?: string;
    status_filter?: string;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<BlogPaginationResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/blogs/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list blogs:', error);
      throw error;
    }
  },

  getBlog: async (id: number): Promise<BlogResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/blogs/${id}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get blog ${id}:`, error);
      throw error;
    }
  },

  createBlogStep1: async (data: BlogCreateStep1): Promise<BlogResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/blogs/step-1', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create blog step-1:', error);
      throw error;
    }
  },

  updateBlogStep1: async (id: number, data: BlogUpdateStep1): Promise<BlogResponse> => {
    try {
      const response = await axiosClient.put(`/api/v1/admin/blogs/${id}/step-1`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update blog step-1 for ${id}:`, error);
      throw error;
    }
  },

  updateBlogStep2: async (
    id: number,
    desktopImage?: File | null,
    mobileImage?: File | null,
    thumbnailImage?: File | null
  ): Promise<BlogResponse> => {
    try {
      const formData = new FormData();
      if (desktopImage) {
        formData.append('desktop_image', desktopImage);
      }
      if (mobileImage) {
        formData.append('mobile_image', mobileImage);
      }
      if (thumbnailImage) {
        formData.append('thumbnail_image', thumbnailImage);
      }
      const response = await axiosClient.put(`/api/v1/admin/blogs/${id}/step-2`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload blog images for ${id}:`, error);
      throw error;
    }
  },

  updateBlogStep3: async (id: number, data: BlogUpdateStep3): Promise<BlogResponse> => {
    try {
      const response = await axiosClient.put(`/api/v1/admin/blogs/${id}/step-3`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to complete blog step-3 for ${id}:`, error);
      throw error;
    }
  },

  deleteBlog: async (id: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/blogs/${id}`);
    } catch (error) {
      console.error(`Failed to delete blog ${id}:`, error);
      throw error;
    }
  },

  bulkDeleteBlogs: async (ids: number[]): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/blogs/bulk`, { data: { ids } });
    } catch (error) {
      console.error(`Failed to bulk delete blogs:`, error);
      throw error;
    }
  },

  bulkUpdateBlogStatus: async (ids: number[], is_active: boolean): Promise<void> => {
    try {
      await axiosClient.patch(`/api/v1/admin/blogs/bulk-status`, { ids, is_active });
    } catch (error) {
      console.error(`Failed to bulk update blog status:`, error);
      throw error;
    }
  },

  // --- Case Studies Admin APIs ---
  getCaseStudies: async (params?: {
    industry?: string;
    is_featured?: boolean;
    status_filter?: string;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<CaseStudyPaginationResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/admin/case-studies/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list case studies:', error);
      throw error;
    }
  },

  getCaseStudy: async (id: number): Promise<CaseStudyResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/admin/case-studies/${id}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get case study ${id}:`, error);
      throw error;
    }
  },

  createCaseStudy: async (data: CaseStudyCreate): Promise<CaseStudyResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/admin/case-studies/', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create case study:', error);
      throw error;
    }
  },

  updateCaseStudy: async (id: number, data: CaseStudyUpdate): Promise<CaseStudyResponse> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/admin/case-studies/${id}`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update case study ${id}:`, error);
      throw error;
    }
  },



  uploadCaseStudyMedia: async (
    id: number,
    desktopBanner?: File | null,
    mobileBanner?: File | null,
    thumbnail?: File | null
  ): Promise<CaseStudyResponse> => {
    try {
      const formData = new FormData();
      if (desktopBanner) {
        formData.append('desktop_banner', desktopBanner);
      }
      if (mobileBanner) {
        formData.append('mobile_banner', mobileBanner);
      }
      if (thumbnail) {
        formData.append('thumbnail', thumbnail);
      }
      const response = await axiosClient.post(`/api/v1/admin/admin/case-studies/${id}/upload-media`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload media for case study ${id}:`, error);
      throw error;
    }
  },

  deleteCaseStudy: async (id: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/admin/case-studies/${id}`);
    } catch (error) {
      console.error(`Failed to delete case study ${id}:`, error);
      throw error;
    }
  },

  bulkDeleteCaseStudies: async (ids: number[]): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/admin/case-studies/bulk`, { data: { ids } });
    } catch (error) {
      console.error(`Failed to bulk delete case studies:`, error);
      throw error;
    }
  },

  bulkUpdateCaseStudyStatus: async (ids: number[], status: string): Promise<void> => {
    try {
      await axiosClient.patch(`/api/v1/admin/admin/case-studies/bulk-status`, { ids, status });
    } catch (error) {
      console.error(`Failed to bulk update case study status:`, error);
      throw error;
    }
  },

  // --- Catalogues Admin APIs ---
  getCatalogues: async (params?: {
    category_id?: number;
    is_featured?: boolean;
    status?: string;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<CataloguePaginationResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/catalogue/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list catalogues:', error);
      throw error;
    }
  },

  getCatalogueCategories: async (): Promise<any[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/catalogue/categories');
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to fetch catalogue categories:', error);
      return [];
    }
  },

  createCatalogueCategory: async (name: string): Promise<any> => {
    try {
      const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '');
      const response = await axiosClient.post('/api/v1/admin/catalogue/categories', { name, slug });
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create catalogue category:', error);
      throw error;
    }
  },

  createCatalogue: async (data: CatalogueCreate): Promise<CatalogueResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/catalogue/', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create catalogue:', error);
      throw error;
    }
  },

  updateCatalogue: async (id: number, data: CatalogueUpdate): Promise<CatalogueResponse> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/catalogue/${id}`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update catalogue ${id}:`, error);
      throw error;
    }
  },



  uploadCataloguePdf: async (id: number, file: File): Promise<CatalogueResponse> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await axiosClient.post(`/api/v1/admin/catalogue/${id}/upload-pdf`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload pdf for catalogue ${id}:`, error);
      throw error;
    }
  },

  uploadCatalogueThumbnail: async (id: number, file: File): Promise<CatalogueResponse> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await axiosClient.post(`/api/v1/admin/catalogue/${id}/upload-thumbnail`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload thumbnail for catalogue ${id}:`, error);
      throw error;
    }
  },

  deleteCatalogue: async (id: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/catalogue/${id}`);
    } catch (error) {
      console.error(`Failed to delete catalogue ${id}:`, error);
      throw error;
    }
  },

  bulkDeleteCatalogues: async (ids: number[]): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/catalogue/bulk`, { data: { ids } });
    } catch (error) {
      console.error(`Failed to bulk delete catalogues:`, error);
      throw error;
    }
  },

  bulkUpdateCatalogueStatus: async (ids: number[], status: string): Promise<void> => {
    try {
      await axiosClient.patch(`/api/v1/admin/catalogue/bulk-status`, { ids, status });
    } catch (error) {
      console.error(`Failed to bulk update catalogue status:`, error);
      throw error;
    }
  },

  // --- CMS Leads Admin APIs ---
  getLeads: async (params?: {
    status?: string;
    source?: string;
    assigned_to?: number;
    limit?: number;
    offset?: number;
  }): Promise<any> => {
    try {
      // Endpoint is /api/v1/admin/leads/
      const response = await axiosClient.get('/api/v1/admin/leads/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list CMS leads:', error);
      throw error;
    }
  },
};

export default cmsAdminApi;
