import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { Product, apiService } from '../../api/api';
import { FilterState } from '../../types/Filter';

interface ProductsState {
  products: Product[];
  filteredProducts: Product[];
  loading: boolean;
  error: string | null;
  filters: FilterState;
  sortBy: 'default' | 'price-low-high' | 'price-high-low';
}

const initialFilters: FilterState = {
  priceRange: [0, 5000],
  searchQuery: '',
  categoryFilters: {},
};

const initialState: ProductsState = {
  products: [],
  filteredProducts: [],
  loading: false,
  error: null,
  filters: initialFilters,
  sortBy: 'default',
};

export const fetchProducts = createAsyncThunk('products/fetchProducts', async () => {
  return await apiService.getProducts();
});

const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    setFilters: (state, action: PayloadAction<Partial<FilterState>>) => {
      state.filters = { ...state.filters, ...action.payload };
      applyFiltersAndSort(state);
    },
    setSortBy: (state, action: PayloadAction<ProductsState['sortBy']>) => {
      state.sortBy = action.payload;
      applyFiltersAndSort(state);
    },
    clearFilters: (state) => {
      state.filters = initialFilters;
      applyFiltersAndSort(state);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchProducts.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchProducts.fulfilled, (state, action) => {
        state.loading = false;
        state.products = action.payload;
        applyFiltersAndSort(state);
      })
      .addCase(fetchProducts.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch products';
      });
  },
});

function applyFiltersAndSort(state: ProductsState) {
  let filtered = [...state.products];

  // Apply filters
  const { filters } = state;

  // Price range filter
  filtered = filtered.filter(
    (product) => 
      product.price >= filters.priceRange[0] && 
      product.price <= filters.priceRange[1]
  );

  // Apply category-based filters
  Object.entries(filters.categoryFilters).forEach(([categoryId, categoryFilters]) => {
    // Skip if no filters applied for this category
    if (!categoryFilters) return;

    // Filter products that belong to this category
    const categoryProducts = filtered.filter(product => 
      product.category.toLowerCase() === categoryId.toLowerCase()
    );

    if (categoryProducts.length === 0) return;

    // Apply subcategory filters
    if (categoryFilters.subcategories && categoryFilters.subcategories.length > 0) {
      filtered = filtered.filter(product => {
        if (product.category.toLowerCase() !== categoryId.toLowerCase()) return true;
        // For now, we'll use product name to match subcategories
        return categoryFilters.subcategories!.some(sub => 
          product.name.toLowerCase().includes(sub.toLowerCase())
        );
      });
    }

    // Apply brand filters
    if (categoryFilters.brands && categoryFilters.brands.length > 0) {
      filtered = filtered.filter(product => {
        if (product.category.toLowerCase() !== categoryId.toLowerCase()) return true;
        return categoryFilters.brands!.includes(product.brand);
      });
    }

    // Apply sleeve type filters
    if (categoryFilters.sleeveTypes && categoryFilters.sleeveTypes.length > 0) {
      filtered = filtered.filter(product => {
        if (product.category.toLowerCase() !== categoryId.toLowerCase()) return true;
        return categoryFilters.sleeveTypes!.includes(product.sleeve);
      });
    }

    // Apply gender filters
    if (categoryFilters.genders && categoryFilters.genders.length > 0) {
      filtered = filtered.filter(product => {
        if (product.category.toLowerCase() !== categoryId.toLowerCase()) return true;
        return categoryFilters.genders!.includes(product.gender);
      });
    }

    // Apply color filters
    if (categoryFilters.colors && categoryFilters.colors.length > 0) {
      filtered = filtered.filter(product => {
        if (product.category.toLowerCase() !== categoryId.toLowerCase()) return true;
        return categoryFilters.colors!.includes(product.color);
      });
    }

    // Apply stock filter
    if (categoryFilters.inStock) {
      filtered = filtered.filter(product => {
        if (product.category.toLowerCase() !== categoryId.toLowerCase()) return true;
        return product.stock;
      });
    }
  });

  // Search filter
  if (filters.searchQuery) {
    const query = filters.searchQuery.toLowerCase();
    filtered = filtered.filter((product) =>
      product.name.toLowerCase().includes(query) ||
      product.category.toLowerCase().includes(query) ||
      product.brand.toLowerCase().includes(query)
    );
  }

  // Apply sorting
  switch (state.sortBy) {
    case 'price-low-high':
      filtered.sort((a, b) => a.price - b.price);
      break;
    case 'price-high-low':
      filtered.sort((a, b) => b.price - a.price);
      break;
    default:
      // Default order (as loaded)
      break;
  }

  state.filteredProducts = filtered;
}

export const { setFilters, setSortBy, clearFilters } = productsSlice.actions;
export default productsSlice.reducer;