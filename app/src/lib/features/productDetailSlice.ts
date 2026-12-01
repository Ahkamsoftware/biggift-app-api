import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { apiService } from '@/api/api';

export interface ProductDetail {
  id: string;
  title: string;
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
}

interface ProductDetailState {
  product: ProductDetail | null;
  loading: boolean;
  error: string | null;
  selectedColor: string;
  selectedSize: string;
  quantity: number;
  activeImageIndex: number;
}

const initialState: ProductDetailState = {
  product: null,
  loading: false,
  error: null,
  selectedColor: '',
  selectedSize: '',
  quantity: 1,
  activeImageIndex: 0,
};

export const fetchProductDetail = createAsyncThunk(
  'productDetail/fetchProductDetail',
  async (productId: string) => {
    const response = await apiService.getProductDetail(productId);
    return response;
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
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProductDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProductDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.product = action.payload;
        state.selectedColor = action.payload.colors[0] || '';
        state.selectedSize = action.payload.sizes[0] || '';
      })
      .addCase(fetchProductDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch product';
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