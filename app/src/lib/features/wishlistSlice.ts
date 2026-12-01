import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import { Product } from '../../api/api';
import { secureStorage } from '../../utils/secureStorage';
import { fetchFavorites } from './favoritesSlice';
import { logoutCustomer } from './authenticationSlice';

interface WishlistState {
  items: Product[];
}

const loadWishlistFromStorage = (): Product[] => {
  try {
    const saved = secureStorage.getItem('redux-wishlist-items');
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error('Failed to load wishlist from storage:', error);
    return [];
  }
};

const initialState: WishlistState = {
  items: loadWishlistFromStorage(),
};

const wishlistSlice = createSlice({
  name: 'wishlist',
  initialState,
  reducers: {
    addToWishlist: (state, action: PayloadAction<Product>) => {
      const exists = state.items.find(item => item.id === action.payload.id);
      if (!exists) {
        state.items.push(action.payload);
        secureStorage.setItem('redux-wishlist-items', state.items);
      }
    },
    removeFromWishlist: (state, action: PayloadAction<number>) => {
      state.items = state.items.filter(item => item.id !== action.payload);
      secureStorage.setItem('redux-wishlist-items', state.items);
    },
    clearWishlist: (state) => {
      state.items = [];
      secureStorage.removeItem('redux-wishlist-items');
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchFavorites.fulfilled, (state, action) => {
        state.items = action.payload.map((fav: any) => ({
          id: fav.id,
          name: fav.name,
          price: fav.price,
          image: fav.image,
          type: fav.category || 'Apparels',
          category: fav.category || 'Apparels',
          brand: '',
          gender: '',
          sleeve: '',
          color: '',
          stock: fav.inStock,
          customizationFee: 0,
          views: [],
          images: {}
        }));
        secureStorage.setItem('redux-wishlist-items', state.items);
      })
      .addCase(logoutCustomer.fulfilled, (state) => {
        state.items = [];
        secureStorage.removeItem('redux-wishlist-items');
      })
      .addCase('auth/logout', (state) => {
        state.items = [];
        secureStorage.removeItem('redux-wishlist-items');
      });
  },
});

export const { addToWishlist, removeFromWishlist, clearWishlist } = wishlistSlice.actions;
export default wishlistSlice.reducer;