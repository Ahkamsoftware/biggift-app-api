import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import {
  vendorAdminApi,
  VendorStatus,
  SubscriptionTier,
  VendorApplySchema,
  VendorResponseSchema,
  VendorCreateSchema,
  VendorUpdateSchema,
  VendorSuspendSchema,
  VendorStatsResponseSchema,
  VendorSelfUpdateSchema,
  ProductCurationCreateSchema
} from '@/api/vendorAdminApi';
import { PaginatedResponse, PaginationMeta } from '@/api/userAdminApi';

export interface VendorAdminState {
  vendors: VendorResponseSchema[];
  vendorsMeta: PaginationMeta | null;
  selectedVendor: VendorResponseSchema | null;
  selectedVendorStats: VendorStatsResponseSchema | null;
  selectedVendorTasks: any;
  selectedVendorAnalytics: any;
  myVendorInfo: VendorResponseSchema | null;
  myVendorStats: VendorStatsResponseSchema | null;
  myAdminProfile: any | null;
  myCuratedProducts: any;
  loading: boolean;
  error: string | null;
}

const initialState: VendorAdminState = {
  vendors: [],
  vendorsMeta: null,
  selectedVendor: null,
  selectedVendorStats: null,
  selectedVendorTasks: null,
  selectedVendorAnalytics: null,
  myVendorInfo: null,
  myVendorStats: null,
  myAdminProfile: null,
  myCuratedProducts: null,
  loading: false,
  error: null
};

// Error utility
const getErrorMessage = (err: any, fallback = 'Vendor operation failed'): string => {
  if (err.response?.data?.detail) {
    if (typeof err.response.data.detail === 'string') {
      return err.response.data.detail;
    }
    if (Array.isArray(err.response.data.detail)) {
      return err.response.data.detail.map((e: any) => e.msg || JSON.stringify(e)).join(', ');
    }
  }
  return err.response?.data?.message || err.message || fallback;
};

// Async Thunks
export const applyVendorThunk = createAsyncThunk(
  'vendorAdmin/applyVendor',
  async (data: VendorApplySchema, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.applyVendor(data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to submit application'));
    }
  }
);

export const createVendorThunk = createAsyncThunk(
  'vendorAdmin/createVendor',
  async (data: VendorCreateSchema, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.createVendor(data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to create vendor'));
    }
  }
);

export const fetchVendorsThunk = createAsyncThunk(
  'vendorAdmin/fetchVendors',
  async (
    params: {
      status?: VendorStatus[];
      industry?: string;
      page?: number;
      page_size?: number;
      search?: string;
      sort_by?: string;
      sort_order?: 'asc' | 'desc';
    } | undefined,
    { rejectWithValue }
  ) => {
    try {
      const response = await vendorAdminApi.listVendors(params);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to list vendors'));
    }
  }
);

export const fetchVendorDetailsThunk = createAsyncThunk(
  'vendorAdmin/fetchVendorDetails',
  async (vendorId: number, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.getVendor(vendorId);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to load vendor ${vendorId}`));
    }
  }
);

export const updateVendorThunk = createAsyncThunk(
  'vendorAdmin/updateVendor',
  async ({ vendorId, data }: { vendorId: number; data: VendorUpdateSchema }, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.updateVendor(vendorId, data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to update vendor ${vendorId}`));
    }
  }
);

export const suspendVendorThunk = createAsyncThunk(
  'vendorAdmin/suspendVendor',
  async ({ vendorId, data }: { vendorId: number; data: VendorSuspendSchema }, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.suspendVendor(vendorId, data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to suspend vendor ${vendorId}`));
    }
  }
);

export const activateVendorThunk = createAsyncThunk(
  'vendorAdmin/activateVendor',
  async (vendorId: number, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.activateVendor(vendorId);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to activate vendor ${vendorId}`));
    }
  }
);

export const fetchVendorStatsThunk = createAsyncThunk(
  'vendorAdmin/fetchVendorStats',
  async (vendorId: number, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.getVendorStats(vendorId);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to fetch stats for vendor ${vendorId}`));
    }
  }
);

export const fetchVendorTasksThunk = createAsyncThunk(
  'vendorAdmin/fetchVendorTasks',
  async (vendorId: number, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.getVendorTasks(vendorId);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to fetch tasks for vendor ${vendorId}`));
    }
  }
);

