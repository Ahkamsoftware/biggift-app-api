import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiService } from '@/api/api';
import { apiErrorMessage } from '@/lib/apiError';

export interface ProductDetail {
  id: string;
  title: string;
  category?: string;
  price: number;
  originalPrice: number;
  discount: number;
  stock: number;
  colors: string[];
  sizes: string[];
  images: string[];
  description: {
    text: string;
    features: string[];
  };
  specifications: {
    material: string;
    dimensions: string;
    weight: string;
    brand: string;
    countryOfOrigin: string;
  };
  isCustomizable?: boolean;
  brandingAreas?: any[]; // BrandingArea interface can be imported, using any[] for now to avoid circular deps if not needed here
  /** All product photos with ids, for colour-tagged mockups */
  imageList?: { id: number; url: string; thumb: string; width: number | null; height: number | null }[];
  /** Variant colours with exact hex and the photo ids tagged to each */
  colorSwatches?: { name: string; hex: string | null; imageIds: number[] }[];
}

interface ProductDetailState {
  product: ProductDetail | null;
  loading: boolean;
  error: string | null;
  /** HTTP status of the failed load (404 = product doesn't exist), null if none. */
  errorStatus: number | null;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
  activeImageIndex: number;
}

const initialState: ProductDetailState = {
  product: null,
  loading: false,
  error: null,
  errorStatus: null,
  selectedColor: '',
  selectedSize: '',
  quantity: 1,
  activeImageIndex: 0,
};

export const fetchProductDetail = createAsyncThunk(
  'productDetail/fetchProductDetail',
  async (productId: string, { rejectWithValue }) => {
    try {
      return await apiService.getProductDetail(productId);
    } catch (err) {
      const status = (err as { response?: { status?: number } })?.response?.status ?? null;
      return rejectWithValue({ status, message: apiErrorMessage(err, "We couldn't load this product.") });
    }
  }
);

const productDetailSlice = createSlice({
  name: 'productDetail',
  initialState,
  reducers: {
    setSelectedColor: (state, action: PayloadAction<string>) => {
      state.selectedColor = action.payload;
    },
    setSelectedSize: (state, action: PayloadAction<string>) => {
      state.selectedSize = action.payload;
    },
    setQuantity: (state, action: PayloadAction<number>) => {
      state.quantity = Math.max(1, Math.min(action.payload, state.product?.stock || 1));
    },
    setActiveImageIndex: (state, action: PayloadAction<number>) => {
      state.activeImageIndex = action.payload;
    },
    resetProductDetail: (state) => {
      state.product = null;
      state.selectedColor = '';
      state.selectedSize = '';
      state.quantity = 1;
      state.activeImageIndex = 0;
      state.error = null;
      state.errorStatus = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProductDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.errorStatus = null;
      })
      .addCase(fetchProductDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.product = action.payload;
        state.selectedColor = action.payload.colors[0] || '';
        state.selectedSize = action.payload.sizes[0] || '';
      })
      .addCase(fetchProductDetail.rejected, (state, action) => {
        state.loading = false;
        const payload = action.payload as { status: number | null; message: string } | undefined;
        state.error = payload?.message || action.error.message || "We couldn't load this product.";
        state.errorStatus = payload?.status ?? null;
      });
  },
});

export const {
  setSelectedColor,
  setSelectedSize,
  setQuantity,
  setActiveImageIndex,
  resetProductDetail,
} = productDetailSlice.actions;

export default productDetailSlice.reducer;