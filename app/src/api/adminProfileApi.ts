import axiosClient from './axiosClient';

export interface AdminProfileResponse {
  id: number;
  first_name: string | null;
  last_name: string | null;
  full_name: string;
  email: string;
  phone: string | null;
  bio: string | null;
  timezone: string;
  location: {
    city: string | null;
    country: string | null;
  } | null;
  profile_image: {
    url: string | null;
  } | null;
}

export interface AdminProfileUpdate {
  first_name?: string | null;
  last_name?: string | null;
  phone?: string | null;
  bio?: string | null;
  city?: string | null;
  country?: string | null;
  timezone?: string | null;
}

export interface ChangePasswordRequest {
  current_password: ChangePasswordRequest['current_password'];
  new_password: ChangePasswordRequest['new_password'];
  confirm_password: ChangePasswordRequest['confirm_password'];
}

export const adminProfileApi = {
  getProfile: async (): Promise<AdminProfileResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/profile');
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to get admin profile:', error);
      throw error;
    }
  },

  updateProfile: async (data: AdminProfileUpdate): Promise<AdminProfileResponse> => {
    try {
      const response = await axiosClient.put('/api/v1/admin/profile', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to update admin profile:', error);
      throw error;
    }
  },

  uploadPhoto: async (file: File): Promise<AdminProfileResponse> => {
    try {
      const formData = new FormData();
      formData.append('file', file);
      const response = await axiosClient.post('/api/v1/admin/profile/upload-photo', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to upload admin photo:', error);
      throw error;
    }
  },

  changePassword: async (data: any): Promise<any> => {
    try {
      const response = await axiosClient.post('/api/v1/auth/admin/change-password', data);
      return response.data;
    } catch (error) {
      console.error('Failed to change admin password:', error);
      throw error;
    }
  },
};

export default adminProfileApi;
