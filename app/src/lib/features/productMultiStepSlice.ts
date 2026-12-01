import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import {
  productMultiStepApi,
  Step1ProductCreate,
  Step1ProductResponse,
  Step2ProductUpdate,
  Step2ProductResponse,
  ImageUploadResponse,
  Step3ProductResponse,
  ImageDeleteResponse,
  Step4CustomizationRequest,
  Step4CustomizationResponse,
  Step4CustomizationGetResponse,
  DeleteCustomizationResponse,
  Step4ValidationResponse,
  DeleteBrandAreaResponse,
  PublishValidationResponse,
  ProductPublishResponse,
  CompleteProductResponse,
  ValidationError
} from '@/api/productMultiStepApi';

// Define the state schema
export interface ProductMultiStepState {
  currentDraft: CompleteProductResponse | null;
  step1Result: Step1ProductResponse | null;
  step2Result: Step2ProductResponse | null;
  step3Images: Step3ProductResponse | null;
  step4Customization: Step4CustomizationGetResponse | null;
  step4ValidationResult: Step4ValidationResponse | null;
  publishValidationResult: PublishValidationResponse | null;
  publishResult: ProductPublishResponse | null;
  loading: boolean;
  error: string | null;
  validationErrors: ValidationError[];
}

const initialState: ProductMultiStepState = {
  currentDraft: null,
  step1Result: null,
  step2Result: null,
  step3Images: null,
  step4Customization: null,
  step4ValidationResult: null,
  publishValidationResult: null,
  publishResult: null,
  loading: false,
  error: null,
  validationErrors: []
};

// Async Thunks
export const createStep1Draft = createAsyncThunk(
  'productMultiStep/createStep1Draft',
  async (data: Step1ProductCreate, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.createStep1(data);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to create product basic details';
      return rejectWithValue(errorMsg);
    }
  }
);

export const updateStep2Details = createAsyncThunk(
  'productMultiStep/updateStep2Details',
  async ({ productId, data }: { productId: number; data: Step2ProductUpdate }, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.updateStep2(productId, data);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to update description & SEO';
      return rejectWithValue(errorMsg);
    }
  }
);

export const uploadStep3ProductImage = createAsyncThunk(
  'productMultiStep/uploadStep3ProductImage',
  async (
    {
      productId,
      imageFile,
      colorOptionValueId,
      isPrimary
    }: {
      productId: number;
      imageFile: File;
      colorOptionValueId?: number | null;
      isPrimary?: boolean;
    },
    { rejectWithValue }
  ) => {
    try {
      const response = await productMultiStepApi.uploadStep3Image(
        productId,
        imageFile,
        colorOptionValueId,
        isPrimary
      );
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to upload product image';
      return rejectWithValue(errorMsg);
    }
  }
);

export const fetchStep3Images = createAsyncThunk(
  'productMultiStep/fetchStep3Images',
  async (productId: number, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.getStep3Images(productId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to fetch product images';
      return rejectWithValue(errorMsg);
    }
  }
);

export const deleteStep3ProductImage = createAsyncThunk(
  'productMultiStep/deleteStep3ProductImage',
  async ({ productId, imageId }: { productId: number; imageId: number }, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.deleteStep3Image(productId, imageId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to delete product image';
      return rejectWithValue(errorMsg);
    }
  }
);

export const fetchStep4Customization = createAsyncThunk(
  'productMultiStep/fetchStep4Customization',
  async (productId: number, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.getStep4Customization(productId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to fetch customization settings';
      return rejectWithValue(errorMsg);
    }
  }
);

export const configureStep4Customization = createAsyncThunk(
  'productMultiStep/configureStep4Customization',
  async ({ productId, data }: { productId: number; data: Step4CustomizationRequest }, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.configureStep4Customization(productId, data);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to configure customization';
      return rejectWithValue(errorMsg);
    }
  }
);

export const deleteStep4Customization = createAsyncThunk(
  'productMultiStep/deleteStep4Customization',
  async (productId: number, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.deleteStep4Customization(productId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to delete customization';
      return rejectWithValue(errorMsg);
    }
  }
);

export const validateStep4Customization = createAsyncThunk(
  'productMultiStep/validateStep4Customization',
  async (productId: number, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.validateStep4Customization(productId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to validate customization settings';
      return rejectWithValue(errorMsg);
    }
  }
);

export const deleteStep4BrandingArea = createAsyncThunk(
  'productMultiStep/deleteStep4BrandingArea',
  async ({ productId, areaId }: { productId: number; areaId: number }, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.deleteStep4BrandingArea(productId, areaId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to delete branding area';
      return rejectWithValue(errorMsg);
    }
  }
);

export const validateProductForPublishing = createAsyncThunk(
  'productMultiStep/validateProductForPublishing',
  async (productId: number, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.validateProduct(productId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to validate product';
      return rejectWithValue(errorMsg);
    }
  }
);

export const publishProductDraft = createAsyncThunk(
  'productMultiStep/publishProductDraft',
  async (productId: number, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.publishProduct(productId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to publish product';
      return rejectWithValue(errorMsg);
    }
  }
);

export const fetchCompleteProduct = createAsyncThunk(
  'productMultiStep/fetchCompleteProduct',
  async (productId: number, { rejectWithValue }) => {
    try {
      const response = await productMultiStepApi.getCompleteProduct(productId);
      return response;
    } catch (err: any) {
      const errorMsg = err.response?.data?.detail || err.message || 'Failed to fetch complete product details';
      return rejectWithValue(errorMsg);
    }
  }
);

