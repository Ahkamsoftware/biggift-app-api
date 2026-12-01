import axiosClient from './axiosClient';

export type EnquiryStatus = 'NEW' | 'IN_PROGRESS' | 'CLOSED';
export type EnquiryPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export interface EnquiryList {
  id: number;
  vendor_id?: number | null;
  full_name: string;
  email: string;
  subject: string;
  status: EnquiryStatus;
  priority: EnquiryPriority;
  assigned_to?: number | null;
  created_at: string;
}

export interface EnquiryReplyRead {
  id: number;
  subject: string;
  message: string;
  admin_id: number;
  created_at: string;
}

export interface EnquiryRead {
  id: number;
  vendor_id?: number | null;
  full_name: string;
  email: string;
  phone_number: string;
  company_name?: string | null;
  subject: string;
  message: string;
  status: EnquiryStatus;
  priority: EnquiryPriority;
  assigned_to?: number | null;
  created_at: string;
  updated_at: string;
  replies: EnquiryReplyRead[];
}

export interface EnquiryUpdate {
  status?: EnquiryStatus | null;
  priority?: EnquiryPriority | null;
  assigned_to?: number | null;
}

export interface ReplyCreate {
  message: string;
}

export interface ReplyRead {
  id: number;
  subject: string;
  message: string;
  admin_id: number;
  created_at: string;
}

export const enquiryAdminApi = {
  listEnquiries: async (params?: {
    status?: EnquiryStatus;
    assigned_to?: number;
    vendor_id?: number;
    offset?: number;
    limit?: number;
  }): Promise<EnquiryList[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/enquiries', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list enquiries:', error);
      throw error;
    }
  },

  getEnquiry: async (enquiryId: number): Promise<EnquiryRead> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/enquiries/${enquiryId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get enquiry ${enquiryId}:`, error);
      throw error;
    }
  },

  updateEnquiryMeta: async (enquiryId: number, data: EnquiryUpdate): Promise<EnquiryRead> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/enquiries/${enquiryId}`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update enquiry ${enquiryId}:`, error);
      throw error;
    }
  },

  replyToEnquiry: async (enquiryId: number, data: ReplyCreate): Promise<ReplyRead> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/enquiries/${enquiryId}/reply`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to reply to enquiry ${enquiryId}:`, error);
      throw error;
    }
  }
};

export default enquiryAdminApi;
