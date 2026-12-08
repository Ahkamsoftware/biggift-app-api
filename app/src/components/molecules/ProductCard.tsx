import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Heart } from 'lucide-react';
import { Product } from '@/api/productApi';
import { addToCart } from '@/lib/features/cartSubSlice';
import { addToFavorites, removeFromFavorites } from '@/lib/features/favoritesSlice';
import { RootState, AppDispatch } from '@/lib/store';
import Button from '@/components/atoms/Button';
import { useToast } from '@/hooks/use-toast';

interface ProductCardProps {
  product: Product;
}

const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  
  // Connect to favorites state
  const { favorites } = useSelector((state: RootState) => state.favorites);
  const isFavorited = favorites.some(fav => fav.id === product.id);

  const handleToggleFavorite = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation(); // Prevent card click
    
    if (isFavorited) {
      dispatch(removeFromFavorites(product.id));
      toast({ title: "Removed from Favorites" });
    } else {
      dispatch(addToFavorites(product.id));
      toast({ title: "Added to Favorites" });
    }
  };

  const handleAddToCart = () => {
    dispatch(addToCart(product));
    toast({
      title: "Added to cart",
      description: `${product.name} has been added to your cart.`,
    });
  };

  const handleCustomize = () => {
    toast({
      title: "Customize Product",
      description: "Customization feature coming soon!",
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow group">
      <div className="relative overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-48 object-cover transition-transform group-hover:scale-105"
        />
        <button 
          onClick={handleToggleFavorite}
          className={`absolute top-3 left-3 p-1.5 rounded-full transition-colors shadow-sm ${
            isFavorited ? 'bg-brand-600 hover:bg-brand-600' : 'bg-brand-100 hover:bg-brand-600'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavorited ? 'text-white fill-white' : 'text-gray-700'}`} />
        </button>
        {!product.stock && (
          <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
            <span className="text-white font-medium">Out of Stock</span>
          </div>
        )}
      </div>
      
      <div className="p-4">
        <h3 className="font-medium text-gray-900 mb-2 text-sm leading-tight line-clamp-2">{product.name}</h3>
        <p className="text-lg font-bold text-gray-900 mb-3">₹ {product.price.toLocaleString()}</p>
        
        <div className="flex gap-2">
          <button
            onClick={handleAddToCart}
            disabled={!product.stock}
            className="flex-1 bg-brand-600 hover:bg-brand-600 disabled:bg-gray-300 text-white text-xs font-bold py-2 px-3 rounded transition-colors"
          >
            Add to Cart
          </button>
          <button
            onClick={handleCustomize}
            className="flex-1 border border-brand-600 text-brand-600 hover:bg-brand-50 text-xs font-bold py-2 px-3 rounded transition-colors"
          >
            Customize
          </button>
        </div>
      </div>
    </div>
  );
};

export default ProductCard;