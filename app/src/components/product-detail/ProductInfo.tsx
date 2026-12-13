import { Minus, Plus, Share2, ShoppingCart, Heart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useDispatch, useSelector } from 'react-redux';
import { RootState, AppDispatch } from '@/lib/store';
import { addToFavorites, removeFromFavorites } from '@/lib/features/favoritesSlice';
import { useToast } from '@/hooks/use-toast';
import { flyToCart, restartClass } from '@/lib/celebrate';
import FlipText from "@/motion/FlipText";

interface ProductInfoProps {
  productId: number;
  title: string;
  productCode: string;
  price: number;
  originalPrice: number;
  discount: number;
  stock: number;
  colors: string[];
  sizes: string[];
  selectedColor: string;
  selectedSize: string;
  quantity: number;
  onColorChange: (color: string) => void;
  onSizeChange: (size: string) => void;
  onQuantityChange: (quantity: number) => void;
  /** Return false when nothing was added (e.g. validation failed), so no gift flies. */
  onAddToCart: () => void | boolean;
  onCustomize: () => void;
}

export const ProductInfo = ({
  productId,
  title,
  productCode,
  price,
  originalPrice,
  discount,
  stock,
  colors,
  sizes,
  selectedColor,
  selectedSize,
  quantity,
  onColorChange,
  onSizeChange,
  onQuantityChange,
  onAddToCart,
  onCustomize,
}: ProductInfoProps) => {
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  
  const { favorites } = useSelector((state: RootState) => state.favorites);
  const isFavorited = favorites.some(fav => fav.id === productId);

  const handleToggleFavorite = () => {
    if (isFavorited) {
      dispatch(removeFromFavorites(productId));
      toast({ title: "Removed from Favorites" });
    } else {
      dispatch(addToFavorites(productId));
      toast({ title: "Added to Favorites" });
    }
  };

  const colorMap: Record<string, string> = {
    Black: '#000000',
    Red: '#EF4444',
    White: '#FFFFFF',
    Blue: '#3B82F6',
    Gray: '#6B7280',
  };
  const sizeLabels = {
    S: "Small",
    M: "Medium",
    L: "Large",
    XL: "Extra Large",
  }
  return (
    <div className="space-y-6">
      {/* Title & Code */}
      <div>
        <FlipText as="h1" onMount className="text-3xl font-bold text-foreground mb-2">{title}</FlipText>
        <p className="text-muted-foreground">{productCode}</p>
      </div>

     {/* Price & Discount */}
      <div className="flex items-center gap-3">
        <span className="text-3xl font-bold text-foreground">₹{price}</span>
        <span className="text-lg text-muted-foreground line-through">
          ₹{originalPrice}
        </span>
        <Badge className="bg-gray-700 text-white rounded-md px-2 py-1">
          {discount}% OFF
        </Badge>
        <div className="ml-auto flex gap-2">
          <Button aria-label="Toggle favourite"
            variant="outline"
            size="icon"
            onClick={(e) => {
              restartClass(e.currentTarget, 'heart-pop');
              handleToggleFavorite();
            }}
            className={`rounded-md transition-colors ${
              isFavorited ? 'bg-brand-50 hover:bg-brand-100 border-brand-100' : ''
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorited ? 'fill-brand-600 text-brand-600' : ''}`} />
          </Button>
          <Button aria-label="Share"
            variant="outline"
            size="icon"
            className="rounded-md"
          >
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Stock Status */}
      <div className="flex items-center gap-2">
        <div className="w-2 h-2 bg-success-600 rounded-full"></div>
        <span className="text-sm font-medium text-success-600">
          In Stock ({stock} available)
        </span>
      </div>

      {/* Color Selection */}
      <div className="space-y-3">
        <h3 className="font-medium">Color: {selectedColor}</h3>
        <div className="flex gap-3">
          {colors.map((color) => (
            <button
              key={color}
              onClick={() => onColorChange(color)}
              className={`w-10 h-10 rounded-full border-2 flex items-center justify-center ${
                selectedColor === color
                  ? "border-brand-600"
                  : "border-gray-300"
              }`}
              style={{
                backgroundColor: colorMap[color] || color.toLowerCase(),
              }}
              title={color}
            />
          ))}
        </div>
      </div>

      {/* Size Selection */}
     <div className="space-y-3">
        <h3 className="font-medium">
          Size:{" "}
          <span className="text-muted-foreground">
            {sizeLabels[selectedSize] || selectedSize}
          </span>
        </h3>
        <div className="flex gap-3">
          {sizes.map((size) => (
            <button
              key={size}
              onClick={() => onSizeChange(size)}
              className={`px-4 py-2 text-sm font-medium rounded-md border transition-colors ${
                selectedSize === size
                  ? "bg-brand-600 text-white border-brand-600"
                  : "bg-white text-gray-700 border-gray-300"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Quantity */}
      <div className="space-y-3">
        <h3 className="font-medium">Quantity</h3>
        <div className="flex items-center gap-3">
          <div className="flex items-center border rounded-md">
            <Button aria-label="Decrease quantity"
              variant="ghost"
              size="icon"
              onClick={() => onQuantityChange(quantity - 1)}
              disabled={quantity <= 1}
              className="h-10 w-10"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="px-4 py-2 min-w-[3rem] text-center">
              {quantity}
            </span>
            <Button aria-label="Increase quantity"
              variant="ghost"
              size="icon"
              onClick={() => onQuantityChange(quantity + 1)}
              disabled={quantity >= stock}
              className="h-10 w-10"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex flex-col min-[360px]:flex-row gap-3">
        <Button
          gift="fly"
          giftOnClick={false}
          onClick={(e) => {
            const el = e.currentTarget;
            if (onAddToCart() !== false) flyToCart(el);
          }}
          className="w-full min-[360px]:w-auto min-[360px]:flex-1 bg-brand-600 hover:bg-brand-600 text-white"
          size="lg"
        >
          <ShoppingCart className="mr-2 h-4 w-4" />
          Add To Cart
        </Button>
        <Button
          onClick={onCustomize}
          variant="outline"
          size="lg"
          className="w-full min-[360px]:w-auto min-[360px]:flex-1"
        >
          Customize
        </Button>
      </div>
    </div>
  );
};