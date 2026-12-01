import axiosClient from './axiosClient';

export interface ProductOptionValue {
  id: number;
  option_id: number;
  value: string;
  display_order: number;
}

export interface ProductOption {
  id: number;
  name: string;
  display_order: number;
  values?: ProductOptionValue[];
}

export interface SubcategoryOption {
  id: number;
  subcategory_id: number;
  option_id: number;
  is_required: boolean;
  display_order: number;
  option: ProductOption;
}

export const optionApi = {
  // --- Option APIs ---
  getOptions: async (): Promise<ProductOption[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/products/options');
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to fetch options:', error);
      throw error;
    }
  },

  getOption: async (id: number): Promise<ProductOption> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/products/options/${id}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch option ${id}:`, error);
      throw error;
    }
  },

  createOption: async (name: string, displayOrder = 0): Promise<ProductOption> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/products/options', {
        name,
        display_order: displayOrder
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create option:', error);
      throw error;
    }
  },

  deleteOption: async (id: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/products/options/${id}`);
    } catch (error) {
      console.error(`Failed to delete option ${id}:`, error);
      throw error;
    }
  },

  // --- Option Value APIs ---
  getOptionValues: async (optionId: number): Promise<ProductOptionValue[]> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/products/options/${optionId}/values`);
      return response.data.data || response.data || [];
    } catch (error) {
      console.error(`Failed to fetch values for option ${optionId}:`, error);
      throw error;
    }
  },

  createOptionValue: async (optionId: number, value: string, displayOrder = 0): Promise<ProductOptionValue> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/products/options/${optionId}/values`, {
        value,
        display_order: displayOrder
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to create option value for option ${optionId}:`, error);
      throw error;
    }
  },

  createOptionValuesBulk: async (optionId: number, values: string[]): Promise<ProductOptionValue[]> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/products/options/${optionId}/values/bulk`, {
        values
      });
      return response.data.data || response.data || [];
    } catch (error) {
      console.error(`Failed to bulk add option values for option ${optionId}:`, error);
      throw error;
    }
  },

  deleteOptionValue: async (valueId: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/products/options/values/${valueId}`);
    } catch (error) {
      console.error(`Failed to delete option value ${valueId}:`, error);
      throw error;
    }
  },

  // --- Subcategory Attachment APIs ---
  attachOptionToSubcategory: async (subcategoryId: number, optionId: number, isRequired = true, displayOrder = 0): Promise<SubcategoryOption> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/products/options/subcategories/${subcategoryId}/attach`, {
        option_id: optionId,
        is_required: isRequired,
        display_order: displayOrder
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to attach option ${optionId} to subcategory ${subcategoryId}:`, error);
      throw error;
    }
  },

  detachOptionFromSubcategory: async (subcategoryId: number, optionId: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/products/options/subcategories/${subcategoryId}/options/${optionId}`);
    } catch (error) {
      console.error(`Failed to detach option ${optionId} from subcategory ${subcategoryId}:`, error);
      throw error;
    }
  },

  getSubcategoryOptions: async (subcategoryId: number): Promise<SubcategoryOption[]> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/products/options/subcategories/${subcategoryId}/admin-view`);
      return response.data.data || response.data || [];
    } catch (error) {
      console.error(`Failed to fetch options for subcategory ${subcategoryId}:`, error);
      throw error;
    }
  }
};

export default optionApi;
