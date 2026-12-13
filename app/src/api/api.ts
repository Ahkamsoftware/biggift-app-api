import axios from 'axios';
import { getAccessToken } from '@/lib/session';
import axiosClient from './axiosClient';

const FALLBACK_IMAGE_URL = 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=600';
const DEFAULT_COLORS = ['Red', 'Blue', 'Green'];
const DEFAULT_SIZES = ['S', 'M', 'L', 'XL'];
const getToken = () => getAccessToken();

export interface Product {
  id: number;
  name: string;
  type: string;
  price: number;
  category: string;
  subcategory?: string;
  brand: string;
  gender: string;
  sleeve: string;
  color: string;
  stock: boolean;
  image: string;
  customizationFee: number;
  views: string[];
  images: Record<string, string>;
}

export interface BrandingArea {
  id: number;
  area_identifier: string;
  area_display_name: string;
  area_description?: string;
  allowed_content_type: string;
  price_impact_value: number;
  reference_image_id?: number;
  x_coordinate?: number;
  y_coordinate?: number;
  width?: number;
  height?: number;
}

export interface ZoneCustomization {
  logo?: File | string;
  customText?: string;
  fontStyle?: string;
  textColor?: string;
  logoX?: number;
  logoY?: number;
  textX?: number;
  textY?: number;
  backendId?: number;
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  referenceImageUrl?: string;
  customizationPrice?: number;
  /** Mockup renderer data (from the product's branding area) */
  referenceImageId?: number;
  referenceImageWidth?: number;
  referenceImageHeight?: number;
  corners?: number[][];
  surface?: 'flat' | 'cylinder' | 'fabric';
  curvature?: number;
  printMethod?: 'print' | 'embroidery' | 'engrave' | 'emboss';
  /** Logo size as a fraction of the zone (0.2 – 1) */
  logoScale?: number;
  /** Rendered photo-real mockup of this zone (JPEG data URL), for cart / saved designs / proofs */
  mockupPreview?: string;
}

export interface CustomizationOptions {
  logo?: File | string;
  customText?: string;
  fontStyle?: string;
  textColor?: string;
  previewMode: 'front' | 'back' | 'side';
  color?: string;
  size?: string;
  description?: string;
  zones?: Record<string, ZoneCustomization>;
}

// Local axios instance for fetching static JSON templates from public/data
const localApi = axios.create({
  baseURL: '/',
  timeout: 5000,
});

