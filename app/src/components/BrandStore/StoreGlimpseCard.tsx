import React from 'react';
import { BrandStore } from '../../lib/features/brandStorreSlice';

interface StoreGlimpseCardProps {
  store: BrandStore;
}

const StoreGlimpseCard: React.FC<StoreGlimpseCardProps> = ({ store }) => {
  return (
    <div className="h-full bg-card border border-border rounded-2xl overflow-hidden shadow-sm hover:shadow-lg transition-all duration-300 hover:scale-[1.02] flex flex-col">
      {/* Image + badge */}
      <div className="relative">
        <img
          src={store.image}
          alt={store.title}
          className="w-full h-48 object-cover"
        />
        <span className="absolute top-4 right-4 bg-white text-muted-foreground text-xs font-bold px-3 py-1 rounded-[8px] shadow-sm">
  Active Store
</span>

      </div>

      {/* Content */}
      <div className="p-6 flex flex-col flex-1">
        <h3 className="text-lg font-semibold text-foreground mb-2">{store.title}</h3>
        <p className="text-sm text-muted-foreground mb-4 leading-relaxed flex-1">
          {store.description}
        </p>

        {/* Key Features */}
        <div className="mb-5">
          <h4 className="text-sm font-medium text-foreground mb-2">Key Features:</h4>
          <div className="flex flex-wrap gap-2">
            {store.tags.map((tag, index) => (
              <span
                key={index}
                className="bg-brand-100 text-brand-600 px-3 py-1 rounded-full text-xs font-medium shadow-sm"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-3 gap-4 text-center mb-6">
          <div>
            <div className="text-lg font-bold text-foreground">{store.products}</div>
            <div className="text-xs text-muted-foreground">Products</div>
          </div>
          <div>
            <div className="text-lg font-bold text-foreground">{store.employees}</div>
            <div className="text-xs text-muted-foreground">Users</div>
          </div>
          <div>
            <div className="text-lg font-bold text-foreground">{store.satisfaction}</div>
            <div className="text-xs text-muted-foreground">Satisfaction</div>
          </div>
        </div>

     
      </div>
    </div>
  );
};

export default StoreGlimpseCard;
