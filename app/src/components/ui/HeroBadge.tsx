import React from 'react'
import { Gift, Sparkles, CircleDot, Package, Box, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils'
// import cartIcon from "../../assets/images/cart-icon.svg"
import ballon from "../../assets/images/ballon.svg";
import thread from "../../assets/images/thread.svg";

interface HeroBadgeProps {
  text: string
  icon?: LucideIcon
  color?: 'red' | 'blue' | 'green' | 'yellow'
  className?: string
  showDecorations?: boolean
}

type IconItem = {
  type?: 'icon';
  Icon: LucideIcon;
  className: string;
  fill: string;
  style: React.CSSProperties;
}

type ImageItem = {
  type: 'image';
  src: string;
  alt: string;
  className: string;
  style: React.CSSProperties;
}

type BgIconItem = IconItem | ImageItem;

export function HeroBadge({ 
  text, 
  icon: Icon, 
  color = 'red', 
  className,
  showDecorations = true 
}: HeroBadgeProps) {
  
  const bgIcons: BgIconItem[] = [
    // Top left corner - Large Gift
    { 
      type: 'icon',
      Icon: Gift, 
      className: "absolute -top-8 -left-14 w-10 h-10 animate-bounce text-brand-600 opacity-60", 
      fill: "#ef4444",
      style: { animationDelay: "0s" }
    },
    
    // Top center-left - Colorful Sparkles/Confetti
    // { 
    //   type: 'icon',
    //   Icon: Sparkles, 
    //   className: "absolute top-8 left-[30%] w-8 h-8 animate-pulse text-pink-400", 
    //   fill: "#f472b6",
    //   style: { animationDelay: "0.3s" }
    // },
    
    // Top center-right - Balloon
 
       { 
      type: "image",
      src: ballon,
      alt: "Decorative Logo",
      className: "absolute top-10 right-[20%] w-9 h-9 animate-bounce text-brand-600", 
      style: { animationDelay: "1.3s" }
    },
    // Top right corner - Package/Card
    { 
      type: 'icon',
      Icon: Gift, 
      className: "absolute -top-4 -right-5 w-10 h-10 animate-bounce text-brand-600 opacity-20", 
      fill: "#ef4444",
      style: { animationDelay: "1s" }
    },
    
    // Bottom center - Custom Four Dot SVG
    { 
      type: "image",
      src: "/lovable-uploads/four_dot.svg",
      alt: "Decorative Logo",
      className: "absolute bottom-20 left-[45%] h-1.5 w-1.5 sm:h-2 sm:w-2 md:h-4 md:w-4 lg:h-5 lg:w-5 animate-bounce opacity-60",
      style: { animationDelay: "1.3s" }
    },
    { 
      type: "image",
      src: thread,
      alt: "Decorative Logo",
      className: "absolute bottom-20 left-[55%] h-3 w-3 sm:h-2 sm:w-2 md:h-4 md:w-4 lg:h-5 lg:w-5 animate-bounce ",
      style: { animationDelay: "1.3s" }
    },
    //  { 
    //   type: 'icon',
    //   Icon: Gift, 
    //   className: "absolute bottom-20 left-[55%] h-1.5 w-1.5 sm:h-2 sm:w-2 md:h-4 md:w-4 lg:h-5 lg:w-5 animate-bounce opacity-60",
    //   fill: "#ef4444",
    //   style: { animationDelay: "1s" }
    // },
    // Bottom right - Small Box
    // { 
    //   type: 'icon',
    //   Icon: Box, 
    //   className: "absolute bottom-12 -right-12 w-10 h-10 animate-bounce text-brand-600 opacity-60", 
    //   fill: "#ef4444",
    //   style: { animationDelay: "1.6s" }
    // }
  ];

  return (
    <div className="relative w-full">
      {/* Floating background decorative icons - OUTSIDE badge */}
      {showDecorations && (
        <>
          {bgIcons.map((item, idx) => {
            // Render image type
            if (item.type === "image") {
              return (
                <img
                  key={`bg-icon-${idx}`}
                  src={item.src}
                  alt={item.alt}
                  className={item.className}
                  style={item.style}
                />
              );
            }
            
            // Render icon type
            const { Icon: BgIcon, className: iconClass, fill, style } = item;
            return (
              <BgIcon 
                key={`bg-icon-${idx}`}
                className={iconClass}
                // fill={fill}
                style={style}
                aria-hidden="true"
              />
            );
          })}
        </>
      )}
      
      {/* Badge content */}
      <div className={cn(
        'relative inline-flex items-center gap-1 sm:gap-2 rounded-full px-2 sm:px-3 md:px-4 py-1 sm:py-1.5 md:py-2 text-xs sm:text-sm font-semibold',
        {
          'bg-brand-50 text-brand-600 border border-brand-100': color === 'red',
          'bg-blue-50 text-blue-600 border border-blue-200': color === 'blue',
          'bg-green-50 text-green-600 border border-green-200': color === 'green',
          'bg-yellow-50 text-yellow-600 border border-yellow-200': color === 'yellow',
        },
        className
      )}>
        {Icon && <Icon className="h-3 w-3 sm:h-4 sm:w-4" aria-hidden="true" />}
        <span className="whitespace-nowrap">{text}</span>
        <div className="flex items-center gap-1">
          <img
            src="/lovable-uploads/corporate_star.svg"
            alt="Corporate Star"
            className="h-3 w-3 sm:h-4 sm:w-4"
          />
        </div>
      </div>
    </div>
  )
}
