import axiosClient from './axiosClient';
import { Address } from '../types/Profile';

const mapAddress = (data: any): Address => {
  return {
    id: data.id,
    type: data.label === 'Office' ? 'Office' : 'Home',
    name: data.full_name,
    address: [data.line1, data.line2].filter(Boolean).join(', '),
    city: data.city,
    state: data.state,
    pincode: data.pincode,
    phone: data.phone,
    isDefault: data.is_default || false,
  };
};

const mapAddressToCreate = (address: Omit<Address, 'id'>): any => {
  return {
    label: address.type,
    full_name: address.name,
    phone: address.phone,
    line1: address.address,
    line2: null,
    city: address.city,
    state: address.state,
    pincode: address.pincode,
    country: 'India',
    is_default: address.isDefault,
  };
};

const mapAddressToUpdate = (address: Partial<Address>): any => {
  const result: any = {};
  if (address.type) result.label = address.type;
  if (address.name) result.full_name = address.name;
  if (address.phone) result.phone = address.phone;
  if (address.address) result.line1 = address.address;
  if (address.city) result.city = address.city;
  if (address.state) result.state = address.state;
  if (address.pincode) result.pincode = address.pincode;
  if (address.isDefault !== undefined) result.is_default = address.isDefault;
  return result;
};

export const addressApi = {
  getAddresses: async (): Promise<Address[]> => {
    try {
      const response = await axiosClient.get('/api/v1/customer/profile/me/addresses');
      const list = response.data.data || response.data || [];
      return list.map(mapAddress);
    } catch (error) {
      console.error('Failed to get addresses:', error);
      throw error;
    }
  },
  
  addAddress: async (address: Omit<Address, 'id'>): Promise<Address> => {
    try {
      const payload = mapAddressToCreate(address);
      const response = await axiosClient.post('/api/v1/customer/profile/me/addresses', payload);
      const data = response.data.data || response.data;
      return mapAddress(data);
    } catch (error) {
      console.error('Failed to add address:', error);
      throw error;
    }
  },
  
  updateAddress: async (id: number, address: Partial<Address>): Promise<Address> => {
    try {
      const payload = mapAddressToUpdate(address);
      const response = await axiosClient.patch(`/api/v1/customer/profile/me/addresses/${id}`, payload);
      const data = response.data.data || response.data;
      return mapAddress(data);
    } catch (error) {
      console.error('Failed to update address:', error);
      throw error;
    }
  },
  
  deleteAddress: async (id: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/customer/profile/me/addresses/${id}`);
    } catch (error) {
      console.error('Failed to delete address:', error);
      throw error;
    }
  },
};