import React from 'react';
import { Card } from '../ui/card';
import { Button } from '../ui/button';
import { FavoriteProduct } from '../../types/Profile';
import { Eye, Trash2 } from 'lucide-react';

interface FavoriteCardProps {
  product: FavoriteProduct;
  onAddToCart: (product: FavoriteProduct) => void;
  onRemoveFromFavorites: (productId: number) => void;
}

const FavoriteCard: React.FC<FavoriteCardProps> = ({
  product,
  onAddToCart,
  onRemoveFromFavorites,
}) => {
  return (
    <Card interactive className="group overflow-hidden rounded-[16px] border shadow-sm">
      {/* Image */}
      <div className="relative overflow-hidden">
        <img
          src={product.image || "/placeholder.svg"}
          alt={product.name}
          className="card-zoom w-full h-40 object-cover"
          onError={(e) => {
            e.currentTarget.src = "/placeholder.svg";
          }}
        />
      </div>

      {/* Product info with delete button on right */}
      <div className="p-3 flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <h3 className="font-medium text-gray-800 line-clamp-1">
            {product.name}
          </h3>
          <p className="text-brand-600 font-semibold text-lg">₹ {product.price}</p>
        </div>

        <button aria-label="Delete"
          onClick={() => onRemoveFromFavorites(product.id)}
          className="bg-white rounded-full p-2 shadow hover:bg-gray-100"
        >
          <Trash2 className="h-4 w-4 text-destructive" />
        </button>
      </div>

      {/* Actions */}
      <div className="flex items-center gap-2 p-3 border-t">
        <Button
          gift="fly"
          className="flex-1 bg-brand-600 hover:bg-brand-700 text-white"
          onClick={() => onAddToCart(product)}
          disabled={!product.inStock}
        >
          Add to Cart
        </Button>
        <Button aria-label="View" variant="outline" size="icon" className="shrink-0">
          <Eye className="h-4 w-4" />
        </Button>
      </div>
    </Card>
  );
};

export default FavoriteCard;
