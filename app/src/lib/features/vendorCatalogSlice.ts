import { apiErrorMessage } from "@/lib/apiError";
import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import vendorCatalogApi, {
  VendorCatalogProduct,
  BrowseCatalogParams,
  BrowseCatalogResponse
} from '@/api/vendorCatalogApi';

export interface VendorCatalogState {
  products: VendorCatalogProduct[];
  loading: boolean;
  error: string | null;
  pagination: {
    total_count: number;
    total_pages: number;
    current_page: number;
    page_size: number;
  } | null;
}

const initialState: VendorCatalogState = {
  products: [],
  loading: false,
  error: null,
  pagination: null,
};

export const fetchVendorCatalog = createAsyncThunk(
  'vendorCatalog/fetchVendorCatalog',
  async (params: BrowseCatalogParams | undefined, { rejectWithValue }) => {
    try {
      return await vendorCatalogApi.browseCatalog(params);
    } catch (error) {
      return rejectWithValue(
        apiErrorMessage(error, 'Failed to fetch catalog')
      );
    }
  }
);

const vendorCatalogSlice = createSlice({
  name: 'vendorCatalog',
  initialState,
  reducers: {
    clearCatalogError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchVendorCatalog.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchVendorCatalog.fulfilled, (state, action: PayloadAction<any>) => {
        state.loading = false;
        if (action.payload && Array.isArray(action.payload.data)) {
          state.products = action.payload.data;
          state.pagination = action.payload.meta || null;
        } else if (Array.isArray(action.payload)) {
          state.products = action.payload;
          state.pagination = null;
        } else {
          state.products = [];
          state.pagination = null;
        }
      })
      .addCase(fetchVendorCatalog.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || 'Failed to load catalog';
      });
  },
});

export const { clearCatalogError } = vendorCatalogSlice.actions;
export default vendorCatalogSlice.reducer;
