import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";
import { flyToCart, tieRibbon, unwrapGift } from "@/lib/celebrate";
import { RibbonParts, UnwrapGiftIcon } from "./gift-cta";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-[color,background-color,border-color,box-shadow,transform] duration-200 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover hover:shadow-md",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        corporate: "bg-primary text-primary-foreground hover:bg-primary-hover hover:shadow-md",
         "corporate-outline":
    "border-2 border-primary text-primary bg-transparent hover:bg-primary hover:text-primary-foreground",

      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

/**
 * Gift CTA effect (see lib/celebrate.ts):
 * - unwrap: gift icon whose lid pops off with confetti (hero / marketing CTAs)
 * - ribbon: ribbon wraps on hover, bow ties on click (checkout / submit)
 * - fly:    a gift flies into the navbar cart (Add to Cart)
 */
export type GiftEffect = "unwrap" | "ribbon" | "fly";

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  gift?: GiftEffect;
  /** Run the gift effect on click (default). Set false to trigger it yourself, e.g. after validation. */
  giftOnClick?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, gift, giftOnClick = true, onClick, children, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    const useGift = !!gift && !asChild;

    const handleClick = (e: React.MouseEvent<HTMLButtonElement>) => {
      if (useGift && giftOnClick) {
        const el = e.currentTarget;
        if (gift === "unwrap") unwrapGift(el);
        else if (gift === "ribbon") tieRibbon(el);
        else flyToCart(el);
      }
      onClick?.(e);
    };

    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }), useGift && `gift-btn gift-${gift}`)}
        ref={ref}
        onClick={useGift ? handleClick : onClick}
        {...props}
      >
        {useGift ? (
          <>
            {gift === "unwrap" && <UnwrapGiftIcon />}
            {children}
            {gift === "ribbon" && <RibbonParts />}
          </>
        ) : (
          children
        )}
      </Comp>
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