export const apiService = {
  // Load products from backend API
  async getProducts(): Promise<Product[]> {
    try {
      // The Products page filters/counts client-side, so fetch the whole catalogue in one
      // page (backend default is 10, max 100). Needs server-side pagination past 100 products.
      const response = await axiosClient.get('/api/v1/public/products/', { params: { page: 1, size: 100 } });
      const items = response.data.items || [];
      return items.map((item: any) => ({
        id: item.id,
        name: item.name,
        type: item.category?.name || 'Uncategorized',
        price: Number(item.pricing?.offer_price || item.pricing?.base_price || 0),
        category: item.category?.name || 'Uncategorized',
        subcategory: item.subcategory?.name || '',
        brand: item.subcategory?.name || item.brand?.name || 'Unknown',
        gender: item.attributes?.gender || 'Unisex',
        sleeve: item.attributes?.sleeve || 'N/A',
        color: item.attributes?.color || 'multi',
        stock: item.attributes?.in_stock ?? true,
        image: item.media?.thumbnail || FALLBACK_IMAGE_URL,
        customizationFee: Number(item.pricing?.customization_fee) || 0,
        views: item.media?.views || ['front', 'back', 'side'],
        images: item.media?.images && Array.isArray(item.media.images) 
          ? item.media.images.reduce((acc: any, img: string, i: number) => {
              acc[`image${i+1}`] = img;
              return acc;
            }, {}) 
          : {},
      }));
    } catch (error) {
      console.error('Failed to load products from backend:', error);
      throw new Error('Failed to load products');
    }
  },

  // Load product detail from backend API
  async getProductDetail(productId: string): Promise<any> {
    try {
      // First, fetch products to find the corresponding slug for this productId
      const listResponse = await axiosClient.get('/api/v1/public/products/', { params: { page: 1, size: 100 } });
      const items = listResponse.data.items || [];
      const product = items.find((item: any) => item.id === parseInt(productId));
      
      let slug = productId;
      if (product && product.slug) {
        slug = product.slug;
      }

      // Fetch the full product details using the slug
      const detailResponse = await axiosClient.get(`/api/v1/public/products/item/${slug}`);
      const productData = detailResponse.data;

      const parsedColors: string[] = [];
      const parsedSizes: string[] = [];
      if (productData.variants) {
        productData.variants.forEach((v: any) => {
          if (v.name) {
            const parts = v.name.split('|');
            parts.forEach((p: string) => {
              const keyValue = p.split(':');
              if (keyValue.length === 2) {
                const key = keyValue[0].trim().toLowerCase();
                const val = keyValue[1].trim();
                if (key === 'color' && !parsedColors.includes(val)) parsedColors.push(val);
                if (key === 'size' && !parsedSizes.includes(val)) parsedSizes.push(val);
              }
            });
          }
        });
      }

      const colorsOption = productData.available_options?.find((opt: any) => opt.option_name.toLowerCase() === 'color');
      const sizesOption = productData.available_options?.find((opt: any) => opt.option_name.toLowerCase() === 'size');
      
      const swatchNames: string[] = (productData.color_swatches || []).map((c: any) => c.name);
      const variantColors: string[] = [];
      (productData.variants || []).forEach((v: any) => {
        const c = v.attributes?.color;
        if (c && !variantColors.includes(c)) variantColors.push(c);
      });
      const finalColors = swatchNames.length > 0 ? swatchNames
        : (colorsOption && colorsOption.values?.length > 0) ? colorsOption.values
        : variantColors.length > 0 ? variantColors
        : (parsedColors.length > 0 ? parsedColors : DEFAULT_COLORS);
      const finalSizes = (sizesOption && sizesOption.values?.length > 0) ? sizesOption.values : (parsedSizes.length > 0 ? parsedSizes : DEFAULT_SIZES);
      
      const price = Number(productData.offer_price || productData.base_price || 0);
      const originalPrice = Number(productData.base_price || 0);
      const discount = originalPrice > price ? originalPrice - price : 0;

      return {
        id: String(productData.id),
        title: productData.name,
        category: productData.category?.name || undefined,
        price,
        originalPrice,
        discount,
        stock: productData.variants?.reduce((sum: number, v: any) => sum + (v.stock || 0), 0) || (productData.attributes?.in_stock ? 100 : 0),
        colors: finalColors,
        sizes: finalSizes,
        images: productData.images?.length > 0
          ? productData.images.map((img: any) => img.image_url)
          : productData.media?.images && productData.media.images.length > 0
            ? productData.media.images
            : [productData.thumbnail_url || FALLBACK_IMAGE_URL],
        description: {
          text: productData.description || 'Premium product with customizable options.',
          features: productData.features || productData.attributes?.features || [
            'High quality material',
            'Comfortable and durable',
            'Perfect for corporate events',
          ]
        },
        specifications: {
          material: productData.specifications?.material || productData.attributes?.material || 'Cotton Blend',
          dimensions: productData.specifications?.dimensions || productData.attributes?.dimensions || 'Standard',
          weight: productData.specifications?.weight || productData.attributes?.weight || '200g',
          brand: productData.brand?.name || productData.subcategory?.name || 'BIGGIFT',
          countryOfOrigin: productData.specifications?.countryOfOrigin || productData.attributes?.country_of_origin || 'India'
        },
        isCustomizable: productData.is_customizable ?? false,
        brandingAreas: productData.mockup_areas || productData.branding_areas || [],
        imageList: (productData.images || []).map((img: any) => ({
          id: img.id,
          url: img.image_url,
          thumb: img.thumbnail_url || img.image_url,
          width: img.width ?? null,
          height: img.height ?? null,
        })),
        colorSwatches: (productData.color_swatches || []).map((c: any) => ({
          name: c.name,
          hex: c.hex ?? null,
          imageIds: c.image_ids || [],
        })),
      };
    } catch (error) {
      // Rethrow as-is so callers can tell "not found" from "server busy / offline".
      throw error;
    }
  },

  // Load customization data from static JSON template file
  async getCustomizationData(): Promise<any> {
    try {
      const response = await localApi.get('/data/customization.json');
      return response.data;
    } catch (error) {
      console.error('Failed to load customization data:', error);
      throw new Error('Failed to load customization data');
    }
  },

  // Save customization parameters to backend
  async saveCustomization(productId: number, options: CustomizationOptions): Promise<any> {
    try {
      const payload = {
        product_id: productId,
        color_selection: options.color || null,
        customization_description: options.description || null,
        zones_data: options.zones || {}
      };

      const response = await axiosClient.post('/api/v1/customizations/saved-designs', payload);
      return response.data;
    } catch (error) {
      console.error('Failed to save customization:', error);
      throw new Error('Failed to save customization');
    }
  },

  // Get user's saved designs
  async getSavedDesigns(): Promise<any[]> {
    try {
      const response = await axiosClient.get('/api/v1/customizations/saved-designs');
      return response.data;
    } catch (error) {
      console.error('Failed to get saved designs:', error);
      throw new Error('Failed to load saved designs');
    }
  },

  // Delete a user's saved design
  async deleteSavedDesign(designId: number): Promise<void> {
    try {
      await axiosClient.delete(`/api/v1/customizations/saved-designs/${designId}`);
    } catch (error) {
      console.error(`Failed to delete saved design ${designId}:`, error);
      throw new Error('Failed to delete saved design');
    }
  },

  // Get user cart
  async getCart(): Promise<any> {
    try {
      if (!getToken()) return null; // Guest user
      const response = await axiosClient.get('/api/v1/customer/cart');
      return response.data;
    } catch (error) {
      console.error('Failed to fetch cart:', error);
      throw error;
    }
  },

  // Add to cart in backend
  async addToBackendCart(productId: number, quantity: number, customization?: CustomizationOptions, variantId?: number): Promise<any> {
    try {
      if (!getToken()) throw new Error('Not logged in');
      const payload = {
        product_id: productId,
        quantity,
        variant_id: variantId || null,
        customization_data: customization ? { zones: customization.zones } : null
      };
      const response = await axiosClient.post('/api/v1/customer/cart/items', payload);
      return response.data;
    } catch (error) {
      console.error('Failed to add to cart:', error);
      throw error;
    }
  },

  // Remove from backend cart
  async removeFromBackendCart(itemId: number): Promise<void> {
    try {
      if (!getToken()) throw new Error('Not logged in');
      await axiosClient.delete(`/api/v1/customer/cart/items/${itemId}`);
    } catch (error) {
      console.error('Failed to remove from cart:', error);
      throw error;
    }
  },

  // Change quantity of a server cart line
  async updateBackendCartItem(itemId: number, quantity: number): Promise<any> {
    if (!getToken()) throw new Error('Not logged in');
    const response = await axiosClient.patch(`/api/v1/customer/cart/items/${itemId}`, { quantity });
    return response.data;
  },

  // Empty the server cart
  async clearBackendCart(): Promise<void> {
    if (!getToken()) throw new Error('Not logged in');
    await axiosClient.delete('/api/v1/customer/cart/clear');
  },

  // Upload logo
  async uploadLogo(file: File): Promise<{ url: string; file_path: string }> {
    try {
      const formData = new FormData();
      formData.append('file', file);
      
      const config = {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      };
      
      const response = await axiosClient.post('/api/v1/customizations/upload', formData, config);
      return response.data;
    } catch (error) {
      console.error('Failed to upload logo:', error);
      throw error;
    }
  }
};