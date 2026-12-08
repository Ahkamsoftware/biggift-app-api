import axiosClient from './axiosClient';
import { UserProfile } from '../types/Profile';

const mapProfile = (data: any): UserProfile => {
  return {
    id: data.id || 1,
    name: data.full_name || data.name || 'User',
    email: data.email_address || data.email || '',
    phone: data.phone_number || data.phone || '',
    company: data.company_name || data.company || '',
    // Employees have a job_title instead of a designation
    designation: data.designation || data.job_title || '',
    // No uploaded photo → empty, so the UI shows the user's initials instead of a stock photo
    avatar: data.profile_image_url || data.avatar || '',
    orders: data.orders_count || data.orders || 0,
    favorites: data.wishlist_count || data.favorites || 0,
    employeeId: data.employee_id || undefined,
    department: data.department || undefined,
    workLocation: data.work_location || undefined,
    walletBalance: data.current_balance != null ? Number(data.current_balance) : undefined,
  };
};

export const profileApi = {
  getProfile: async (): Promise<UserProfile> => {
    try {
      const response = await axiosClient.get('/api/v1/customer/profile/me');
      // If backend returns StandardResponse wrapper, extract data
      const rawData = response.data.data || response.data;
      return mapProfile(rawData);
    } catch (error) {
      console.error('Failed to get profile:', error);
      throw error;
    }
  },
  
  updateProfile: async (profile: Partial<UserProfile>): Promise<UserProfile> => {
    try {
      const payload: any = {};
      if (profile.name) payload.full_name = profile.name;
      if (profile.phone) payload.phone_number = profile.phone;
      if (profile.designation) payload.designation = profile.designation;

      const response = await axiosClient.put('/api/v1/customer/profile/me', payload);
      const rawData = response.data.data || response.data;
      return mapProfile(rawData);
    } catch (error) {
      console.error('Failed to update profile:', error);
      throw error;
    }
  },
};