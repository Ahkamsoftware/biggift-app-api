import React, { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ShoppingCart } from "lucide-react";
import { RootState } from "@/lib/store";
import { updateLocalQuantity, removeCartItem, clearLocalCart } from "@/lib/features/cartSlice";
import { generateCartPDF } from "@/utils/pdfGenerator";
import { CustomizationOptions } from "@/api/api";
import { useToast } from "../hooks/use-toast";
import CartItemRow from "./CartItemRow";
import CartSummary from "./CartSummary";

const CartSidebar = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);

  const items = useSelector((state: RootState) => state.cart.items);
  const { normalUser, token } = useSelector((state: RootState) => state.authentication);
  const isLoggedIn = !!token || !!normalUser;

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);
  const totalPrice = items.reduce(
    (sum, item) => sum + (item.product.price + item.customizationFee) * item.quantity,
    0
  );

  const handleUpdateQuantity = (
    productId: number,
    customization: CustomizationOptions | undefined,
    quantity: number
  ) => {
    dispatch(updateLocalQuantity({ productId, customization, quantity }));
  };

  const handleRemove = (item: any) => {
    dispatch(removeCartItem({ id: item.id, productId: item.product.id, customization: item.customization }) as any);
  };

  const handleClearCart = () => {
    dispatch(clearLocalCart());
  };

  const handleCheckout = () => {
    if (!isLoggedIn) {
      toast({
        title: "Login Required",
        description: "Please login to proceed to checkout.",
        variant: "destructive",
      });
      setIsOpen(false);
      navigate("/login/normal");
      return;
    }

    toast({
      title: "Proceeding to Payment",
      description: "Redirecting you to the secure payment page...",
    });
  };

  const handleDownloadPDF = () => {
    if (!isLoggedIn) {
      toast({
        title: "Login Required",
        description: "Please login to download your customization PDF.",
        variant: "destructive",
      });
      setIsOpen(false);
      navigate("/login/normal");
      return;
    }

    const pdfItems = items.map((item) => ({
      id: item.product.id,
      name: item.product.name,
      price: item.product.price + item.customizationFee,
      image: item.product.image || "",
      quantity: item.quantity,
    }));
    generateCartPDF(
      pdfItems,
      () => totalItems,
      () => totalPrice
    );
  };

  return (
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <button
          className="
            relative
            p-2 
            text-gray-900 hover:text-brand-600 
            transition-all duration-300 
            border border-gray-400/30 rounded-sm 
            backdrop-blur-sm bg-white/20 
            hover:bg-white/40 hover:border-brand-600/30
            hover:scale-110 hover:shadow-lg 
            transform
            flex items-center justify-center
          "
        >
          <ShoppingCart className="h-6 w-6" />
          {totalItems > 0 && (
            <span
              className="absolute -top-2 -right-2 bg-brand-600 text-white rounded-full h-5 w-5 flex items-center justify-center p-0 text-xs font-semibold shadow-md"
            >
              {totalItems}
            </span>
          )}
        </button>
      </SheetTrigger>
      <SheetContent className="w-[300px] sm:w-[400px] lg:w-[540px] flex flex-col h-full">
        <SheetHeader className="pb-4 border-b">
          <SheetTitle className="text-base sm:text-lg font-bold">
            Shopping Cart ({totalItems} {totalItems === 1 ? "item" : "items"})
          </SheetTitle>
        </SheetHeader>
        <div className="flex-1 overflow-y-auto py-4 space-y-4">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-center">
              <ShoppingCart className="h-10 w-10 text-muted-foreground/60 mb-2" />
              <p className="text-muted-foreground py-2 text-sm sm:text-base">
                Your cart is empty
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {items.map((item) => {
                const uniqueKey = `${item.product.id}-${JSON.stringify(item.customization)}`;
                return (
                  <CartItemRow
                    key={uniqueKey}
                    item={item}
                    onUpdateQuantity={handleUpdateQuantity}
                    onRemove={handleRemove}
                  />
                );
              })}
            </div>
          )}
        </div>
        {items.length > 0 && (
          <CartSummary
            totalPrice={totalPrice}
            onDownloadPDF={handleDownloadPDF}
            onClearCart={handleClearCart}
            onCheckout={handleCheckout}
          />
        )}
      </SheetContent>
    </Sheet>
  );
};

export default CartSidebar;
