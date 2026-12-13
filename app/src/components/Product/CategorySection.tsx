import React from 'react';
import { Plus, Minus } from 'lucide-react';
import { useDispatch, useSelector } from 'react-redux';
import { Card, CardContent } from '../ui/card';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '../ui/collapsible';
import { Checkbox } from '../ui/checkbox';
import { Label } from '../ui/label';
import { RootState } from '../../lib/store';
import { setFilters } from '../../lib/features/productsSlice';
import { CategoryData, CategoryFilters } from '../../types/Filter';

interface CategorySectionProps {
  category: CategoryData;
  /** Product counts for this category: total and per lower-cased subcategory name. */
  counts: { total: number; bySub: Record<string, number> };
  isOpen: boolean;
  onToggle: () => void;
}

const checkboxClass = `
  size-4 rounded-[4px] border-primary
  data-[state=checked]:bg-primary data-[state=checked]:border-primary
  data-[state=indeterminate]:bg-primary data-[state=indeterminate]:border-primary
  data-[state=checked]:text-white data-[state=indeterminate]:text-white
`;

export const CategorySection: React.FC<CategorySectionProps> = ({
  category,
  counts,
  isOpen,
  onToggle,
}) => {
  const dispatch = useDispatch();
  const categoryFilters = useSelector((state: RootState) => state.products.filters.categoryFilters);
  const current: CategoryFilters = categoryFilters[category.id] ?? {};

  const subcats = category.subcategories;
  const selected = current.subcategories ?? [];
  const isSubSelected = (sub: string) =>
    !!current.includeAll || selected.some((s) => s.toLowerCase() === sub.toLowerCase());

  const allSelected = !!current.includeAll || (subcats.length > 0 && subcats.every(isSubSelected));
  const someSelected = !allSelected && selected.length > 0;
  const selectedCount = current.includeAll ? subcats.length : selected.length;

  const update = (next: CategoryFilters) => {
    dispatch(setFilters({ categoryFilters: { ...categoryFilters, [category.id]: next } }));
  };

  const onToggleCategory = () => {
    update(allSelected ? { includeAll: false, subcategories: [] } : { includeAll: true, subcategories: [] });
  };

  const onToggleSub = (sub: string, checked: boolean) => {
    // Turning off one subcategory of a whole-category selection turns it into an explicit list.
    const base = current.includeAll ? subcats : selected;
    const next = checked
      ? [...base.filter((s) => s.toLowerCase() !== sub.toLowerCase()), sub]
      : base.filter((s) => s.toLowerCase() !== sub.toLowerCase());
    const everything = subcats.length > 0 && subcats.every((s) => next.some((n) => n.toLowerCase() === s.toLowerCase()));
    update(everything ? { includeAll: true, subcategories: [] } : { includeAll: false, subcategories: next });
  };

  return (
    <Card className="border-border/50">
      <Collapsible open={isOpen} onOpenChange={onToggle}>
        <div className="w-full flex items-center justify-between gap-2 p-3 md:p-4 bg-muted/40 rounded-t-md">
          <div className="flex items-center gap-3 min-w-0">
            <Checkbox
              id={`${category.id}-select-all`}
              checked={allSelected ? true : someSelected ? 'indeterminate' : false}
              onCheckedChange={onToggleCategory}
              disabled={counts.total === 0 && !allSelected && !someSelected}
              className={checkboxClass}
            />
            <Label
              htmlFor={`${category.id}-select-all`}
              className="text-sm md:text-base font-medium cursor-pointer truncate"
            >
              {category.name}
            </Label>
            <span className="text-xs text-muted-foreground tabular-nums">({counts.total})</span>
            {selectedCount > 0 && !allSelected && (
              <span className="bg-primary text-white text-xs px-2 py-0.5 rounded-full">{selectedCount}</span>
            )}
          </div>

          {subcats.length > 0 && (
            <CollapsibleTrigger asChild>
              <button
                type="button"
                className="inline-flex shrink-0 items-center justify-center h-8 w-8 rounded hover:bg-muted/50 text-primary"
                aria-label={isOpen ? `Collapse ${category.name}` : `Expand ${category.name}`}
              >
                {isOpen ? <Minus className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
              </button>
            </CollapsibleTrigger>
          )}
        </div>

        {subcats.length > 0 && (
          <CollapsibleContent>
            <CardContent className="px-3 md:px-4 pb-4 pt-3">
              <div className="relative">
                <div className="absolute left-1 md:left-1.5 top-0 bottom-0 border-l border-border/60 pointer-events-none" />
                <div className="pl-5 md:pl-6 space-y-2">
                  {subcats.map((sub) => {
                    const count = counts.bySub[sub.toLowerCase()] ?? 0;
                    const checked = isSubSelected(sub);
                    return (
                      <div key={sub} className="flex items-center gap-2">
                        <Checkbox
                          id={`${category.id}-subcategory-${sub}`}
                          checked={checked}
                          onCheckedChange={(c) => onToggleSub(sub, !!c)}
                          disabled={count === 0 && !checked}
                          className={checkboxClass}
                        />
                        <Label
                          htmlFor={`${category.id}-subcategory-${sub}`}
                          className={`text-sm flex-1 cursor-pointer ${count === 0 ? 'text-muted-foreground' : ''}`}
                        >
                          {sub}
                        </Label>
                        <span className="text-xs text-muted-foreground tabular-nums">{count}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </CardContent>
          </CollapsibleContent>
        )}
      </Collapsible>
    </Card>
  );
};
