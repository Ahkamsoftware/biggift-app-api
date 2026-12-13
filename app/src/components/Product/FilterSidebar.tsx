import React, { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation } from 'react-router-dom';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '../ui/card';
import { RootState } from '../../lib/store';
import { setFilters, clearFilters } from '../../lib/features/productsSlice';
import { CategorySection } from './CategorySection';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { fetchPublicCategories } from '../../lib/features/categoriesSlice';
import { CategoryData } from '../../types/Filter';


interface FilterSidebarProps {
  className?: string;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = ({ className = "" }) => {
  const dispatch = useDispatch<any>();
  const filters = useSelector((state: RootState) => state.products.filters);
  const products = useSelector((state: RootState) => state.products.products);
  const publicCategories = useSelector((state: RootState) => state.categories.publicCategories);
  const [openCategory, setOpenCategory] = useState<string>('');
  const [priceMin, setPriceMin] = useState<string>('');
  const [priceMax, setPriceMax] = useState<string>('');

  useEffect(() => {
    if (!publicCategories?.length) dispatch(fetchPublicCategories());
  }, [dispatch, publicCategories?.length]);

  // Sidebar categories come from the API; ids are the lower-cased name, which is
  // what the navbar puts in ?category= and what the products slice matches on.
  const categories: CategoryData[] = useMemo(
    () =>
      [...(publicCategories ?? [])]
        .filter((c: any) => c.is_active !== false)
        .sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
        .map((c: any) => ({
          id: String(c.name).toLowerCase(),
          name: c.name,
          subcategories: (c.subcategories ?? [])
            .filter((s: any) => s.is_active !== false)
            .map((s: any) => s.name as string),
        })),
    [publicCategories]
  );

  const counts = useMemo(() => {
    const out: Record<string, { total: number; bySub: Record<string, number> }> = {};
    for (const p of products) {
      const cat = (p.category || '').toLowerCase();
      const sub = (p.subcategory || '').toLowerCase();
      out[cat] ??= { total: 0, bySub: {} };
      out[cat].total += 1;
      if (sub) out[cat].bySub[sub] = (out[cat].bySub[sub] ?? 0) + 1;
    }
    return out;
  }, [products]);

  // Open the category named in the URL (or the first one) when the URL or the
  // category list changes — not on every checkbox click, so the section the
  // user is working in never collapses under them.
  const location = useLocation();
  const urlCategory = new URLSearchParams(location.search).get('category')?.toLowerCase() || '';
  useEffect(() => {
    if (urlCategory) setOpenCategory(urlCategory);
    else if (!openCategory && categories.length) setOpenCategory(categories[0].id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [urlCategory, categories.length]);

  const handlePriceSearch = () => {
    const min = parseInt(priceMin) || 0;
    const max = parseInt(priceMax) || 5000;
    dispatch(setFilters({ priceRange: [Math.min(min, max), Math.max(min, max)] }));
  };

  const handleCategoryToggle = (categoryId: string) => {
    setOpenCategory(openCategory === categoryId ? '' : categoryId);
  };

  const hasCategoryFilter = Object.values(filters.categoryFilters).some(
    (f) => f?.includeAll || (f?.subcategories?.length ?? 0) > 0
  );
  const hasAnyFilter =
    hasCategoryFilter || filters.inStockOnly || filters.priceRange[0] > 0 || filters.priceRange[1] < 5000;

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

          {/* Availability */}
          <Card>
            <CardContent className="py-4 flex items-center gap-2">
              <Checkbox
                id="filter-in-stock"
                checked={filters.inStockOnly}
                onCheckedChange={(c) => dispatch(setFilters({ inStockOnly: !!c }))}
                className="size-4 rounded-[4px] border-primary data-[state=checked]:bg-primary data-[state=checked]:border-primary data-[state=checked]:text-white"
              />
              <Label htmlFor="filter-in-stock" className="text-sm cursor-pointer">In stock only</Label>
            </CardContent>
          </Card>

          {/* Category Sections */}
          <div className="space-y-2 pt-2">
            <div className="flex items-center justify-between">
              <div className="font-semibold">Category</div>
              {hasAnyFilter && (
                <button
                  type="button"
                  onClick={() => {
                    setPriceMin('');
                    setPriceMax('');
                    dispatch(clearFilters());
                  }}
                  className="text-xs font-medium text-primary hover:underline"
                >
                  Clear all
                </button>
              )}
            </div>
            {categories.length === 0 ? (
              <div className="space-y-2" aria-hidden>
                {[0, 1, 2, 3].map((i) => (
                  <div key={i} className="h-12 rounded-md bg-muted animate-pulse" />
                ))}
              </div>
            ) : (
              categories.map((category) => (
                <CategorySection
                  key={category.id}
                  category={category}
                  counts={counts[category.id] ?? { total: 0, bySub: {} }}
                  isOpen={openCategory === category.id}
                  onToggle={() => handleCategoryToggle(category.id)}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};