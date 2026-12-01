import axiosClient from './axiosClient';

export interface EnquiryCreate {
  full_name: string;
  email: string;
  phone_number: string;
  company_name?: string | null;
  subject: string;
  message: string;
}

export const enquiryApi = {
  createPublicEnquiry: async (data: EnquiryCreate): Promise<any> => {
    try {
      const response = await axiosClient.post('/api/v1/public/enquiries', data);
      return response.data;
    } catch (error) {
      console.error('Failed to create public enquiry:', error);
      throw error;
    }
  }
};

export default enquiryApi;
