import React from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { ShoppingCart, Eye } from 'lucide-react';
import { Button } from '../ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { Separator } from '../ui/separator';
import { RootState } from '../../lib/store';
import { addToCart } from '../../lib/features/cartSlice';
import { useToast } from '../../hooks/use-toast';
import { setIsPreviewOpen } from '../../lib/features/customizationSlice';

interface CustomizationSummaryProps {
  productPrice: number;
  productName: string;
}

export const CustomizationSummary: React.FC<CustomizationSummaryProps> = ({
  productPrice,
  productName,
}) => {
  const dispatch = useDispatch();
  const { toast } = useToast();
  
  const customization = useSelector((state: RootState) => state.customization);
  const product = useSelector((state: RootState) => 
    state.products.products.find(p => p.id === customization.productId)
  );

  const customizationFee = customization.customizationFee;
  const totalPrice = productPrice + customizationFee;

  const handlePreview = () => {
    dispatch(setIsPreviewOpen(true));
  };

  const handleSaveDesign = () => {
    toast({
      title: "Design Saved",
      description: "Your customization has been saved successfully.",
    });
  };

  const handleAddToCart = () => {
    if (!product) return;

    const customizationOptions = {
      logo: customization.logo,
      customText: customization.customText,
      fontStyle: customization.fontStyle,
      textColor: customization.textColor,
      previewMode: customization.previewMode,
      zones: customization.zones,
    };

    dispatch(addToCart({
      product,
      customization: customizationOptions,
      customizationFee,
    }));

    toast({
      title: "Added to Cart",
      description: `${productName} with customizations has been added to your cart.`,
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Customization Summary</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span>Product Price:</span>
            <span>₹{productPrice.toLocaleString()}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span>Customization Fee:</span>
            <span className="text-corporate-red font-medium">+₹{customizationFee}</span>
          </div>
          <Separator />
          <div className="flex justify-between font-semibold">
            <span>Total Price:</span>
            <span>₹{totalPrice.toLocaleString()}</span>
          </div>
        </div>

        <div className="text-xs text-muted-foreground bg-muted/30 p-3 rounded">
          <p className="font-medium mb-1">Includes:</p>
          <ul className="space-y-1">
            <li>• Logo printing + Text customization</li>
            <li>• High-quality printing</li>
            <li>• Professional finishing</li>
          </ul>
        </div>

        <div className="space-y-2">
          <Button
            variant="outline"
            onClick={handlePreview}
            className="w-full"
          >
            <Eye className="h-4 w-4 mr-2" />
            Preview
          </Button>
          
          <Button
            variant="secondary"
            onClick={handleSaveDesign}
            className="w-full"
          >
            Save Design
          </Button>
          
          <Button
            variant="corporate"
            onClick={handleAddToCart}
            className="w-full"
            disabled={!product}
          >
            <ShoppingCart className="h-4 w-4 mr-2" />
            Add To Cart - ₹{totalPrice.toLocaleString()}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};