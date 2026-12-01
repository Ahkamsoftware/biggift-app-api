import axiosClient from './axiosClient';
import { UserProfile } from '../types/Profile';

const FALLBACK_AVATAR_URL = 'https://images.unsplash.com/photo-1502685104226-ee32379fefbe';

const mapProfile = (data: any): UserProfile => {
  return {
    id: data.id || 1,
    name: data.full_name || data.name || 'User',
    email: data.email_address || data.email || '',
    phone: data.phone_number || data.phone || '',
    company: data.company_name || data.company || '',
    designation: data.designation || '',
    avatar: data.profile_image_url || data.avatar || FALLBACK_AVATAR_URL,
    orders: data.orders_count || data.orders || 0,
    favorites: data.wishlist_count || data.favorites || 0,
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