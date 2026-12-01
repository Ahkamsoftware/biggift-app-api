import React, { useRef, useState, useEffect } from 'react';
import StoreGlimpseCard from './StoreGlimpseCard';
import { BrandStore } from '../../lib/features/brandStorreSlice';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface StoreCarouselProps {
  stores: BrandStore[];
}

const StoreCarousel: React.FC<StoreCarouselProps> = ({ stores }) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  const checkForScrollPosition = () => {
    if (!scrollRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollRef.current;
    setCanScrollLeft(scrollLeft > 0);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 1);
  };

  useEffect(() => {
    checkForScrollPosition();
    const container = scrollRef.current;
    if (!container) return;

    container.addEventListener('scroll', checkForScrollPosition);
    window.addEventListener('resize', checkForScrollPosition);

    return () => {
      container.removeEventListener('scroll', checkForScrollPosition);
      window.removeEventListener('resize', checkForScrollPosition);
    };
  }, []);

  const scroll = (direction: 'left' | 'right') => {
    if (scrollRef.current) {
      const { clientWidth } = scrollRef.current;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -clientWidth : clientWidth,
        behavior: 'smooth',
      });
    }
  };

  return (
    <div className="relative">
      {/* Left Arrow */}
      {canScrollLeft && (
        <button
          onClick={() => scroll('left')}
          className="absolute left-2 top-1/2 -translate-y-1/2 z-10 bg-white shadow-lg rounded-full p-2 hover:bg-gray-100 transition"
          aria-label="Scroll left"
        >
          <ChevronLeft className="w-6 h-6 text-gray-700" />
        </button>
      )}

      {/* Scrollable Row */}
     <div
  ref={scrollRef}
  className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory px-10 scrollbar-hide"
  style={{ scrollBehavior: 'smooth', overflowY: 'hidden' ,overflowX :'hidden'}}
>
  {stores.map((store) => (
    <div key={store.id}  className="snap-start flex-shrink-0 w-[85%] sm:w-[60%] md:w-[45%] lg:w-1/3">
      <StoreGlimpseCard store={store} />
    </div>
  ))}
</div>

      {/* Right Arrow */}
      {canScrollRight && (
        <button
          onClick={() => scroll('right')}
          className="absolute right-2 top-1/2 -translate-y-1/2 z-10 bg-white shadow-lg rounded-full p-2 hover:bg-gray-100 transition"
          aria-label="Scroll right"
        >
          <ChevronRight className="w-6 h-6 text-gray-700" />
        </button>
      )}
    </div>
  );
};

export default StoreCarousel;
