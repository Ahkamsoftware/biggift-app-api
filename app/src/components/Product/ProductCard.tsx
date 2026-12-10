import React from 'react';
import { Heart, ShoppingCart } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch } from '@/lib/store';
import { useNavigate } from 'react-router-dom';
import { Button } from '../ui/button';
import { Card, CardContent } from '../ui/card';
import { Product } from '../../api/api';
import { addToCart } from '../../lib/features/cartSlice';
import { addToWishlist, removeFromWishlist } from '../../lib/features/wishlistSlice';
import { addToFavorites, removeFromFavorites } from '../../lib/features/favoritesSlice';
import { fetchProductDetail } from '../../lib/features/productDetailSlice';
import { RootState } from '../../lib/store';
import { useToast } from '../../hooks/use-toast';
import { restartClass } from '@/lib/celebrate';

interface ProductCardProps {
  product: Product;
}

export const ProductCard: React.FC<ProductCardProps> = ({ product }) => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { toast } = useToast();

  const token = useSelector((state: RootState) => state.authentication.token);
  const isLoggedIn = !!token;

  const wishlistItems = useSelector((state: RootState) => state.wishlist.items);
  const isInWishlist = wishlistItems.some(item => item.id === product.id);

  const handlePrefetch = () => {
    dispatch(fetchProductDetail(String(product.id)));
  };

  const handleAddToCart = () => {
    dispatch(addToCart({ product }));
    toast({
      title: "Added to Cart",
      description: `${product.name} has been added to your cart.`,
    });
  };

  const handleWishlistToggle = (e: React.MouseEvent<HTMLButtonElement>) => {
    restartClass(e.currentTarget, 'heart-pop');
    if (isInWishlist) {
      if (isLoggedIn) {
        dispatch(removeFromFavorites(product.id) as any);
      }
      dispatch(removeFromWishlist(product.id));
      toast({
        title: "Removed from Wishlist",
        description: `${product.name} has been removed from your wishlist.`,
      });
    } else {
      if (isLoggedIn) {
        dispatch(addToFavorites(product.id) as any);
      }
      dispatch(addToWishlist(product));
      toast({
        title: "Added to Wishlist",
        description: `${product.name} has been added to your wishlist.`,
      });
    }
  };

  const handleCustomize = () => {
    navigate(`/products/${product.id}/customize`);
  };
  const handleImageClick = () => {
    navigate(`/product/${product.id}`);
  };

  return (
    <Card
      interactive
      onMouseEnter={handlePrefetch}
      className="group overflow-hidden h-full"
    >
      <div className="relative overflow-hidden">
        <img
          src={product.image}
          alt={product.name}
          className="card-zoom w-full aspect-square object-cover bg-muted cursor-pointer"
          onClick={handleImageClick}
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = '/placeholder.svg';
          }}
        />
        <button
          onClick={handleWishlistToggle}
          className="absolute top-3 left-3 p-2 rounded-full bg-brand-100 hover:bg-brand-100 shadow-sm transition-transform hover:scale-110"
          aria-label={isInWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
        >
          <Heart
            className={isInWishlist
              ? 'h-4 w-4 stroke-current fill-current text-brand-600'
              : 'h-4 w-4 stroke-current fill-none text-muted-foreground'}
          />
        </button>
      </div>

      <CardContent className="p-4">
        <h3 className="font-semibold text-card-foreground mb-2 line-clamp-2">
          {product.name}
        </h3>

        <div className="flex items-center justify-between mb-4">
          <span className="text-lg font-bold text-card-foreground">
            ₹ {product.price.toLocaleString()}
          </span>

          {/* <div className="flex items-center gap-2">
            <span className="text-xs px-2 py-1 bg-muted rounded text-muted-foreground">
              {product.brand}
            </span>
            {product.stock && (
              <span className="text-xs px-2 py-1 bg-success/10 text-success rounded">
                In Stock
              </span>
            )}
          </div> */}
        </div>

        <div className="flex gap-2">
          <Button
            gift="fly"
            onClick={handleAddToCart}
            variant="corporate"
            size="sm"
            className="flex-1 bg-primary hover:bg-primary-dark"
            disabled={!product.stock}
          >
            Add to Cart
          </Button>

          <Button
            onClick={handleCustomize}
            variant="corporate-outline"
            size="sm"
            className="flex-1"            // make equal width
            disabled={!product.stock}
          >
            Customize
          </Button>
        </div>

      </CardContent>
    </Card>
  );
};