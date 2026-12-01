import axiosClient from './axiosClient';

const FALLBACK_IMAGE_URL = 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600';

export interface Product {
  id: number;
  name: string;
  price: number;
  category: string;
  brand: string;
  gender: string;
  stock: boolean;
  color: string;
  image: string;
  sleeveType?: string;
  sleeve?: string;
}

export interface Subcategory {
  id: number;
  name: string;
  slug: string;
  description: string;
  display_order: number;
  is_active: boolean;
  category_id: number;
  category: {
    name: string;
    slug: string;
    description: string;
    image_url: string | null;
    display_order: number;
    is_active: boolean;
  };
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string | null;
  display_order: number;
  is_active: boolean;
  subcategories: Subcategory[];
}

export const productApi = {
  getAllProducts: async (): Promise<Product[]> => {
    try {
      console.log('🌐 Making live API request to /api/v1/public/products/');
      const response = await axiosClient.get('/api/v1/public/products/');
      const items = response.data.items || [];
      return items.map((item: any) => ({
        id: item.id,
        name: item.name,
        price: Number(item.pricing?.offer_price || item.pricing?.base_price || 0),
        category: item.category?.name || 'Uncategorized',
        brand: item.brand?.name || item.subcategory?.name || 'Unknown',
        gender: item.attributes?.gender || 'Unisex',
        stock: item.attributes?.in_stock ?? true,
        color: item.attributes?.color || 'multi',
        image: item.media?.thumbnail || FALLBACK_IMAGE_URL,
        sleeveType: item.attributes?.sleeveType || item.attributes?.sleeve_type || 'N/A',
        sleeve: item.attributes?.sleeve || 'N/A'
      }));
    } catch (error) {
      console.error('❌ API Error details:', error);
      throw error;
    }
  },

getAllCategories: async (): Promise<Category[]> => {
  try {
    const response = await axiosClient.get('/api/v1/admin/categories');
    return response.data.map((item: any) => ({
      id: item.id,
      name: item.name,
      slug: item.slug,
      description: item.description,
      image_url: item.image_url,
      display_order: item.display_order,
      is_active: item.is_active,
      subcategories: item.subcategories || []
    }));
  } catch (error) {
    console.error('❌ Categories API Error:', error);
    throw error;
  }
},
  getAllSubcategories: async (): Promise<Subcategory[]> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/categories/sub/all');
      return response.data.map((item: any) => ({
        id: item.id,
        name: item.name,
        slug: item.slug,
        description: item.description,
        display_order: item.display_order,
        is_active: item.is_active,
        category_id: item.category_id,
        category: {
          name: item.category?.name,
          slug: item.category?.slug,
          description: item.category?.description,
          image_url: item.category?.image_url || null,
          display_order: item.category?.display_order,
          is_active: item.category?.is_active,
        }
      }));
    } catch (error) {
      console.error('❌ Subcategories API Error:', error);
      throw error;
    }
  },
createCategory: async (payload: {
  name: string;
  slug: string;
  description?: string;
  image_url?: string | null;
  display_order?: number;
  is_active?: boolean;
}): Promise<Category> => {
  try {
    const response = await axiosClient.post('/api/v1/admin/categories', {
      name: payload.name,
      slug: payload.slug,
      description: payload.description || '',
      image_url: payload.image_url || null,
      display_order: payload.display_order || 0,
      is_active: payload.is_active ?? true,
    });
    return response.data;
  } catch (error) {
    console.error('❌ Create Category Error:', error);
    throw error;
  }
},
createSubcategory: async (payload: {
  name: string;
  category_id: number;
  description?: string;
  display_order?: number;
  is_active?: boolean;
}): Promise<Subcategory> => {
  try {
    const slug = payload.name.trim().toLowerCase().replace(/\s+/g, '-');
    const response = await axiosClient.post('/api/v1/admin/categories/sub', {
      name: payload.name,
      slug,
      description: payload.description || '',
      display_order: payload.display_order || 0,
      is_active: payload.is_active ?? true,
      category_id: payload.category_id,
    });
    return response.data;
  } catch (error) {
    console.error('❌ Create Subcategory Error:', error);
    throw error;
  }
},
updateSubcategory: async (id: number, payload: {
  name: string;
  description?: string;
  display_order?: number;
  is_active?: boolean;
}): Promise<Subcategory> => {
  try {
    const slug = payload.name.trim().toLowerCase().replace(/\s+/g, '-');
    const response = await axiosClient.patch(`/api/v1/admin/categories/sub/${id}`, {
      ...payload,
      slug,
    });
    return response.data;
  } catch (error) {
    console.error(`❌ Update Subcategory Error:`, error);
    throw error;
  }
},
getSubcategoryById: async (id: number): Promise<Subcategory> => {
  try {
    const response = await axiosClient.get(`/api/v1/admin/categories/sub/${id}`);
    return response.data;
  } catch (error) {
    console.error(`❌ Get Subcategory Error:`, error);
    throw error;
  }
},
getCategoryById: async (id: number): Promise<Category> => {
  try {
    const response = await axiosClient.get(`/api/v1/admin/categories/${id}`);
    return response.data;
  } catch (error) {
    console.error(`❌ Get Category Error:`, error);
    throw error;
  }
},

updateCategory: async (id: number, payload: {
  name: string;
  description?: string;
  image_url?: string | null;
  display_order?: number;
  is_active?: boolean;
}): Promise<Category> => {
  try {
    const slug = payload.name.trim().toLowerCase().replace(/\s+/g, '-');
    const response = await axiosClient.patch(`/api/v1/admin/categories/${id}`, {
      ...payload,
      slug,
    });
    return response.data;
  } catch (error) {
    console.error(`❌ Update Category Error:`, error);
    throw error;
  }
},
  uploadCategoryImage: async (categoryId: number, file: File): Promise<Category> => {
    try {
      const formData = new FormData();
      formData.append('image', file);
      const response = await axiosClient.patch(
        `/api/v1/admin/categories/${categoryId}/image`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    } catch (error) {
      console.error('❌ Upload Category Image Error:', error);
      throw error;
    }
  },

  getPublicCategories: async (): Promise<any[]> => {
    try {
      const response = await axiosClient.get('/api/v1/public/products/categories');
      return response.data.data || response.data || [];
    } catch (error) {
      console.error('❌ Get Public Categories Error:', error);
      throw error;
    }
  },
};

export default productApi;