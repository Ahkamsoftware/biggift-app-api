import { apiErrorMessage } from "@/lib/apiError";
import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Product, CustomizationOptions, apiService } from '../../api/api';
import { secureStorage } from '../../utils/secureStorage';
import { getRole } from '../session';

export interface CartItem {
  id?: number; // Backend CartItem ID
  product: Product;
  quantity: number;
  customization?: CustomizationOptions;
  customizationFee: number;
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  loading: boolean;
  error: string | null;
  backendCartId: number | null;
  backendTotals: {
    subtotal: number;
    tax: number;
    shipping: number;
    total: number;
  } | null;
}

const loadCartFromStorage = (): CartItem[] => {
  try {
    const savedCart = secureStorage.getItem('redux-cart-items');
    return Array.isArray(savedCart) ? savedCart : [];
  } catch (error) {
    console.error('Failed to load cart from storage:', error);
    return [];
  }
};

const initialState: CartState = {
  items: loadCartFromStorage(),
  isOpen: false,
  loading: false,
  error: null,
  backendCartId: null,
  backendTotals: null,
};

// Async Thunks for Backend Cart Operations

export const fetchBackendCart = createAsyncThunk(
  'cart/fetchBackendCart',
  async (_, { rejectWithValue }) => {
    try {
      const data = await apiService.getCart();
      return data;
    } catch (error) {
      return rejectWithValue(apiErrorMessage(error, 'Failed to fetch cart'));
    }
  }
);

export const addBackendCartItem = createAsyncThunk(
  'cart/addBackendCartItem',
  async (payload: { product: Product; quantity: number; customization?: CustomizationOptions; variantId?: number }, { dispatch, rejectWithValue }) => {
    try {
      const data = await apiService.addToBackendCart(
        payload.product.id,
        payload.quantity,
        payload.customization,
        payload.variantId
      );
      dispatch(fetchBackendCart());
      return data;
    } catch (error) {
      return rejectWithValue(apiErrorMessage(error, 'Failed to add item to cart'));
    }
  }
);

export const removeBackendCartItem = createAsyncThunk(
  'cart/removeBackendCartItem',
  async (itemId: number, { dispatch, rejectWithValue }) => {
    try {
      await apiService.removeFromBackendCart(itemId);
      dispatch(fetchBackendCart());
      return itemId;
    } catch (error) {
      return rejectWithValue(apiErrorMessage(error, 'Failed to remove item from cart'));
    }
  }
);

/** Roles whose cart lives on the server (/customer/cart). Others use the local cart. */
const usesBackendCart = () => {
  const role = getRole();
  return role === 'customer' || role === 'employee';
};

export const updateBackendCartQuantity = createAsyncThunk(
  'cart/updateBackendCartQuantity',
  async (payload: { itemId: number; quantity: number }, { dispatch, rejectWithValue }) => {
    try {
      await apiService.updateBackendCartItem(payload.itemId, payload.quantity);
      dispatch(fetchBackendCart());
      return payload;
    } catch (error) {
      return rejectWithValue(apiErrorMessage(error, 'Failed to update quantity'));
    }
  }
);

export const addToCart = createAsyncThunk(
  'cart/addToCart',
  async (payload: { product: Product; quantity?: number; customization?: CustomizationOptions; variantId?: number; customizationFee?: number }, { dispatch }) => {
    const quantity = payload.quantity || 1;
    if (usesBackendCart()) {
      await dispatch(addBackendCartItem({ ...payload, quantity })).unwrap();
    } else {
      dispatch(addToLocalCart({ ...payload, quantity }));
    }
  }
);

export const removeCartItem = createAsyncThunk(
  'cart/removeCartItem',
  async (payload: { id?: number; productId: number; customization?: CustomizationOptions }, { dispatch }) => {
    if (payload.id && usesBackendCart()) {
      await dispatch(removeBackendCartItem(payload.id)).unwrap();
    } else {
      dispatch(removeFromLocalCart(payload));
    }
  }
);

/** Change quantity of a cart line. 0 removes it. Works for server and local lines. */
export const setCartItemQuantity = createAsyncThunk(
  'cart/setCartItemQuantity',
  async (
    payload: { id?: number; productId: number; customization?: CustomizationOptions; quantity: number },
    { dispatch }
  ) => {
    if (payload.id && usesBackendCart()) {
      if (payload.quantity <= 0) {
        await dispatch(removeBackendCartItem(payload.id)).unwrap();
      } else {
        await dispatch(updateBackendCartQuantity({ itemId: payload.id, quantity: payload.quantity })).unwrap();
      }
    } else {
      dispatch(updateLocalQuantity(payload));
    }
  }
);

/** Empty the whole cart: the server cart for signed-in shoppers, plus local lines. */
export const clearCart = createAsyncThunk('cart/clearCart', async (_, { dispatch }) => {
  if (usesBackendCart()) {
    await apiService.clearBackendCart();
    dispatch(clearAccountCart());
  }
  dispatch(clearLocalCart());
});

/**
 * After sign-in: move items added as a guest into the account cart, then load
 * the account cart. Items that fail to upload stay in the local cart.
 */
