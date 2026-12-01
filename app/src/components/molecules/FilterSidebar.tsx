import React, { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Minus, Plus } from 'lucide-react';
import { RootState } from '@/lib/store';
import { setFilters } from '@/lib/features/productsSlice';
import Checkbox from '@/components/atoms/Checkbox';
import Input from '@/components/atoms/Input';
import Button from '@/components/atoms/Button';
import ClearFilter from './ClearFilter';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { FILTER_CATEGORIES } from '@/data/filterCategory';
import { CategorySection } from '../Product/CategorySection';
import { fetchPublicCategories } from '@/lib/features/categoriesSlice';
import { CategoryData } from '@/types/Filter';
import { useLocation } from 'react-router-dom';

const FilterSidebar: React.FC = () => {
  const dispatch = useDispatch<any>();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const rawUrlCategory = searchParams.get('category');
  const urlCategory = rawUrlCategory ? rawUrlCategory.toLowerCase() : null;

  const { products, filters } = useSelector((state: RootState) => state.products);
  const { detailedCategories } = useSelector((state: RootState) => state.categories);
  
  React.useEffect(() => {
    dispatch(fetchPublicCategories());
  }, [dispatch]);

  const [openCategory, setOpenCategory] = useState<string>(urlCategory || 'apparels');

  React.useEffect(() => {
    if (urlCategory) {
      setOpenCategory(urlCategory);
    }
  }, [urlCategory]);
  const [priceMin, setPriceMin] = useState(filters.priceRange[0].toString());
  const [priceMax, setPriceMax] = useState(filters.priceRange[1].toString());
  
  const [openSections, setOpenSections] = useState({
    price: true,
    category: true,
    brand: true,
    sleeveType: false,
    gender: false,
    stock: false,
    color: false,
  });

  // Extract unique filter options from products
  const uniqueCategories = [...new Set(products.map(p => p.category))];
  const uniqueBrands = [...new Set(products.map(p => p.brand))];
  const uniqueGenders = [...new Set(products.map(p => p.gender))];
  const uniqueColors = [...new Set(products.map(p => p.color))];
  const uniqueSleeveTypes = [...new Set(products.map(p => p.sleeve))].filter(type => type && type !== 'N/A');

  const handlePriceSearch = () => {
    const min = parseInt(priceMin) || 0;
    const max = parseInt(priceMax) || 10000;
    dispatch(setFilters({ priceRange: [min, max] }));
  };

  const toggleSection = (section: keyof typeof openSections) => {
    setOpenSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const colorMap: Record<string, string> = {
    black: '#000000',
    white: '#FFFFFF',
    blue: '#3B82F6',
    red: '#EF4444',
    green: '#10B981',
    yellow: '#F59E0B',
    orange: '#F97316',
    purple: '#8B5CF6',
    gray: '#6B7280',
    brown: '#92400E',
    pink: '#EC4899',
    navy: '#1E3A8A',
    silver: '#94A3B8',
    multi: '#000000',
  };
  const handleCategoryToggle = (categoryId: string) => {
    setOpenCategory(openCategory === categoryId ? '' : categoryId);
  };

  const dynamicCategories: CategoryData[] = detailedCategories.map(cat => {
    const staticMatch = FILTER_CATEGORIES.find(sc => sc.name.toLowerCase() === cat.name.toLowerCase() || sc.id === cat.slug);
    
    return {
      id: cat.slug,
      name: cat.name,
      subcategories: cat.subcategories?.map((sub: any) => sub.name) || [],
      brands: staticMatch?.brands || [],
      genders: staticMatch?.genders || [],
      colors: staticMatch?.colors || [],
      comingSoon: false,
    };
  });

  const categoriesToRender = dynamicCategories.length > 0 ? dynamicCategories : FILTER_CATEGORIES;

  return (
    <div className="w-72 bg-transparent border-r border-gray-200 min-h-screen">
    {/* Container 1: Clear Filter */}
    <div className="p-4 shadow-sm p-3">
      {/* <div className="rounded-2xl border border-gray-200 shadow-sm p-3"> */}
        <ClearFilter />
      {/* </div> */}
    </div>

    <div className="p-4 space-y-4">
      {/* Container 2: Price Range Card */}
      <div className="rounded-2xl border border-gray-200 shadow-sm p-4">
        <div className="mb-3 text-base font-semibold text-gray-900">Set Price Range</div>

        <Collapsible open={openSections.price} onOpenChange={() => toggleSection('price')}>
          {/* Keep trigger for a11y; we show the content to match screenshot */}
          <CollapsibleTrigger className="sr-only">Toggle</CollapsibleTrigger>

          <CollapsibleContent className="space-y-3 pb-1">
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
          </CollapsibleContent>
        </Collapsible>
      </div>

   
    </div>

     {/* Category Sections */}
          <div className="space-y-2">
            {categoriesToRender.map((category) => (
              <CategorySection
                key={category.id}
                category={category}
                isOpen={openCategory === category.id}
                onToggle={() => handleCategoryToggle(category.id)}
              />
            ))}
          </div>

  </div>
  );
};

export default FilterSidebar;