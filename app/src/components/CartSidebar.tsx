import { EmptyState } from "@/components/feedback/EmptyState";
import React, { useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { getRole, loginUrl } from "@/lib/session";
import { CheckoutDialog } from "@/components/checkout/CheckoutDialog";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { ShoppingCart } from "lucide-react";
import type { AppDispatch, RootState } from "@/lib/store";
import { removeCartItem, setCartItemQuantity, clearCart, type CartItem } from "@/lib/features/cartSlice";
import { useToast } from "../hooks/use-toast";
import CartItemRow from "./CartItemRow";
import CartSummary from "./CartSummary";
import { bumpCart, isFlyingToCart } from "@/lib/celebrate";

const CartSidebar = () => {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [isOpen, setIsOpen] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);

  const items = useSelector((state: RootState) => state.cart.items);
  const token = useSelector((state: RootState) => state.authentication.token);
  const role = token ? getRole() : null;
  const isLoggedIn = !!role;
  const canCheckout = role === "customer" || role === "employee";

  // Coming back from login with ?cart=1: reopen the cart where the user left it.
  useEffect(() => {
    if (searchParams.get("cart") === "1") {
      setIsOpen(true);
      const next = new URLSearchParams(searchParams);
      next.delete("cart");
      setSearchParams(next, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  const goToLogin = () => {
    const params = new URLSearchParams(location.search);
    params.set("cart", "1");
    setIsOpen(false);
    navigate(loginUrl("customer", `${location.pathname}?${params.toString()}`));
  };

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  // Bounce the cart when its count goes up. A gift flying in bumps it on landing instead.
  const prevTotal = useRef(totalItems);
  useEffect(() => {
    if (totalItems > prevTotal.current && !isFlyingToCart()) bumpCart();
    prevTotal.current = totalItems;
  }, [totalItems]);
  const totalPrice = items.reduce(
    (sum, item) => sum + (item.product.price + item.customizationFee) * item.quantity,
    0
  );

  const runCartAction = async (action: Promise<unknown>, failMessage: string) => {
    try {
      await action;
    } catch {
      toast({ title: failMessage, description: "Please try again.", variant: "destructive" });
    }
  };

  const handleUpdateQuantity = (item: CartItem, quantity: number) => {
    void runCartAction(
      dispatch(setCartItemQuantity({ id: item.id, productId: item.product.id, customization: item.customization, quantity })).unwrap(),
      "Couldn't update quantity"
    );
  };

  const handleRemove = (item: CartItem) => {
    void runCartAction(
      dispatch(removeCartItem({ id: item.id, productId: item.product.id, customization: item.customization })).unwrap(),
      "Couldn't remove item"
    );
  };

  const handleClearCart = () => {
    void runCartAction(dispatch(clearCart()).unwrap(), "Couldn't clear the cart");
  };

  const handleCheckout = () => {
    if (items.length === 0) return;
    if (!isLoggedIn) {
      toast({
        title: "Login Required",
        description: "Please log in to check out. Your cart will be kept.",
      });
      goToLogin();
      return;
    }
    if (!canCheckout) {
      toast({
        title: "Use a shopper account to order",
        description: "Admin and client-admin accounts can't place orders. Sign in with a customer or employee account.",
        variant: "destructive",
      });
      return;
    }
    setCheckoutOpen(true);
  };

  const handleDownloadPDF = async () => {
    if (!isLoggedIn) {
      toast({
        title: "Login Required",
        description: "Please login to download your customization PDF.",
        variant: "destructive",
      });
      goToLogin();
      return;
    }

    const pdfItems = items.map((item) => ({
      id: item.product.id,
      name: item.product.name,
      price: item.product.price + item.customizationFee,
      image: item.product.image || "",
      quantity: item.quantity,
    }));
    try {
      // jsPDF is large; load it only when someone actually asks for a PDF.
      const { generateCartPDF } = await import("@/utils/pdfGenerator");
      generateCartPDF(
        pdfItems,
        () => totalItems,
        () => totalPrice
      );
    } catch {
      toast({
        title: "Couldn't create the PDF",
        description: "Please check your connection and try again.",
        variant: "destructive",
      });
    }
  };

  return (
    <>
    <CheckoutDialog
      open={checkoutOpen}
      onOpenChange={setCheckoutOpen}
      onOrderPlaced={() => setIsOpen(false)}
    />
    <Sheet open={isOpen} onOpenChange={setIsOpen}>
      <SheetTrigger asChild>
        <button
          type="button"
          data-cart-target
          aria-label={totalItems > 0 ? `Cart, ${totalItems} item${totalItems === 1 ? "" : "s"}` : "Cart"}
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
              className="cart-badge absolute -top-2 -right-2 bg-brand-600 text-white rounded-full h-5 w-5 flex items-center justify-center p-0 text-xs font-semibold shadow-md"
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
            <EmptyState
              className="h-56 py-0"
              title="Your cart is empty"
              description="BIGGY is waiting to wrap your first gift."
            />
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
    </>
  );
};

export default CartSidebar;
