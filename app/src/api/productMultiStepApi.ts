import axiosClient from './axiosClient';

// --- Interfaces for Step 1 ---
export interface Step1ProductCreate {
  product_name: string;
  category_id: number;
  subcategory_id: number;
  brand?: string | null;
  base_price: number | string;
  compare_price?: number | string | null;
  gst_percentage?: number | string;
  stock: number;
  selected_option_value_ids: number[];
  product_visibility?: string; // 'PUBLIC' | 'VENDOR'
  vendor_ids?: number[];
}

export interface Step1ProductResponse {
  id: number;
  product_name: string;
  slug: string;
  category_id: number;
  subcategory_id: number;
  brand: string | null;
  base_price: string;
  compare_price: string | null;
  gst_percentage: string;
  stock: number;
  status: string;
  current_step: number;
  created_by_admin_id: number | null;
  variants_count: number;
  product_visibility: string;
  curated_vendors_count: number;
  created_at: string;
}

// --- Interfaces for Step 2 ---
export interface Step2ProductUpdate {
  full_description: string;
  short_description?: string | null;
  meta_title?: string | null;
  meta_description?: string | null;
  specifications?: Record<string, string> | null;
}

export interface Step2ProductResponse {
  id: number;
  product_name: string;
  short_description: string | null;
  full_description: string;
  meta_title: string | null;
  meta_description: string | null;
  specifications: Record<string, string>;
  status: string;
  current_step: number;
}

// --- Interfaces for Step 3 ---
export interface ImageUploadResponse {
  id: number;
  image_url: string;
  thumbnail_url: string;
  display_order: number;
  is_primary: boolean;
  file_size: number;
  width: number;
  height: number;
  color_option_value_id?: number | null;
}

export interface Step3ProductResponse {
  id: number;
  product_name: string;
  images: ImageUploadResponse[];
  primary_image_url?: string | null;
  status: string;
  current_step: number;
}

export interface ImageDeleteResponse {
  message: string;
  deleted_image_id: number;
  new_primary_image_id?: number | null;
  remaining_images_count: number;
}

// --- Interfaces for Step 4 Customization ---
/** Optional data the storefront mockup uses to warp artwork onto the photo */
export interface MockupAreaFields {
  corners?: number[][] | null;
  surface?: 'flat' | 'cylinder' | 'fabric' | null;
  curvature?: number | null;
  print_method?: 'print' | 'embroidery' | 'engrave' | 'emboss' | null;
}

export interface ProductBrandingAreaCreate extends MockupAreaFields {
  name: string;
  reference_image_id: number;
  x_coordinate: number;
  y_coordinate: number;
  width: number;
  height: number;
  customization_price: number | string;
}

export interface Step4CustomizationRequest {
  is_customizable: boolean;
  branding_areas?: ProductBrandingAreaCreate[];
}

export interface ProductBrandingAreaResponse extends MockupAreaFields {
  id: number;
  name: string;
  reference_image_id: number;
  x_coordinate: number;
  y_coordinate: number;
  width: number;
  height: number;
  customization_price: string;
  created_at: string;
}

export interface Step4CustomizationResponse {
  id: number;
  product_name: string;
  is_customizable: boolean;
  branding_areas: ProductBrandingAreaResponse[];
  status: string;
  current_step: number;
  message: string;
}

export interface ProductBrandingAreaDetailResponse extends MockupAreaFields {
  id: number;
  name: string;
  reference_image: {
    id: number;
    image_url: string;
  };
  x_coordinate: number;
  y_coordinate: number;
  width: number;
  height: number;
  customization_price: string;
}

export interface Step4CustomizationGetResponse {
  product_id: number;
  product_name: string;
  is_customizable: boolean;
  branding_areas: ProductBrandingAreaDetailResponse[];
}

