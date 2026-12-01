
import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { secureStorage } from '@/utils/secureStorage';

export interface CartItem {
  id: number;
  name: string;
  price: number;
  image: string;
  quantity: number;
}

interface CartContextType {
  cartItems: CartItem[];
  addToCart: (product: { id: number; name: string; price: number; image: string }) => void;
  removeFromCart: (id: number) => void;
  updateQuantity: (id: number, quantity: number) => void;
  getTotalItems: () => number;
  getTotalPrice: () => number;
  clearCart: () => void;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

export const useCart = () => {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
};

interface CartProviderProps {
  children: ReactNode;
}

export const CartProvider: React.FC<CartProviderProps> = ({ children }) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);

  // Load cart from secure storage on mount
  useEffect(() => {
    const savedCart = secureStorage.getItem('cart-items');
    if (savedCart && Array.isArray(savedCart)) {
      setCartItems(savedCart);
    }
  }, []);

  // Save cart to secure storage whenever it changes
  useEffect(() => {
    secureStorage.setItem('cart-items', cartItems);
    
    // Auto-clear cart after 24 hours of inactivity
    const clearTimer = setTimeout(() => {
      setCartItems([]);
      secureStorage.removeItem('cart-items');
    }, 24 * 60 * 60 * 1000); // 24 hours

    return () => clearTimeout(clearTimer);
  }, [cartItems]);

  const addToCart = (product: { id: number; name: string; price: number; image: string }) => {
    // Validate product data
    if (!product.id || !product.name || typeof product.price !== 'number' || !product.image) {
      console.warn('Invalid product data provided to addToCart');
      return;
    }

    setCartItems(prev => {
      const existingItem = prev.find(item => item.id === product.id);
      if (existingItem) {
        // Limit quantity to prevent abuse
        const newQuantity = Math.min(existingItem.quantity + 1, 99);
        return prev.map(item =>
          item.id === product.id
            ? { ...item, quantity: newQuantity }
            : item
        );
      }
      return [...prev, { ...product, quantity: 1 }];
    });
  };

  const removeFromCart = (id: number) => {
    setCartItems(prev => prev.filter(item => item.id !== id));
  };

  const updateQuantity = (id: number, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(id);
      return;
    }
    
    // Limit quantity to prevent abuse
    const safeQuantity = Math.min(Math.max(quantity, 1), 99);
    
    setCartItems(prev =>
      prev.map(item =>
        item.id === id ? { ...item, quantity: safeQuantity } : item
      )
    );
  };

  const getTotalItems = () => {
    return cartItems.reduce((total, item) => total + item.quantity, 0);
  };

  const getTotalPrice = () => {
    return cartItems.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const clearCart = () => {
    setCartItems([]);
    secureStorage.removeItem('cart-items');
  };

  const contextValue = {
    cartItems,
    addToCart,
    removeFromCart,
    updateQuantity,
    getTotalItems,
    getTotalPrice,
    clearCart
  };

  return (
    <CartContext.Provider value={contextValue}>
      {children}
    </CartContext.Provider>
  );
};
