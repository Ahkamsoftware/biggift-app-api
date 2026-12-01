import axiosClient from './axiosClient';

export interface Category {
  id: number;
  name: string;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  display_order: number;
  is_active: boolean;
  subcategories?: Subcategory[];
}

export interface Subcategory {
  id: number;
  category_id: number;
  name: string;
  slug: string;
  description?: string | null;
  display_order: number;
  is_active: boolean;
}

export const categoryApi = {
  // --- Category APIs ---
  getPublicCategories: async (): Promise<Category[]> => {
    try {
      const response = await axiosClient.get('/api/v1/public/products/categories');
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to fetch public categories:', error);
      throw error;
    }
  },

  getCategories: async (): Promise<Category[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/categories');
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to fetch categories:', error);
      throw error;
    }
  },

  getPublicCategories: async (): Promise<Category[]> => {
    try {
      const response = await axiosClient.get('/api/v1/public/products/categories');
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to fetch public categories:', error);
      throw error;
    }
  },

  getCategory: async (id: number): Promise<Category> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/categories/${id}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch category ${id}:`, error);
      throw error;
    }
  },

  createCategory: async (name: string, description?: string, displayOrder = 0): Promise<Category> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/categories', {
        name,
        description: description || null,
        display_order: displayOrder,
        is_active: true
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create category:', error);
      throw error;
    }
  },

  updateCategory: async (id: number, data: { name?: string; description?: string; displayOrder?: number; isActive?: boolean }): Promise<Category> => {
    try {
      const payload: any = {};
      if (data.name !== undefined) payload.name = data.name;
      if (data.description !== undefined) payload.description = data.description;
      if (data.displayOrder !== undefined) payload.display_order = data.displayOrder;
      if (data.isActive !== undefined) payload.is_active = data.isActive;

      const response = await axiosClient.patch(`/api/v1/admin/categories/${id}`, payload);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update category ${id}:`, error);
      throw error;
    }
  },

  deleteCategory: async (id: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/categories/${id}`);
    } catch (error) {
      console.error(`Failed to delete category ${id}:`, error);
      throw error;
    }
  },

  uploadCategoryImage: async (id: number, imageFile: File): Promise<Category> => {
    try {
      const formData = new FormData();
      formData.append('image', imageFile);
      const response = await axiosClient.patch(`/api/v1/admin/categories/${id}/image`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload category ${id} image:`, error);
      throw error;
    }
  },

  // --- Subcategory APIs ---
  getSubcategories: async (): Promise<Subcategory[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/categories/sub/all');
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('Failed to fetch subcategories:', error);
      throw error;
    }
  },

  getSubcategory: async (id: number): Promise<Subcategory> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/categories/sub/${id}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch subcategory ${id}:`, error);
      throw error;
    }
  },

  createSubcategory: async (categoryId: number, name: string, description?: string, displayOrder = 0): Promise<Subcategory> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/categories/sub', {
        category_id: categoryId,
        name,
        description: description || null,
        display_order: displayOrder,
        is_active: true
      });
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create subcategory:', error);
      throw error;
    }
  },

  updateSubcategory: async (id: number, data: { name?: string; description?: string; displayOrder?: number; isActive?: boolean }): Promise<Subcategory> => {
    try {
      const payload: any = {};
      if (data.name !== undefined) payload.name = data.name;
      if (data.description !== undefined) payload.description = data.description;
      if (data.displayOrder !== undefined) payload.display_order = data.displayOrder;
      if (data.isActive !== undefined) payload.is_active = data.isActive;

      const response = await axiosClient.patch(`/api/v1/admin/categories/sub/${id}`, payload);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update subcategory ${id}:`, error);
      throw error;
    }
  },

  deleteSubcategory: async (id: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/admin/categories/sub/${id}`);
    } catch (error) {
      console.error(`Failed to delete subcategory ${id}:`, error);
      throw error;
    }
  }
};

export default categoryApi;