// Create Slice
const productMultiStepSlice = createSlice({
  name: 'productMultiStep',
  initialState,
  reducers: {
    clearMultiStepState: (state) => {
      state.currentDraft = null;
      state.step1Result = null;
      state.step2Result = null;
      state.step3Images = null;
      state.step4Customization = null;
      state.step4ValidationResult = null;
      state.publishValidationResult = null;
      state.publishResult = null;
      state.loading = false;
      state.error = null;
      state.validationErrors = [];
    },
    clearError: (state) => {
      state.error = null;
      state.validationErrors = [];
    }
  },
  extraReducers: (builder) => {
    builder
      // General loading/error handlers for basic draft actions (Step 1)
      .addCase(createStep1Draft.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createStep1Draft.fulfilled, (state, action: PayloadAction<Step1ProductResponse>) => {
        state.loading = false;
        state.step1Result = action.payload;
      })
      .addCase(createStep1Draft.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 2
      .addCase(updateStep2Details.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateStep2Details.fulfilled, (state, action: PayloadAction<Step2ProductResponse>) => {
        state.loading = false;
        state.step2Result = action.payload;
      })
      .addCase(updateStep2Details.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 3 Image Upload
      .addCase(uploadStep3ProductImage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(uploadStep3ProductImage.fulfilled, (state, action: PayloadAction<ImageUploadResponse>) => {
        state.loading = false;
        if (state.step3Images) {
          // Add upload image to cached list
          const exists = state.step3Images.images.some(img => img.id === action.payload.id);
          if (!exists) {
            state.step3Images.images.push(action.payload);
          }
          if (action.payload.is_primary) {
            state.step3Images.primary_image_url = action.payload.image_url;
          }
        }
      })
      .addCase(uploadStep3ProductImage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 3 Get Images
      .addCase(fetchStep3Images.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStep3Images.fulfilled, (state, action: PayloadAction<Step3ProductResponse>) => {
        state.loading = false;
        state.step3Images = action.payload;
      })
      .addCase(fetchStep3Images.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 3 Delete Image
      .addCase(deleteStep3ProductImage.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteStep3ProductImage.fulfilled, (state, action: PayloadAction<ImageDeleteResponse>) => {
        state.loading = false;
        if (state.step3Images) {
          state.step3Images.images = state.step3Images.images.filter(
            img => img.id !== action.payload.deleted_image_id
          );
          if (action.payload.new_primary_image_id) {
            const primary = state.step3Images.images.find(img => img.id === action.payload.new_primary_image_id);
            state.step3Images.primary_image_url = primary ? primary.image_url : null;
          } else if (state.step3Images.images.length === 0) {
            state.step3Images.primary_image_url = null;
          }
        }
      })
      .addCase(deleteStep3ProductImage.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 4 Get Customization
      .addCase(fetchStep4Customization.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchStep4Customization.fulfilled, (state, action: PayloadAction<Step4CustomizationGetResponse>) => {
        state.loading = false;
        state.step4Customization = action.payload;
      })
      .addCase(fetchStep4Customization.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 4 Save Customization Configuration
      .addCase(configureStep4Customization.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(configureStep4Customization.fulfilled, (state, action: PayloadAction<Step4CustomizationResponse>) => {
        state.loading = false;
        // Optionally refetch customization to sync with detail responses
      })
      .addCase(configureStep4Customization.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 4 Delete Customization
      .addCase(deleteStep4Customization.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteStep4Customization.fulfilled, (state, action: PayloadAction<DeleteCustomizationResponse>) => {
        state.loading = false;
        if (state.step4Customization) {
          state.step4Customization.is_customizable = false;
          state.step4Customization.branding_areas = [];
        }
      })
      .addCase(deleteStep4Customization.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 4 Customization Validation
      .addCase(validateStep4Customization.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(validateStep4Customization.fulfilled, (state, action: PayloadAction<Step4ValidationResponse>) => {
        state.loading = false;
        state.step4ValidationResult = action.payload;
        if (!action.payload.is_valid && action.payload.errors) {
          state.validationErrors = action.payload.errors;
        } else {
          state.validationErrors = [];
        }
      })
      .addCase(validateStep4Customization.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Step 4 Delete Branding Area
      .addCase(deleteStep4BrandingArea.fulfilled, (state, action: PayloadAction<DeleteBrandAreaResponse>) => {
        if (state.step4Customization) {
          state.step4Customization.branding_areas = state.step4Customization.branding_areas.filter(
            area => area.id !== action.payload.deleted_area_id
          );
          if (action.payload.auto_disabled_customization) {
            state.step4Customization.is_customizable = false;
          }
        }
      })

      // Validate Product for Publish
      .addCase(validateProductForPublishing.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(validateProductForPublishing.fulfilled, (state, action: PayloadAction<PublishValidationResponse>) => {
        state.loading = false;
        state.publishValidationResult = action.payload;
        if (!action.payload.is_valid && action.payload.errors) {
          state.validationErrors = action.payload.errors;
        } else {
          state.validationErrors = [];
        }
      })
      .addCase(validateProductForPublishing.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Publish Product
      .addCase(publishProductDraft.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(publishProductDraft.fulfilled, (state, action: PayloadAction<ProductPublishResponse>) => {
        state.loading = false;
        state.publishResult = action.payload;
        if (state.currentDraft) {
          state.currentDraft.status = action.payload.status;
        }
      })
      .addCase(publishProductDraft.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Complete Product Detail
      .addCase(fetchCompleteProduct.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCompleteProduct.fulfilled, (state, action: PayloadAction<CompleteProductResponse>) => {
        state.loading = false;
        state.currentDraft = action.payload;
      })
      .addCase(fetchCompleteProduct.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  }
});

export const { clearMultiStepState, clearError } = productMultiStepSlice.actions;
export default productMultiStepSlice.reducer;