export const syncCartAfterLogin = createAsyncThunk(
  'cart/syncCartAfterLogin',
  async (_, { dispatch, getState }) => {
    if (!usesBackendCart()) return;
    const state = getState() as { cart: CartState };
    const guestItems = state.cart.items.filter((i) => !i.id);
    for (const item of guestItems) {
      try {
        await apiService.addToBackendCart(item.product.id, item.quantity, item.customization);
        dispatch(removeFromLocalCart({ productId: item.product.id, customization: item.customization }));
      } catch {
        // Keep it locally; the user can retry from the cart.
      }
    }
    await dispatch(fetchBackendCart());
  }
);

const cartSlice = createSlice({
  name: 'cart',
  initialState,
  reducers: {
    addToLocalCart: (
      state,
      action: PayloadAction<{
        product: Product;
        customization?: CustomizationOptions;
        customizationFee?: number;
        variantId?: number;
        quantity?: number;
      }>
    ) => {
      const { product, customization, customizationFee = 0 } = action.payload;
      const quantity = Math.max(1, Math.floor(action.payload.quantity ?? 1));
      
      const existingItem = state.items.find(
        (item) => 
          item.product.id === product.id && 
          JSON.stringify(item.customization) === JSON.stringify(customization) &&
          !item.id // Ensure it's a local item
      );

      if (existingItem) {
        existingItem.quantity += quantity;
      } else {
        state.items.push({
          product,
          quantity,
          customization,
          customizationFee,
        });
      }
      secureStorage.setItem('redux-cart-items', state.items.filter(i => !i.id));
    },
    removeFromLocalCart: (state, action: PayloadAction<{ productId: number; customization?: CustomizationOptions }>) => {
      const { productId, customization } = action.payload;
      state.items = state.items.filter(
        (item) => 
          !(item.product.id === productId && 
            JSON.stringify(item.customization) === JSON.stringify(customization) &&
            !item.id)
      );
      secureStorage.setItem('redux-cart-items', state.items.filter(i => !i.id));
    },
    updateLocalQuantity: (
      state,
      action: PayloadAction<{
        productId: number;
        customization?: CustomizationOptions;
        quantity: number;
      }>
    ) => {
      const { productId, customization, quantity } = action.payload;
      const item = state.items.find(
        (item) => 
          item.product.id === productId && 
          JSON.stringify(item.customization) === JSON.stringify(customization) &&
          !item.id
      );
      
      if (item) {
        if (quantity <= 0) {
          state.items = state.items.filter((i) => i !== item);
        } else {
          item.quantity = quantity;
        }
      }
      secureStorage.setItem('redux-cart-items', state.items.filter(i => !i.id));
    },
    clearLocalCart: (state) => {
      state.items = state.items.filter(i => i.id); // keep backend items
      secureStorage.removeItem('redux-cart-items');
    },
    /** Remove the signed-in account's server lines (logout / session expiry). */
    clearAccountCart: (state) => {
      state.items = state.items.filter((i) => !i.id);
      state.backendCartId = null;
      state.backendTotals = null;
    },
    toggleCart: (state) => {
      state.isOpen = !state.isOpen;
    },
    setCartOpen: (state, action: PayloadAction<boolean>) => {
      state.isOpen = action.payload;
    },
  },
  extraReducers: (builder) => {
    // Fetch Backend Cart
    builder.addCase(fetchBackendCart.pending, (state) => {
      state.loading = true;
      state.error = null;
    });
    builder.addCase(fetchBackendCart.fulfilled, (state, action) => {
      state.loading = false;
      const data = action.payload;
      if (data) {
        state.backendCartId = data.order_id;
        state.backendTotals = {
          subtotal: Number(data.subtotal_amount),
          tax: Number(data.tax_amount),
          shipping: Number(data.shipping_amount),
          total: Number(data.total_amount),
        };

        // Map backend items to frontend format
        const backendItems: CartItem[] = data.items.map((backendItem: any) => ({
          id: backendItem.id,
          product: {
            id: backendItem.product_id,
            name: backendItem.product_name,
            type: 'Apparels', // default
            price: Number(backendItem.unit_price),
            category: 'Apparels',
            brand: 'Brand',
            gender: 'Unisex',
            sleeve: 'N/A',
            color: 'multi',
            stock: true,
            image: backendItem.product_thumbnail_url || 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600',
            customizationFee: 0,
            views: ['front'],
            images: {},
          },
          quantity: backendItem.quantity,
          customization: backendItem.customization_data ? { zones: backendItem.customization_data.zones } : undefined,
          customizationFee: 0, // already included in backend logic or computed separately
        }));

        // Merge with local items (which do not have an 'id')
        const localItems = state.items.filter((i) => !i.id);
        state.items = [...backendItems, ...localItems];
      }
    });
    builder.addCase(fetchBackendCart.rejected, (state, action) => {
      state.loading = false;
      state.error = action.payload as string;
    });
  }
});

export const {
  addToLocalCart,
  removeFromLocalCart,
  updateLocalQuantity,
  clearLocalCart,
  clearAccountCart,
  toggleCart,
  setCartOpen,
} = cartSlice.actions;

export default cartSlice.reducer;