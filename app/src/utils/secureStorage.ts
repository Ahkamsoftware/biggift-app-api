
import { sanitizeInput } from './sanitize';

// Secure client-side storage with data validation
const SECRET_KEY = 'cart-storage-key-' + window.location.hostname;

// Simple obfuscation for client-side data (not real encryption)
const obfuscateData = (text: string): string => {
  const encoded = btoa(unescape(encodeURIComponent(text)));
  return encoded.split('').reverse().join('');
};

const deobfuscateData = (obfuscated: string): string => {
  try {
    const reversed = obfuscated.split('').reverse().join('');
    return decodeURIComponent(escape(atob(reversed)));
  } catch (error) {
    throw new Error('Invalid data format');
  }
};

// Validate cart item structure
const validateCartItem = (item: any): boolean => {
  if (typeof item !== 'object' || item === null) return false;

  // Legacy CartItem validation
  const isLegacy = 
    typeof item.id === 'number' &&
    typeof item.name === 'string' &&
    typeof item.price === 'number' &&
    typeof item.quantity === 'number';

  if (isLegacy) {
    return (
      item.id > 0 &&
      item.name.length > 0 &&
      item.name.length <= 100 &&
      item.price >= 0 &&
      item.price <= 999999 &&
      item.quantity > 0 &&
      item.quantity <= 999
    );
  }

  // New Redux CartItem validation
  const isNew = 
    typeof item.product === 'object' && item.product !== null &&
    typeof item.product.id === 'number' &&
    typeof item.product.name === 'string' &&
    typeof item.product.price === 'number' &&
    typeof item.quantity === 'number';

  if (isNew) {
    return (
      item.product.id > 0 &&
      item.product.name.length > 0 &&
      item.product.name.length <= 100 &&
      item.product.price >= 0 &&
      item.product.price <= 999999 &&
      item.quantity > 0 &&
      item.quantity <= 999
    );
  }

  return false;
};

// Validate entire cart data
const validateCartData = (data: any): boolean => {
  if (!Array.isArray(data)) return false;
  if (data.length > 100) return false; // Prevent excessive cart sizes
  return data.every(validateCartItem);
};

const removeItem = (key: string): void => {
  try {
    const sanitizedKey = sanitizeInput(key);
    localStorage.removeItem(sanitizedKey + SECRET_KEY);
  } catch (error) {
    console.warn('Failed to remove data securely:', error);
  }
};

export const secureStorage = {
  setItem: (key: string, value: any): void => {
    try {
      // Sanitize the key
      const sanitizedKey = sanitizeInput(key);
      
      // Validate cart data if it's cart-related
      if (sanitizedKey.includes('cart') && !validateCartData(value)) {
        console.warn('Invalid cart data structure - not storing');
        return;
      }

      // Sanitize string values in the data
      const sanitizedValue = Array.isArray(value) 
        ? value.map(item => {
            if (item.product && typeof item.product === 'object') {
              return {
                ...item,
                product: {
                  ...item.product,
                  name: typeof item.product.name === 'string' ? sanitizeInput(item.product.name) : item.product.name
                }
              };
            }
            return {
              ...item,
              name: typeof item.name === 'string' ? sanitizeInput(item.name) : item.name
            };
          })
        : value;

      const jsonString = JSON.stringify(sanitizedValue);
      
      // Check data size (prevent DoS via large storage)
      if (jsonString.length > 50000) { // 50KB limit
        console.warn('Data too large for secure storage');
        return;
      }

      const obfuscated = obfuscateData(jsonString);
      localStorage.setItem(sanitizedKey + SECRET_KEY, obfuscated);
    } catch (error) {
      console.warn('Failed to store data securely:', error);
    }
  },

  getItem: (key: string): any => {
    try {
      const sanitizedKey = sanitizeInput(key);
      const obfuscated = localStorage.getItem(sanitizedKey + SECRET_KEY);
      
      if (!obfuscated) return null;
      
      const deobfuscated = deobfuscateData(obfuscated);
      const parsed = JSON.parse(deobfuscated);
      
      // Validate cart data on retrieval
      if (sanitizedKey.includes('cart') && !validateCartData(parsed)) {
        console.warn('Invalid cart data detected - clearing');
        removeItem(sanitizedKey);
        return null;
      }
      
      return parsed;
    } catch (error) {
      console.warn('Failed to retrieve data securely:', error);
      // Clear corrupted data
      try {
        removeItem(key);
      } catch (e) {
        // Ignore cleanup errors
      }
      return null;
    }
  },

  removeItem
};