export interface DeleteCustomizationResponse {
  success: boolean;
  deleted_areas_count: number;
  product_id: number;
  has_customization: boolean;
  message: string;
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

// --- Interfaces for Validation & Publish ---
export interface PublishValidationResponse {
  is_valid: boolean;
  errors?: ValidationError[];
  warnings?: string[];
}

export interface ProductPublishResponse {
  id: number;
  product_name: string;
  slug: string;
  status: string;
  published_at: string;
  message: string;
}

export interface BrandingAreaResponse {
  id: number;
  area_name: string;
  max_width: string | null;
  max_height: string | null;
  notes: string | null;
}

export interface VariantSummary {
  id: number;
  sku: string;
  combination_name: string;
  price: string;
  stock: number;
  is_available: boolean;
}

// --- Complete Product Response ---
export interface CompleteProductResponse {
  id: number;
  created_by_admin_id: number | null;
  product_name: string;
  slug: string;
  category_id: number;
  subcategory_id: number;
  brand: string | null;
  base_price: string;
  compare_price: string | null;
  gst_percentage: string;
  stock: number;
  product_visibility: string;
  vendor_ids: number[];
  short_description: string | null;
  full_description: string | null;
  meta_title: string | null;
  meta_description: string | null;
  specifications: Record<string, string>;
  images: ImageUploadResponse[];
  primary_image_url: string | null;
  branding_areas: BrandingAreaResponse[];
  variants: VariantSummary[];
  status: string;
  current_step: number;
  created_at: string;
  updated_at: string;
}

export interface Step4ValidationResponse {
  is_valid: boolean;
  errors: ValidationError[];
  product_id: number;
  customization_enabled: boolean;
  areas_count: number;
}

export interface DeleteBrandAreaResponse {
  success: boolean;
  deleted_area_id: number;
  deleted_area_name: string;
  product_id: number;
  remaining_areas_count: number;
  auto_disabled_customization: boolean;
  message: string;
}

export interface PaginatedAdminProductsResponse {
  data: CompleteProductResponse[];
  meta: {
    total: number;
    page: number;
    page_size: number;
    pages: number;
  };
}

export const productMultiStepApi = {
  // --- Step 1: Create Product Draft with Basic Details ---
  createStep1: async (data: Step1ProductCreate): Promise<Step1ProductResponse> => {
    try {
      const response = await axiosClient.post('/api/v1/admin/products/multi-step/step-1', data);
      return response.data.data || response.data;
    } catch (error) {
      console.error('Failed to create Step 1 product draft:', error);
      throw error;
    }
  },

  // --- Step 1: Update Product Draft with Basic Details ---
  updateStep1: async (productId: number, data: Step1ProductCreate): Promise<Step1ProductResponse> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/products/multi-step/${productId}/step-1`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update Step 1 product draft for ID ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 2: Update Product Description & SEO ---
  updateStep2: async (productId: number, data: Step2ProductUpdate): Promise<Step2ProductResponse> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/products/multi-step/${productId}/step-2`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to update Step 2 for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 3: Upload Product Image ---
  uploadStep3Image: async (
    productId: number,
    imageFile: File,
    colorOptionValueId?: number | null,
    isPrimary = false
  ): Promise<ImageUploadResponse> => {
    try {
      const formData = new FormData();
      formData.append('file', imageFile);

      const params: any = {};
      if (colorOptionValueId !== undefined && colorOptionValueId !== null) {
        params.color_option_value_id = colorOptionValueId;
      }
      if (isPrimary !== undefined) {
        params.is_primary = isPrimary;
      }

      const response = await axiosClient.post(
        `/api/v1/admin/products/multi-step/${productId}/step-3/images`,
        formData,
        {
          params,
          headers: { 'Content-Type': 'multipart/form-data' }
        }
      );
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to upload image for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 3: Get Product Images ---
  getStep3Images: async (productId: number): Promise<Step3ProductResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/products/multi-step/${productId}/step-3`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get Step 3 images for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 3: Delete Product Image ---
  deleteStep3Image: async (productId: number, imageId: number): Promise<ImageDeleteResponse> => {
    try {
      const response = await axiosClient.delete(
        `/api/v1/admin/products/multi-step/${productId}/step-3/images/${imageId}`
      );
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to delete image ${imageId} for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 4: Get Product Customization Settings ---
  getStep4Customization: async (productId: number): Promise<Step4CustomizationGetResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/products/multi-step/${productId}/step-4/customization`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to get Step 4 customization for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 4: Configure Product Customization ---
  configureStep4Customization: async (productId: number, data: Step4CustomizationRequest): Promise<Step4CustomizationResponse> => {
    try {
      const response = await axiosClient.patch(`/api/v1/admin/products/multi-step/${productId}/step-4/customization`, data);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to configure Step 4 customization for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 4: Delete Entire Customization ---
  deleteStep4Customization: async (productId: number): Promise<DeleteCustomizationResponse> => {
    try {
      const response = await axiosClient.delete(`/api/v1/admin/products/multi-step/${productId}/step-4/customization`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to delete Step 4 customization for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 4: Validate Customization Configuration ---
  validateStep4Customization: async (productId: number): Promise<Step4ValidationResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/products/multi-step/${productId}/step-4/customization/validate`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to validate customization for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 4: Delete Specific Branding Area ---
  deleteStep4BrandingArea: async (productId: number, areaId: number): Promise<DeleteBrandAreaResponse> => {
    try {
      const response = await axiosClient.delete(`/api/v1/admin/products/multi-step/${productId}/step-4/customization/areas/${areaId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to delete branding area ${areaId} for product ${productId}:`, error);
      throw error;
    }
  },

  // --- Step 4: Validate Product for Publishing ---
  validateProduct: async (productId: number): Promise<PublishValidationResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/products/multi-step/${productId}/step-4/validate`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to validate product ${productId} for publishing:`, error);
      throw error;
    }
  },

  // --- Step 4: Publish Product ---
  publishProduct: async (productId: number): Promise<ProductPublishResponse> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/products/multi-step/${productId}/step-4/publish`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to publish product ${productId}:`, error);
      throw error;
    }
  },

  // --- Unpublish Product ---
  unpublishProduct: async (productId: number): Promise<any> => {
    try {
      const response = await axiosClient.post(`/api/v1/admin/products/multi-step/${productId}/unpublish`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to unpublish product ${productId}:`, error);
      throw error;
    }
  },

  // --- Get Complete Product Details ---
  getCompleteProduct: async (productId: number): Promise<CompleteProductResponse> => {
    try {
      const response = await axiosClient.get(`/api/v1/admin/products/multi-step/${productId}/complete`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to fetch complete product details for ${productId}:`, error);
      throw error;
    }
  },

  // --- List Admin Products with Filters ---
  listAdminProducts: async (params?: {
    status?: string;
    visibility?: 'PUBLIC' | 'VENDOR';
    vendor_id?: number;
    page?: number;
    page_size?: number;
    search?: string;
  }): Promise<PaginatedAdminProductsResponse> => {
    try {
      const response = await axiosClient.get('/api/v1/admin/products/', { params });
      return response.data;
    } catch (error) {
      console.error('Failed to list admin products:', error);
      throw error;
    }
  },

  // --- Delete (archive) Product ---
  deleteProduct: async (productId: number): Promise<{ message: string }> => {
    try {
      const response = await axiosClient.delete(`/api/v1/admin/products/${productId}`);
      return response.data.data || response.data;
    } catch (error) {
      console.error(`Failed to delete product ${productId}:`, error);
      throw error;
    }
  }
};

export default productMultiStepApi;
