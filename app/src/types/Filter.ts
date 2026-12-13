/** Per-category selection, keyed by the lower-cased category name. */
export interface CategoryFilters {
  /** Whole category selected (every subcategory, including ones added later). */
  includeAll?: boolean;
  /** Selected subcategory names, used when includeAll is false. */
  subcategories?: string[];
}

/** A category as the filter sidebar shows it, built from the public categories API. */
export interface CategoryData {
  id: string;
  name: string;
  subcategories: string[];
}

export interface FilterState {
  priceRange: [number, number];
  searchQuery: string;
  inStockOnly: boolean;
  categoryFilters: Record<string, CategoryFilters>;
}
