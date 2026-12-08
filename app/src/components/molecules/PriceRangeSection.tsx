// PriceRangeSection.tsx
import React from 'react';
import { Plus, Minus } from 'lucide-react';
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from '@/components/ui/collapsible';
import { Input } from '@/components/ui/input';
import Button from '@/components/atoms/Button';

type Props = {
  open: boolean;
  onToggle: () => void;
  priceMin: string;
  priceMax: string;
  setPriceMin: (v: string) => void;
  setPriceMax: (v: string) => void;
  onSearch: () => void;
};

const PriceRangeSection: React.FC<Props> = ({
  open,
  onToggle,
  priceMin,
  priceMax,
  setPriceMin,
  setPriceMax,
  onSearch,
}) => {
  return (
    <div className="rounded-2xl border border-gray-200 p-4 shadow-sm">
      <h3 className="mb-3 text-base font-semibold text-gray-900">Set Price Range</h3>
      <Collapsible open={open} onOpenChange={onToggle}>
        <CollapsibleTrigger className="sr-only">
          Toggle
        </CollapsibleTrigger>

        <CollapsibleContent className="space-y-3 data-[state=open]:animate-slideDown data-[state=closed]:animate-slideUp">
          <div className="flex gap-2">
            <Input
              placeholder="Min - 100"
              value={priceMin}
              onChange={(e) => setPriceMin(e.target.value)}
              className="flex-1 h-10 rounded-xl text-sm border-gray-300 focus-visible:ring-0 focus-visible:ring-offset-0"
              inputMode="numeric"
            />
            <Input
              placeholder="Max - 5000"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
              className="flex-1 h-10 rounded-xl text-sm border-gray-300 focus-visible:ring-0 focus-visible:ring-offset-0"
              inputMode="numeric"
            />
          </div>

          <Button
            onClick={onSearch}
            className="h-9 w-full rounded-xl bg-brand-600 text-white hover:bg-brand-600"
          >
            Search
          </Button>
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
};

export default PriceRangeSection;
