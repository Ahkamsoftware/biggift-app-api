import axiosClient from './axiosClient';

export interface CaseStudyPublicResponse {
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
  client?: any;
  overview?: any;
  content?: any;
  media?: {
    desktop_banner?: string | null;
    mobile_banner?: string | null;
    thumbnail?: string | null;
  };
  seo?: any;
  highlights_list?: any[];
}

export interface CaseStudyPaginationMeta {
  total: number;
  page: number;
  page_size: number;
  pages: number;
}

export interface CaseStudyPublicPaginationResponse {
  data: CaseStudyPublicResponse[];
  meta: CaseStudyPaginationMeta;
}

export const caseStudyPublicApi = {
  getCaseStudies: async (params?: {
    industry?: string;
    is_featured?: boolean;
    page?: number;
    page_size?: number;
    search?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }): Promise<CaseStudyPublicPaginationResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/public/case-studies/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list public case studies:', error);
      throw error;
    }
  },

  getCaseStudy: async (slug: string): Promise<CaseStudyPublicResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/public/case-studies/${slug}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get public case study "${slug}":`, error);
      throw error;
    }
  },
};

export default caseStudyPublicApi;
