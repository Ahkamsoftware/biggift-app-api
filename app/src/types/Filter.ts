export type FilterType = 
  | 'subcategories' 
  | 'brands' 
  | 'sleeveTypes' 
  | 'genders' 
  | 'productTypes' 
  | 'colors';

export interface CategoryFilters {
  subcategories?: string[];
  brands?: string[];
  sleeveTypes?: string[];
  genders?: string[];
  productTypes?: string[];
  colors?: string[];
  inStock?: boolean;
}

export interface CategoryData {
  id: string;
  name: string;
  subcategories?: string[];
  brands?: string[];
  sleeveTypes?: string[];
  genders?: string[];
  productTypes?: string[];
  colors?: string[];
  comingSoon?: boolean;
}

export interface FilterState {
  priceRange: [number, number];
  searchQuery: string;
  categoryFilters: Record<string, CategoryFilters>;
}