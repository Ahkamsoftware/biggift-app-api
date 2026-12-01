import React, { useCallback } from 'react';
import { Plus, Minus } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, CardContent } from '../ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { RootState } from '../../lib/store';
import { setFilters } from '../../lib/features/productsSlice';
import { CategoryData, FilterType } from '../../types/Filter';

interface CategorySectionProps {
  category: CategoryData;
  isOpen: boolean;
  onToggle: () => void;
}

export const CategorySection: React.FC<CategorySectionProps> = ({
  category,
  isOpen,
  onToggle,
}) => {
  const dispatch = useDispatch();
  const filters = useSelector((state: RootState) => state.products.filters);

  const handleFilterChange = useCallback((
    filterType: FilterType,
    value: string,
    checked: boolean
  ) => {
    const currentValues = filters.categoryFilters[category.id]?.[filterType] || [];
    const newValues = checked
      ? [...currentValues, value]
      : currentValues.filter((item) => item !== value);

    dispatch(setFilters({
      categoryFilters: {
        ...filters.categoryFilters,
        [category.id]: {
          ...filters.categoryFilters[category.id],
          [filterType]: newValues,
        },
      },
    }));
  }, [dispatch, filters.categoryFilters, category.id]);

  const handleColorClick = (color: string) => {
    const currentColors = filters.categoryFilters[category.id]?.colors || [];
    const isSelected = currentColors.includes(color);
    handleFilterChange('colors', color, !isSelected);
  };

  const getFilterCount = () => {
    const categoryFilters = filters.categoryFilters[category.id];
    if (!categoryFilters) return 0;
    return Object.entries(categoryFilters).reduce((count, [, filterValue]) => {
      if (Array.isArray(filterValue) && filterValue.length > 0) return count + filterValue.length;
      if (typeof filterValue === 'boolean' && filterValue) return count + 1;
      return count;
    }, 0);
  };

  const categoryFilterCount = getFilterCount();

  // Select-all for subcategories
  const subcats = category.subcategories ?? [];
  const selectedSubcats: string[] = filters.categoryFilters[category.id]?.subcategories ?? [];
  const allSelected = subcats.length > 0 && selectedSubcats.length === subcats.length;
  const noneSelected = selectedSubcats.length === 0;
  const someSelected = !noneSelected && !allSelected;

  const onToggleCategoryCheckbox = () => {
    const nextValues = allSelected ? [] : subcats;
    dispatch(setFilters({
      categoryFilters: {
        ...filters.categoryFilters,
        [category.id]: {
          ...filters.categoryFilters[category.id],
          subcategories: nextValues,
        },
      },
    }));
  };

  return (
    <div className="space-y-3">
      {/* Card 1: Header (category name with checkbox) + Subcategories, icon is the only trigger */}
   <Card className="border-border/50">
  {/* Parent header */}
  <div className="w-full flex items-center justify-between p-3 md:p-4 bg-muted/40 rounded-t-md">
    <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
      <Checkbox
        id={`${category.id}-select-all`}
        checked={allSelected ? true : (someSelected ? 'indeterminate' : false)}
        onCheckedChange={onToggleCategoryCheckbox}
        className="
          size-4 rounded-[4px] border-primary
          data-[state=checked]:bg-primary data-[state=checked]:border-primary
          data-[state=indeterminate]:bg-primary data-[state=indeterminate]:border-primary
          data-[state=checked]:text-white data-[state=indeterminate]:text-white
        "
        onClick={(e) => e.stopPropagation()}
      />
      <Label
        htmlFor={`${category.id}-select-all`}
        className="text-[15px] md:text-base font-medium cursor-pointer"
        onClick={(e) => e.stopPropagation()}
      >
        {category.name}
      </Label>

      {categoryFilterCount > 0 && (
        <span
          className="bg-corporate-red text-white text-xs px-2 py-1 rounded-full"
          onClick={(e) => e.stopPropagation()}
        >
          {categoryFilterCount}
        </span>
      )}
    </div>

    {/* Only the icon is the trigger */}
    <Collapsible open={isOpen} onOpenChange={onToggle}>
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="inline-flex items-center justify-center h-8 w-8 rounded hover:bg-muted/50 text-primary"
          aria-label={isOpen ? 'Collapse' : 'Expand'}
        >
          {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
        </button>
      </CollapsibleTrigger>
    </Collapsible>
  </div>

  {/* Column content below header, only when expanded */}
  <Collapsible open={isOpen} onOpenChange={onToggle}>
  <CollapsibleContent>
  <div className="px-3 md:px-4 pb-4">
    <CardContent className="p-0 space-y-3">
      {category.subcategories?.length ? (
        <div className="relative">
          {/* vertical connector line */}
          <div className="absolute left-1 md:left-1.5 top-0 bottom-0 border-l border-border/60 pointer-events-none" />
          <div className="pl-5 md:pl-6 space-y-2">
            {category.subcategories.map((subcategory) => (
              <div key={subcategory} className="flex items-center gap-2">
                <Checkbox
                  id={`${category.id}-subcategory-${subcategory}`}
                  checked={filters.categoryFilters[category.id]?.subcategories?.includes(subcategory) || false}
                  onCheckedChange={(checked) =>
                    handleFilterChange('subcategories', subcategory, !!checked)
                  }
                  className="
                    size-4 rounded-[4px] 
                    data-[state=checked]:border-primary data-[state=checked]:bg-primary
                    data-[state=checked]:text-white
                  "
                  onClick={(e) => e.stopPropagation()}
                />
                <Label
                  htmlFor={`${category.id}-subcategory-${subcategory}`}
                  className="text-[13px] md:text-sm "
                  onClick={(e) => e.stopPropagation()}
                >
                  {subcategory}
                </Label>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </CardContent>
  </div>
</CollapsibleContent>
  </Collapsible>
</Card>

      {/* Other sections only render when expanded */}
      {isOpen && (
        <>
          {category.brands && category.brands.length > 0 && (
            <Card className="border-border/50">
              <div className="p-4">
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">Brands</h4>
                <div className="space-y-2">
                  {category.brands.map((brand) => (
                    <div key={brand} className="flex items-center space-x-2">
                      <Checkbox
                        id={`${category.id}-brand-${brand}`}
                        checked={filters.categoryFilters[category.id]?.brands?.includes(brand) || false}
                        onCheckedChange={(checked) =>
                          handleFilterChange('brands', brand, !!checked)
                        }
                        className="
                          size-4 rounded-[4px] border-primary
                          data-[state=checked]:bg-primary data-[state=checked]:border-primary
                          data-[state=checked]:text-white
                        "
                      />
                      <Label htmlFor={`${category.id}-brand-${brand}`} className="text-sm">
                        {brand}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {category.sleeveTypes && category.sleeveTypes.length > 0 && (
            <Card className="border-border/50">
              <div className="p-4">
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">Sleeve Type</h4>
                <div className="space-y-2">
                  {category.sleeveTypes.map((sleeve) => (
                    <div key={sleeve} className="flex items-center space-x-2">
                      <Checkbox
                        id={`${category.id}-sleeve-${sleeve}`}
                        checked={filters.categoryFilters[category.id]?.sleeveTypes?.includes(sleeve) || false}
                        onCheckedChange={(checked) =>
                          handleFilterChange('sleeveTypes', sleeve, !!checked)
                        }
                        className="
                          size-4 rounded-[4px] border-primary
                          data-[state=checked]:bg-primary data-[state=checked]:border-primary
                          data-[state=checked]:text-white
                        "
                      />
                      <Label htmlFor={`${category.id}-sleeve-${sleeve}`} className="text-sm">
                        {sleeve}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {category.genders && category.genders.length > 0 && (
            <Card className="border-border/50">
              <div className="p-4">
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">Gender</h4>
                <div className="space-y-2">
                  {category.genders.map((gender) => (
                    <div key={gender} className="flex items-center space-x-2">
                      <Checkbox
                        id={`${category.id}-gender-${gender}`}
                        checked={filters.categoryFilters[category.id]?.genders?.includes(gender) || false}
                        onCheckedChange={(checked) =>
                          handleFilterChange('genders', gender, !!checked)
                        }
                        className="
                          size-4 rounded-[4px] border-primary
                          data-[state=checked]:bg-primary data-[state=checked]:border-primary
                          data-[state=checked]:text-white
                        "
                      />
                      <Label htmlFor={`${category.id}-gender-${gender}`} className="text-sm">
                        {gender}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          {category.productTypes && category.productTypes.length > 0 && (
            <Card className="border-border/50">
              <div className="p-4">
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">Product Type</h4>
                <div className="space-y-2">
                  {category.productTypes.map((type) => (
                    <div key={type} className="flex items-center space-x-2">
                      <Checkbox
                        id={`${category.id}-type-${type}`}
                        checked={filters.categoryFilters[category.id]?.productTypes?.includes(type) || false}
                        onCheckedChange={(checked) =>
                          handleFilterChange('productTypes', type, !!checked)
                        }
                        className="
                          size-4 rounded-[4px] border-primary
                          data-[state=checked]:bg-primary data-[state=checked]:border-primary
                          data-[state=checked]:text-white
                        "
                      />
                      <Label htmlFor={`${category.id}-type-${type}`} className="text-sm">
                        {type}
                      </Label>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          )}

          <Card className="border-border/50">
            <div className="p-4">
              <h4 className="text-sm font-medium mb-2 text-muted-foreground">Stock</h4>
              <div className="flex items-center space-x-2">
                <Checkbox
                  id={`${category.id}-in-stock`}
                  checked={filters.categoryFilters[category.id]?.inStock || false}
                  onCheckedChange={(checked) =>
                    dispatch(setFilters({
                      categoryFilters: {
                        ...filters.categoryFilters,
                        [category.id]: {
                          ...filters.categoryFilters[category.id],
                          inStock: !!checked,
                        },
                      },
                    }))
                  }
                  className="
                    size-4 rounded-[4px] border-primary
                    data-[state=checked]:bg-primary data-[state=checked]:border-primary
                    data-[state=checked]:text-white
                  "
                />
                <Label htmlFor={`${category.id}-in-stock`} className="text-sm">
                  In Stock Only
                </Label>
              </div>
            </div>
          </Card>

          {category.colors && category.colors.length > 0 && (
            <Card className="border-border/50">
              <div className="p-4">
                <h4 className="text-sm font-medium mb-2 text-muted-foreground">Color</h4>
                <div className="grid grid-cols-6 gap-2">
                  {category.colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => handleColorClick(color)}
                      className={`w-6 h-6 rounded-full border-2 transition-all ${
                        filters.categoryFilters[category.id]?.colors?.includes(color)
                          ? 'border-primary ring-2 ring-primary/30'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                      style={{
                        backgroundColor: color.toLowerCase() === 'navy' ? '#000080' : color.toLowerCase(),
                      }}
                      title={color}
                    />
                  ))}
                </div>
              </div>
            </Card>
          )}

          {category.comingSoon && (
            <Card className="border-border/50">
              <CardContent className="py-6">
                <p className="text-sm text-muted-foreground text-center">Filters coming soon.</p>
              </CardContent>
            </Card>
          )}
        </>
      )}
    </div>
  );
};
