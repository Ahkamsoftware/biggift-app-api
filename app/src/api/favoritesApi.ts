import axiosClient from './axiosClient';
import { FavoriteProduct } from '../types/Profile';

import { API_BASE_URL } from '@/config/apiConfig';

const FALLBACK_IMAGE_URL = 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600';

export const favoritesApi = {
  getFavorites: async (): Promise<FavoriteProduct[]> => {
    try {
      const response = await axiosClient.get('/api/v1/customer/wishlist/');
      const wishlist = response.data.data || response.data;
      const items = wishlist.items || [];
      return items.map((item: any) => {
        let imageUrl = item.product_thumbnail || item.product?.media?.thumbnail || FALLBACK_IMAGE_URL;
        if (imageUrl && !imageUrl.startsWith('http') && !imageUrl.startsWith('data:') && imageUrl !== FALLBACK_IMAGE_URL) {
          imageUrl = `${API_BASE_URL}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`;
        }
        return {
          id: item.product_id, // map to product_id so that we can easily toggle/remove it
          name: item.product_name || item.product?.name,
          price: Number(item.price || item.product?.pricing?.offer_price || item.product?.pricing?.base_price || 0),
          originalPrice: Number(item.original_price || item.price || item.product?.pricing?.base_price || 0),
          image: imageUrl,
          category: item.category || item.product?.category?.name || 'Uncategorized',
          rating: item.rating || item.product?.rating || 4.5,
          inStock: item.in_stock ?? item.product?.attributes?.in_stock ?? true
        };
      });
    } catch (error) {
      console.error('Failed to get favorites:', error);
      throw error;
    }
  },
  
  addToFavorites: async (productId: number): Promise<void> => {
    try {
      await axiosClient.post('/api/v1/customer/wishlist/items', {
        product_id: productId
      });
    } catch (error) {
      console.error('Failed to add to favorites:', error);
      throw error;
    }
  },
  
  removeFromFavorites: async (productId: number): Promise<void> => {
    try {
      await axiosClient.delete(`/api/v1/customer/wishlist/products/${productId}`);
    } catch (error) {
      console.error('Failed to remove from favorites:', error);
      throw error;
    }
  },
};