export const fetchVendorAnalyticsThunk = createAsyncThunk(
  'vendorAdmin/fetchVendorAnalytics',
  async (vendorId: number, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.getVendorAnalytics(vendorId);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to fetch analytics for vendor ${vendorId}`));
    }
  }
);

export const fetchMyVendorInfoThunk = createAsyncThunk(
  'vendorAdmin/fetchMyVendorInfo',
  async (_, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.getMyVendorInfo();
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to fetch vendor info'));
    }
  }
);

export const fetchMyVendorAdminProfileThunk = createAsyncThunk(
  'vendorAdmin/fetchMyVendorAdminProfile',
  async (_, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.getMyVendorAdminProfile();
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to fetch vendor admin profile'));
    }
  }
);

export const updateMyVendorInfoThunk = createAsyncThunk(
  'vendorAdmin/updateMyVendorInfo',
  async (data: VendorSelfUpdateSchema, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.updateMyVendorInfo(data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to update vendor info'));
    }
  }
);

export const fetchMyVendorStatsThunk = createAsyncThunk(
  'vendorAdmin/fetchMyVendorStats',
  async (_, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.getMyVendorStats();
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to fetch vendor stats'));
    }
  }
);

export const fetchMyCuratedProductsThunk = createAsyncThunk(
  'vendorAdmin/fetchMyCuratedProducts',
  async (_, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.getMyCuratedProducts();
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to fetch curation list'));
    }
  }
);

export const addCuratedProductsThunk = createAsyncThunk(
  'vendorAdmin/addCuratedProducts',
  async (data: ProductCurationCreateSchema, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.addCuratedProducts(data);
      return response;
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, 'Failed to add curated products'));
    }
  }
);

export const removeCuratedProductThunk = createAsyncThunk(
  'vendorAdmin/removeCuratedProduct',
  async (productId: number, { rejectWithValue }) => {
    try {
      const response = await vendorAdminApi.removeCuratedProduct(productId);
      return { productId, response };
    } catch (err: any) {
      return rejectWithValue(getErrorMessage(err, `Failed to remove product ID ${productId}`));
    }
  }
);

// Slice
const vendorAdminSlice = createSlice({
  name: 'vendorAdmin',
  initialState,
  reducers: {
    clearVendorAdminState: (state) => {
      state.vendors = [];
      state.vendorsMeta = null;
      state.selectedVendor = null;
      state.selectedVendorStats = null;
      state.selectedVendorTasks = null;
      state.selectedVendorAnalytics = null;
      state.myVendorInfo = null;
      state.myVendorStats = null;
      state.myAdminProfile = null;
      state.myCuratedProducts = null;
      state.loading = false;
      state.error = null;
    },
    clearVendorAdminError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Apply
      .addCase(applyVendorThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(applyVendorThunk.fulfilled, (state, action: PayloadAction<VendorResponseSchema>) => {
        state.loading = false;
        state.vendors.push(action.payload);
      })
      .addCase(applyVendorThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Create
      .addCase(createVendorThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createVendorThunk.fulfilled, (state, action: PayloadAction<VendorResponseSchema>) => {
        state.loading = false;
        state.vendors.push(action.payload);
      })
      .addCase(createVendorThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // List All
      .addCase(fetchVendorsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVendorsThunk.fulfilled, (state, action: PayloadAction<PaginatedResponse<VendorResponseSchema>>) => {
        state.loading = false;
        state.vendors = action.payload.data;
        state.vendorsMeta = action.payload.meta;
      })
      .addCase(fetchVendorsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Details
      .addCase(fetchVendorDetailsThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVendorDetailsThunk.fulfilled, (state, action: PayloadAction<VendorResponseSchema>) => {
        state.loading = false;
        state.selectedVendor = action.payload;
      })
      .addCase(fetchVendorDetailsThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

      // Update Vendor
      .addCase(updateVendorThunk.fulfilled, (state, action: PayloadAction<VendorResponseSchema>) => {
        const idx = state.vendors.findIndex(v => v.id === action.payload.id);
        if (idx !== -1) {
          state.vendors[idx] = action.payload;
        }
        if (state.selectedVendor?.id === action.payload.id) {
          state.selectedVendor = action.payload;
        }
      })

      // Suspend
      .addCase(suspendVendorThunk.fulfilled, (state, action: PayloadAction<VendorResponseSchema>) => {
        const idx = state.vendors.findIndex(v => v.id === action.payload.id);
        if (idx !== -1) {
          state.vendors[idx] = action.payload;
        }
        if (state.selectedVendor?.id === action.payload.id) {
          state.selectedVendor = action.payload;
        }
      })

      // Activate
      .addCase(activateVendorThunk.fulfilled, (state, action: PayloadAction<VendorResponseSchema>) => {
        const idx = state.vendors.findIndex(v => v.id === action.payload.id);
        if (idx !== -1) {
          state.vendors[idx] = action.payload;
        }
        if (state.selectedVendor?.id === action.payload.id) {
          state.selectedVendor = action.payload;
        }
      })

      // Stats
      .addCase(fetchVendorStatsThunk.fulfilled, (state, action: PayloadAction<VendorStatsResponseSchema>) => {
        state.selectedVendorStats = action.payload;
      })

      // Tasks
      .addCase(fetchVendorTasksThunk.fulfilled, (state, action: PayloadAction<any>) => {
        state.selectedVendorTasks = action.payload;
      })

      // Analytics
      .addCase(fetchVendorAnalyticsThunk.fulfilled, (state, action: PayloadAction<any>) => {
        state.selectedVendorAnalytics = action.payload;
      })

      // Self service
      .addCase(fetchMyVendorInfoThunk.fulfilled, (state, action: PayloadAction<VendorResponseSchema>) => {
        state.myVendorInfo = action.payload;
      })
      .addCase(fetchMyVendorAdminProfileThunk.fulfilled, (state, action: PayloadAction<any>) => {
        state.myAdminProfile = action.payload;
      })
      .addCase(updateMyVendorInfoThunk.fulfilled, (state, action: PayloadAction<VendorResponseSchema>) => {
        state.myVendorInfo = action.payload;
      })
      .addCase(fetchMyVendorStatsThunk.fulfilled, (state, action: PayloadAction<VendorStatsResponseSchema>) => {
        state.myVendorStats = action.payload;
      })
      .addCase(fetchMyCuratedProductsThunk.fulfilled, (state, action: PayloadAction<any>) => {
        state.myCuratedProducts = action.payload;
      });
  }
});

export const { clearVendorAdminState, clearVendorAdminError } = vendorAdminSlice.actions;
export default vendorAdminSlice.reducer;
