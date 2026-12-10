import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useRef, useState, useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { RootState, AppDispatch } from "../../lib/store";
import { fetchFavorites, removeFromFavorites } from "../../lib/features/favoritesSlice";
import { removeFromWishlist } from "../../lib/features/wishlistSlice";
import { addToCart } from "../../lib/features/cartSlice";
import { Card, CardContent, CardHeader, CardTitle } from "../ui/card";
import FavoriteCard from "../molecules/FavoriteCard";
import { FavoriteProduct } from "../../types/Profile";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { notify } from "@/lib/notify";

const FavoritesSection: React.FC = () => {
  const dispatch = useDispatch<AppDispatch>();
  const { favorites, loading } = useSelector((state: RootState) => state.favorites);
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<number>(); // Fix: Use ref for timeout ID
  const [scrollState, setScrollState] = useState({
    canScrollLeft: false,
    canScrollRight: true,
    isScrolling: false
  });

  useEffect(() => {
    dispatch(fetchFavorites());
  }, [dispatch]);

  const handleAddToCart = useCallback((product: FavoriteProduct) => {
    dispatch(addToCart({ 
      product: {
        id: product.id,
        name: product.name,
        type: product.category,
        price: product.price,
        category: product.category,
        brand: '',
        gender: '',
        sleeve: '',
        color: '',
        stock: product.inStock,
        image: product.image,
        customizationFee: 0,
        views: [],
        images: {}
      }
    }));
    notify.success(`${product.name} added to cart!`);
  }, [dispatch]);

  const handleRemoveFromFavorites = useCallback((productId: number) => {
    dispatch(removeFromFavorites(productId));
    dispatch(removeFromWishlist(productId));
    notify.success("Removed from favorites");
  }, [dispatch]);

  // More reliable scroll detection
  const updateScrollState = useCallback(() => {
    const element = scrollRef.current;
    if (!element) return;

    const { scrollLeft, scrollWidth, clientWidth } = element;
    const maxScrollLeft = scrollWidth - clientWidth;
    
    // Use requestAnimationFrame to ensure DOM is updated
    requestAnimationFrame(() => {
      setScrollState({
        canScrollLeft: scrollLeft > 1, // Very small threshold
        canScrollRight: scrollLeft < maxScrollLeft - 1,
        isScrolling: false
      });
    });
  }, []);

  const scroll = useCallback((direction: "left" | "right") => {
    const element = scrollRef.current;
    if (!element) return;

    setScrollState(prev => ({ ...prev, isScrolling: true }));

    const scrollAmount = 280;
    const targetScrollLeft = direction === "left" 
      ? Math.max(0, element.scrollLeft - scrollAmount)
      : element.scrollLeft + scrollAmount;

    element.scrollTo({
      left: targetScrollLeft,
      behavior: "smooth",
    });

    // Update state after scroll animation completes
    setTimeout(() => {
      updateScrollState();
    }, 300);
  }, [updateScrollState]);

  // Fixed: Debounced scroll handler using ref
  const handleScroll = useCallback(() => {
    if (scrollState.isScrolling) return;
    
    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }
    
    scrollTimeoutRef.current = window.setTimeout(() => {
      updateScrollState();
    }, 50);
  }, [updateScrollState, scrollState.isScrolling]);

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;

    // Initial state check
    const initialCheck = setTimeout(() => {
      updateScrollState();
    }, 100);

    // Add event listeners
    element.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", updateScrollState);

    return () => {
      clearTimeout(initialCheck);
      // Fixed: Clear timeout using ref
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      element.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [handleScroll, updateScrollState]);

  // Update when favorites change
  useEffect(() => {
    if (favorites.length > 0) {
      const timer = setTimeout(() => {
        updateScrollState();
      }, 200);
      return () => clearTimeout(timer);
    }
  }, [favorites.length, updateScrollState]);

  if (loading) {
    return (
      <Card className="w-full">
        <CardContent className="p-6">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <p className="mt-4 text-muted-foreground">Loading favorites...</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader className="pb-4">
        <CardTitle className="text-xl font-semibold text-gray-900">
          My Favorites
        </CardTitle>
      </CardHeader>

      <CardContent className="p-0 pb-6">
        {favorites.length === 0 ? (
          <EmptyState
            title="No favorites yet"
            description="Tap the heart on any gift you love and BIGGY will keep it safe here."
            action={
              <Button asChild variant="outline">
                <Link to="/products">Explore gifts</Link>
              </Button>
            }
          />
        ) : (
          <div className="relative px-6">
            <div className="relative">
              {/* Scrollable Container */}
              <div
                ref={scrollRef}
                className="flex gap-4 overflow-x-auto scrollbar-hide scroll-smooth pt-2 pb-3"
                style={{
                  scrollbarWidth: 'none',
                  msOverflowStyle: 'none',
                }}
              >
                {favorites.map((product, index) => (
                  <div
                    key={`favorite-${product.id}-${index}`}
                    className="flex-shrink-0 w-[260px] stagger-item"
                    style={{ ["--i" as string]: index }}
                  >
                    <FavoriteCard
                      product={product}
                      onAddToCart={handleAddToCart}
                      onRemoveFromFavorites={handleRemoveFromFavorites}
                    />
                  </div>
                ))}
              </div>

              {/* Navigation Arrows */}
<div className="absolute inset-0 flex justify-between items-center px-2">
  {/* Left Arrow */}
  <div
    className={`transition-all duration-300 ${
      scrollState.canScrollLeft
        ? "opacity-100 scale-100"
        : "opacity-0 scale-90 pointer-events-none"
    }`}
  >
    <button
      onClick={() => scroll("left")}
      className="bg-white border border-gray-200 shadow-lg rounded-full p-3 hover:bg-gray-50 hover:shadow-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
      aria-label="Scroll left"
      type="button"
    >
      <ChevronLeft className="h-5 w-5 text-gray-700" />
    </button>
  </div>

  {/* Right Arrow */}
  <div
    className={`transition-all duration-300 ${
      scrollState.canScrollRight
        ? "opacity-100 scale-100"
        : "opacity-0 scale-90 pointer-events-none"
    }`}
  >
    <button
      onClick={() => scroll("right")}
      className="bg-white border border-gray-200 shadow-lg rounded-full p-3 hover:bg-gray-50 hover:shadow-xl transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-600 focus:ring-offset-2"
      aria-label="Scroll right"
      type="button"
    >
      <ChevronRight className="h-5 w-5 text-gray-700" />
    </button>
  </div>

              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FavoritesSection;
