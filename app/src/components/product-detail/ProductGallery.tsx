import { useState } from 'react';
import { Heart } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FeatureBadges } from './FeatureBadges';

interface ProductGalleryProps {
  images: string[];
  activeImageIndex: number;
  onImageChange: (index: number) => void;
  isBestseller?: boolean;
}

export const ProductGallery = ({ 
  images, 
  activeImageIndex, 
  onImageChange, 
  isBestseller = true 
}: ProductGalleryProps) => {
  const [isWishlisted, setIsWishlisted] = useState(false);

  return (
    <div className="space-y-4">
      {/* Main Image */}
    <div className="relative aspect-square rounded-[4px] overflow-hidden bg-muted">
      {/* Bestseller Badge (with little curve) */}
      {isBestseller && (
        <Badge className="absolute top-4 left-4 z-10 bg-destructive text-destructive-foreground rounded-[4px] px-3 py-1">
          Bestseller
        </Badge>
      )}

      {/* Wishlist Button (circle) */}
      <Button aria-label="Toggle favourite"
        variant="outline"
        size="icon"
        className="absolute top-4 right-4 z-10 rounded-full bg-background/80 backdrop-blur-sm"
        onClick={() => setIsWishlisted(!isWishlisted)}
      >
        <Heart
          className={`h-4 w-4 transition ${
            isWishlisted ? "fill-current text-destructive" : ""
          }`}
        />
      </Button>
        <img
          src={images[activeImageIndex]}
          alt="Product main view"
          className="w-full h-full object-cover"
          onError={(e) => {
            e.currentTarget.src = '/placeholder.svg';
          }}
        />
      </div>

    <div className="grid grid-cols-2 gap-6">
  
</div>

    </div>
  );
};