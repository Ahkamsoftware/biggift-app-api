import { apiErrorMessage } from "@/lib/apiError";
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axiosClient from '../../api/axiosClient';
import brandStoreData from '@/data/brandStore.json';

// ================== Types ==================

export interface BrandStore {
  id: number;
  title: string;
  description: string;
  image: string;
  category: string;
  employees: string;
  products: string;
  satisfaction: string;
  tags: string[];
}

export interface Feature {
  id: number;
  title: string;
  description: string;
  icon: string;
}

export interface BrandStoreFormData {
  companyName: string;
  contactName: string;
  businessEmail: string;
  phoneNumber: string;
  gstNumber?: string;
  industry: string;
  numberOfEmployees: string;
  companyAddress: string;
}

interface BrandStoreState {
  brandStores: BrandStore[];
  features: Feature[];
  formSubmission: {
    loading: boolean;
    success: boolean;
    error: string | null;
  };
  isLoading: boolean;
}

// ================== Async Thunks ==================

// Form submission
export const submitBrandStoreRequest = createAsyncThunk(
  'brandStore/submitRequest',
  async (formData: BrandStoreFormData, { rejectWithValue }) => {
    try {
      // Map formData to VendorApplySchema
      const payload = {
        company_name: formData.companyName,
        contact_name: formData.contactName,
        contact_email: formData.businessEmail,
        contact_phone: formData.phoneNumber,
        industry: formData.industry,
        number_of_employees: formData.numberOfEmployees,
        business_address: formData.companyAddress,
        application_message: formData.gstNumber ? `GST Number: ${formData.gstNumber}` : null,
      };
      
      const response = await axiosClient.post('/api/v1/admin/vendors/apply', payload);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        apiErrorMessage(error, 'Failed to submit request')
      );
    }
  }
);

// Load brand stores + features from single JSON
export const loadBrandStoreData = createAsyncThunk(
  'brandStore/loadData',
  async () => {
    // Simulate API call delay for better UX
    return new Promise<typeof brandStoreData>((resolve) => {
      setTimeout(() => {
        resolve(brandStoreData);
      }, 500);
    });
  }
);

// ================== Initial State ==================

const initialState: BrandStoreState = {
  brandStores: [],
  features: [],
  formSubmission: {
    loading: false,
    success: false,
    error: null,
  },
  isLoading: false,
};

// ================== Slice ==================

const brandStoreSlice = createSlice({
  name: 'brandStore',
  initialState,
  reducers: {
    resetFormSubmission: (state) => {
      state.formSubmission = {
        loading: false,
        success: false,
        error: null,
      };
    },
    setBrandStores: (state, action: PayloadAction<BrandStore[]>) => {
      state.brandStores = action.payload;
    },
    setFeatures: (state, action: PayloadAction<Feature[]>) => {
      state.features = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      // Load all data
      .addCase(loadBrandStoreData.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(
        loadBrandStoreData.fulfilled,
        (
          state,
          action: PayloadAction<{ brandStores: BrandStore[]; features: Feature[] }>
        ) => {
          state.isLoading = false;
          state.brandStores = action.payload.brandStores;
          state.features = action.payload.features;
        }
      )
      .addCase(loadBrandStoreData.rejected, (state) => {
        state.isLoading = false;
      })
      // Form submission
      .addCase(submitBrandStoreRequest.pending, (state) => {
        state.formSubmission.loading = true;
        state.formSubmission.error = null;
        state.formSubmission.success = false;
      })
      .addCase(submitBrandStoreRequest.fulfilled, (state) => {
        state.formSubmission.loading = false;
        state.formSubmission.success = true;
        state.formSubmission.error = null;
      })
      .addCase(submitBrandStoreRequest.rejected, (state, action) => {
        state.formSubmission.loading = false;
        state.formSubmission.success = false;
        state.formSubmission.error = action.payload as string;
      });
  },
});

export const { resetFormSubmission, setBrandStores, setFeatures } = brandStoreSlice.actions;
export default brandStoreSlice.reducer;
