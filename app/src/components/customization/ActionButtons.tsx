import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch } from '@/lib/store';
import { Eye, Save, ShoppingCart } from 'lucide-react';
import { Button } from '../ui/button';
import { useToast } from '../ui/use-toast';
import { RootState } from '../../lib/store';
import { addToCart } from '../../lib/features/cartSlice';
import { apiService } from '../../api/api';
import { setIsPreviewOpen } from '../../lib/features/customizationSlice';

interface ActionButtonsProps {
  productId: number;
  productName: string;
  basePrice: number;
}

export const ActionButtons: React.FC<ActionButtonsProps> = ({
  productId,
  productName,
  basePrice,
}) => {
  const dispatch = useDispatch<AppDispatch>();
  const { toast } = useToast();
  const customization = useSelector((state: RootState) => state.customization);
  const product = useSelector((state: RootState) =>
    state.products.products.find(p => p.id === productId)
  );

  const computedTotalCustomizationFee = Object.values(customization.zones || {}).reduce((total, zone) => {
    if (zone.logo || (zone.customText && zone.customText.trim() !== '')) {
      return total + (zone.customizationPrice || 0);
    }
    return total;
  }, 0);

  const hasValidCustomization = Object.values(customization.zones || {}).some(
    zone => zone.logo || (zone.customText && zone.customText.trim() !== '')
  );

  const totalPrice = basePrice + computedTotalCustomizationFee;

  const handlePreview = () => {
    dispatch(setIsPreviewOpen(true));
  };

  const handleSaveDesign = async () => {
    if (!hasValidCustomization) return;
    try {
      await apiService.saveCustomization(productId, {
        logo: customization.logo,
        customText: customization.customText,
        fontStyle: customization.fontStyle,
        textColor: customization.textColor,
        color: customization.color,
        description: customization.description,
        previewMode: customization.previewMode,
        zones: customization.zones,
      });
      
      toast({
        title: "Design Saved",
        description: "Your customization has been saved successfully.",
      });
    } catch (error) {
      toast({
        title: "Save Error",
        description: "Failed to save design. Please try again.",
        variant: "destructive",
      });
    }
  };

  const handleAddToCart = async (withCustomization: boolean) => {
    if (!product) return;

    try {
      const cartPayload = {
        product,
        customization: withCustomization ? {
          logo: customization.logo,
          customText: customization.customText,
          fontStyle: customization.fontStyle,
          textColor: customization.textColor,
          color: customization.color,
          description: customization.description,
          previewMode: customization.previewMode,
          zones: customization.zones,
        } : undefined,
        customizationFee: withCustomization ? computedTotalCustomizationFee : 0,
      };

      dispatch(addToCart(cartPayload));

      toast({
        title: "Added to Cart",
        description: `${productName} ${withCustomization ? 'with customization ' : ''}has been added to your cart.`,
      });
    } catch (error) {
      toast({
        title: "Cart Error",
        description: "Failed to add item to cart. Please try again.",
        variant: "destructive",
      });
    }
  };

 return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" onClick={handlePreview} className="flex items-center gap-2">
          <Eye className="h-4 w-4" />
          Preview
        </Button>
        <Button 
          variant="outline" 
          onClick={handleSaveDesign} 
          disabled={!hasValidCustomization}
          className="flex items-center gap-2"
        >
          <Save className="h-4 w-4" />
          Save Design
        </Button>
      </div>

      <div className="space-y-3 pt-2">
        <Button
          gift="fly"
          onClick={() => handleAddToCart(false)}
          variant="outline"
          className="w-full border-primary text-primary hover:bg-primary/5"
          size="lg"
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          Add To Cart (No Customization) - ₹{basePrice}
        </Button>

        <Button
          gift="fly"
          onClick={() => handleAddToCart(true)}
          disabled={!hasValidCustomization}
          className="w-full bg-primary hover:bg-corporate-red/90 text-white"
          size="lg"
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          Add To Cart with Customization - ₹{totalPrice}
        </Button>
      </div>
    </div>
  );
};