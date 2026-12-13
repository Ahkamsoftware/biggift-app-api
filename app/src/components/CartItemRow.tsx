import React from "react";
import { Button } from "@/components/ui/button";
import { Plus, Minus, Trash2 } from "lucide-react";
import { CartItem } from "@/lib/features/cartSlice";
import { CustomizationOptions } from "@/api/api";

interface CartItemRowProps {
  item: CartItem;
  onUpdateQuantity: (item: CartItem, quantity: number) => void;
  onRemove: (item: CartItem) => void;
}

const CartItemRow = ({ item, onUpdateQuantity, onRemove }: CartItemRowProps) => {
  const totalPrice = item.product.price + item.customizationFee;

  return (
    <div className="flex items-start space-x-4 p-4 border rounded-xl bg-card hover:shadow-md transition-shadow animate-in fade-in-0 slide-in-from-right-4 duration-300 motion-reduce:animate-none">
      <div className="relative">
        <img
          src={
            Object.values(item.customization?.zones || {}).find((z) => z.mockupPreview)?.mockupPreview ||
            item.product.image || item.product.images?.front || "/placeholder.svg"
          }
          alt={item.product.name}
          className="w-16 h-16 object-cover rounded-lg border bg-muted"
        />
        {item.customizationFee > 0 && (
          <span className="absolute -top-2 -left-2 bg-corporate-red text-white text-xs px-1.5 py-0.5 rounded-full font-bold shadow-sm">
            Custom
          </span>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-sm text-foreground line-clamp-2 leading-tight">
          {item.product.name}
        </h4>
        <div className="flex items-baseline gap-2 mt-1">
          <span className="text-sm font-bold text-foreground">
            ₹{totalPrice.toLocaleString()}
          </span>
          {item.customizationFee > 0 && (
            <span className="text-xs text-muted-foreground line-through">
              ₹{item.product.price.toLocaleString()}
            </span>
          )}
        </div>

        {/* Customization Details Summary */}
        {item.customization && (
          <div className="text-xs text-muted-foreground mt-2 space-y-1.5 border-t pt-2 border-border/50">
            {item.customization.size && (
              <div className="flex justify-between">
                <span>Size:</span>
                <span className="font-medium text-foreground">{item.customization.size}</span>
              </div>
            )}
            {item.customization.color && (
              <div className="flex justify-between">
                <span>Color:</span>
                <span className="font-medium text-foreground">{item.customization.color}</span>
              </div>
            )}
            {item.customization.description && (
              <div className="bg-muted/40 p-2 rounded mt-1.5 border border-border/20 text-left">
                <span className="font-semibold text-xs text-muted-foreground block mb-0.5">Instructions:</span>
                <span className="font-medium text-foreground text-xs whitespace-pre-wrap leading-tight block">{item.customization.description}</span>
              </div>
            )}

            {/* Legacy/Standard non-zone customization */}
            {!item.customization.zones && (
              <>
                {item.customization.logo && (
                  <div className="flex justify-between items-center">
                    <span>Logo:</span>
                    <img
                      src={
                        typeof item.customization.logo === "string"
                          ? item.customization.logo
                          : undefined
                      }
                      className="w-5 h-5 object-contain border rounded bg-white"
                      alt="logo preview"
                    />
                  </div>
                )}
                {item.customization.customText && (
                  <div className="flex justify-between">
                    <span>Text:</span>
                    <span className="font-medium text-foreground truncate max-w-[120px]">
                      "{item.customization.customText}"
                    </span>
                  </div>
                )}
              </>
            )}

            {/* Zone-Specific Customizations */}
            {item.customization.zones &&
              Object.entries(item.customization.zones).map(([zoneName, zone]) => {
                const hasLogo = !!zone.logo;
                const hasText = !!zone.customText;
                if (!hasLogo && !hasText) return null;

                return (
                  <div key={zoneName} className="bg-muted/50 p-1.5 rounded space-y-1 mt-1">
                    <span className="font-bold text-xs uppercase text-corporate-red tracking-wider">
                      {zoneName} Area
                    </span>
                    <div className="space-y-1 pl-1">
                      {hasLogo && (
                        <div className="flex justify-between items-center text-xs">
                          <span>Logo:</span>
                          <img
                            src={typeof zone.logo === "string" ? zone.logo : undefined}
                            className="w-4 h-4 object-contain border rounded bg-white"
                            alt="logo preview"
                          />
                        </div>
                      )}
                      {hasText && (
                        <div className="flex justify-between text-xs">
                          <span>Text:</span>
                          <span className="font-medium text-foreground truncate max-w-[110px]">
                            "{zone.customText}"
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        )}
      </div>

      <div className="flex flex-col items-end justify-between h-full min-h-[70px] pl-2">
        <Button aria-label="Remove item"
          variant="ghost"
          size="icon"
          className="h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
          onClick={() => onRemove(item)}
        >
          <Trash2 className="h-4 w-4" />
        </Button>

        <div className="flex items-center bg-muted/80 rounded-lg p-0.5 border border-border/40 mt-auto">
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 rounded-md hover:bg-background"
            aria-label={`Decrease quantity of ${item.product.name}`}
            onClick={() => onUpdateQuantity(item, item.quantity - 1)}
          >
            <Minus className="h-3.5 w-3.5" />
          </Button>
          <span
            key={item.quantity}
            className="w-7 text-center text-xs font-semibold text-foreground animate-in zoom-in-50 fade-in-0 duration-200 motion-reduce:animate-none"
          >
            {item.quantity}
          </span>
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6 rounded-md hover:bg-background"
            aria-label={`Increase quantity of ${item.product.name}`}
            onClick={() => onUpdateQuantity(item, item.quantity + 1)}
          >
            <Plus className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    </div>
  );
};

export default CartItemRow;
