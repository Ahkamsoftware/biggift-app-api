import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { X, Filter, Search } from 'lucide-react';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Slider } from '../ui/slider';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { RootState } from '../../lib/store';
import { setFilters, clearFilters } from '../../lib/features/productsSlice';
import { CategorySection } from './CategorySection';
import { FILTER_CATEGORIES } from '@/data/filterCategory';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible';


interface FilterSidebarProps {
  className?: string;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({ className = "" }) => {
  const dispatch = useDispatch();
  const filters = useSelector((state: RootState) => state.products.filters);
  const products = useSelector((state: RootState) => state.products.products);
  const [openCategory, setOpenCategory] = useState<string>('apparels');
  const [priceMin, setPriceMin] = useState<string>('');
  const [priceMax, setPriceMax] = useState<string>('');

  const handlePriceRangeChange = (value: number[]) => {
    dispatch(setFilters({ priceRange: [value[0], value[1]] }));
  };

  const handlePriceSearch = () => {
    const min = parseInt(priceMin) || 0;
    const max = parseInt(priceMax) || 5000;
    dispatch(setFilters({ priceRange: [Math.min(min, max), Math.max(min, max)] }));
  };

  const getFilterCount = () => {
    let count = 0;

    // Count category filters
    Object.values(filters.categoryFilters).forEach(categoryFilter => {
      if (categoryFilter) {
        Object.values(categoryFilter).forEach(filterArray => {
          if (Array.isArray(filterArray)) {
            count += filterArray.length;
          } else if (typeof filterArray === 'boolean' && filterArray) {
            count += 1;
          }
        });
      }
    });

    // Count price and search filters
    if (filters.priceRange[0] > 0 || filters.priceRange[1] < 5000) count++;
    if (filters.searchQuery) count++;

    return count;
  };

  const handleCategoryToggle = (categoryId: string) => {
    setOpenCategory(openCategory === categoryId ? '' : categoryId);
  };

  const maxPrice = Math.max(...products.map(p => p.price), 5000);
  const minPrice = Math.min(...products.map(p => p.price), 0);

  return (
    <div className={`w-80 bg-background border-r border-border ${className}`}>
      <div >
        {/* Header */}



        <div className="space-y-1">
          {/* Price Range */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Set Price Range</CardTitle>
            </CardHeader>
            <CardContent className="pt-0 space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Min - 100"
                  value={priceMin}
                  onChange={(e) => setPriceMin(e.target.value)}
                  inputMode="numeric"
                  className="flex-1 h-10 rounded-xl text-sm border-gray-300 focus-visible:ring-0 focus-visible:ring-offset-0"
                />
                <Input
                  placeholder="Max - 5000"
                  value={priceMax}
                  onChange={(e) => setPriceMax(e.target.value)}
                  inputMode="numeric"
                  className="flex-1 h-10 rounded-xl text-sm border-gray-300 focus-visible:ring-0 focus-visible:ring-offset-0"
                />
              </div>

              <Button
                onClick={handlePriceSearch}
                className="h-10 w-full rounded-xl border border-gray-300 bg-transparent text-gray-800 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200"
              >
                Search
              </Button>
            </CardContent>
          </Card>

          {/* Category Sections */}
          <div className="space-y-2">
          <div className="font-semibold">Category</div>
            {FILTER_CATEGORIES.map((category) => (
              <CategorySection
                key={category.id}
                category={category}
                isOpen={openCategory === category.id}
                onToggle={() => handleCategoryToggle(category.id)}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};