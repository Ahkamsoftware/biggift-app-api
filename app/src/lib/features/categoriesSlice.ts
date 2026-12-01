import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { categoryApi, Category, Subcategory } from '@/api/categoryApi';

// Async thunks for Category operations
export const fetchPublicCategories = createAsyncThunk(
  'categories/fetchPublicCategories',
  async (_, { rejectWithValue }) => {
    try {
      const categories = await categoryApi.getPublicCategories();
      return categories;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch public categories');
    }
  }
);

export const fetchCategories = createAsyncThunk(
  'categories/fetchCategories',
  async (_, { rejectWithValue }) => {
    try {
      const categories = await categoryApi.getCategories();
      return categories;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch categories');
    }
  }
);

export const fetchPublicCategories = createAsyncThunk(
  'categories/fetchPublicCategories',
  async (_, { rejectWithValue }) => {
    try {
      const categories = await categoryApi.getPublicCategories();
      return categories;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch public categories');
    }
  }
);

export const createCategory = createAsyncThunk(
  'categories/createCategory',
  async (payload: { name: string; description?: string; displayOrder?: number }, { rejectWithValue }) => {
    try {
      const category = await categoryApi.createCategory(payload.name, payload.description, payload.displayOrder);
      return category;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create category');
    }
  }
);

export const updateCategory = createAsyncThunk(
  'categories/updateCategory',
  async (payload: { id: number; name?: string; description?: string; displayOrder?: number; isActive?: boolean }, { rejectWithValue }) => {
    try {
      const category = await categoryApi.updateCategory(payload.id, payload);
      return category;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update category');
    }
  }
);

export const deleteCategory = createAsyncThunk(
  'categories/deleteCategory',
  async (id: number, { rejectWithValue }) => {
    try {
      await categoryApi.deleteCategory(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete category');
    }
  }
);

// Async thunks for Subcategory operations
export const fetchSubcategories = createAsyncThunk(
  'categories/fetchSubcategories',
  async (_, { rejectWithValue }) => {
    try {
      const subcategories = await categoryApi.getSubcategories();
      return subcategories;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to fetch subcategories');
    }
  }
);

export const createSubcategory = createAsyncThunk(
  'categories/createSubcategory',
  async (payload: { categoryId: number; name: string; description?: string; displayOrder?: number }, { rejectWithValue }) => {
    try {
      const subcategory = await categoryApi.createSubcategory(payload.categoryId, payload.name, payload.description, payload.displayOrder);
      return subcategory;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to create subcategory');
    }
  }
);

export const updateSubcategory = createAsyncThunk(
  'categories/updateSubcategory',
  async (payload: { id: number; name?: string; description?: string; displayOrder?: number; isActive?: boolean }, { rejectWithValue }) => {
    try {
      const subcategory = await categoryApi.updateSubcategory(payload.id, payload);
      return subcategory;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to update subcategory');
    }
  }
);

export const deleteSubcategory = createAsyncThunk(
  'categories/deleteSubcategory',
  async (id: number, { rejectWithValue }) => {
    try {
      await categoryApi.deleteSubcategory(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || 'Failed to delete subcategory');
    }
  }
);

interface CategoriesState {
  staticCategories: string[];
  serverCategories: string[]; // string list of category names (legacy support)
  detailedCategories: Category[];
  publicCategories: Category[];
  subcategories: Subcategory[];
  loading: boolean;
  error: string | null;
}

const initialState: CategoriesState = {
  staticCategories: [
    "All Categories",
    "Apparels",
    "Bags",
    "Office Accessories",
    "Stationery",
    "Gadgets",
    "Home & Living",
    "Travel",
    "Wellness",
    "Awards & Ceremonies",
    "Gourment",
    "Cake & Flowers",
    "Kits"
  ],
  serverCategories: [],
  detailedCategories: [],
  publicCategories: [],
  subcategories: [],
  loading: false,
  error: null
};

const categoriesSlice = createSlice({
  name: 'categories',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Categories
      .addCase(fetchCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCategories.fulfilled, (state, action: PayloadAction<Category[]>) => {
        state.loading = false;
        state.detailedCategories = action.payload;
        state.serverCategories = action.payload.map(cat => cat.name);
        state.error = null;
      })
      .addCase(fetchCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || action.error.message || 'Failed to fetch categories';
      })

      // Fetch Public Categories
      .addCase(fetchPublicCategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchPublicCategories.fulfilled, (state, action: PayloadAction<Category[]>) => {
        state.loading = false;
        state.detailedCategories = action.payload;
        state.serverCategories = action.payload.map(cat => cat.name);
        // Also update static categories to reflect the public API data
        state.staticCategories = ["All Categories", ...action.payload.map(cat => cat.name)];
        state.error = null;
      })
      .addCase(fetchPublicCategories.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || action.error.message || 'Failed to fetch public categories';
      })

      // Create Category
      .addCase(createCategory.fulfilled, (state, action: PayloadAction<Category>) => {
        state.detailedCategories.push(action.payload);
        state.serverCategories.push(action.payload.name);
      })

      // Update Category
      .addCase(updateCategory.fulfilled, (state, action: PayloadAction<Category>) => {
        const index = state.detailedCategories.findIndex(cat => cat.id === action.payload.id);
        if (index !== -1) {
          state.detailedCategories[index] = action.payload;
          state.serverCategories = state.detailedCategories.map(cat => cat.name);
        }
      })

      // Delete Category
      .addCase(deleteCategory.fulfilled, (state, action: PayloadAction<number>) => {
        state.detailedCategories = state.detailedCategories.filter(cat => cat.id !== action.payload);
        state.serverCategories = state.detailedCategories.map(cat => cat.name);
      })

      // Fetch Subcategories
      .addCase(fetchSubcategories.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchSubcategories.fulfilled, (state, action: PayloadAction<Subcategory[]>) => {
        state.loading = false;
        state.subcategories = action.payload;
        state.error = null;
      })
      .addCase(fetchSubcategories.rejected, (state, action) => {
        state.loading = false;
        state.error = (action.payload as string) || action.error.message || 'Failed to fetch subcategories';
      })

      // Create Subcategory
      .addCase(createSubcategory.fulfilled, (state, action: PayloadAction<Subcategory>) => {
        state.subcategories.push(action.payload);
      })

      // Update Subcategory
      .addCase(updateSubcategory.fulfilled, (state, action: PayloadAction<Subcategory>) => {
        const index = state.subcategories.findIndex(sub => sub.id === action.payload.id);
        if (index !== -1) {
          state.subcategories[index] = action.payload;
        }
      })

      // Delete Subcategory
      .addCase(deleteSubcategory.fulfilled, (state, action: PayloadAction<number>) => {
        state.subcategories = state.subcategories.filter(sub => sub.id !== action.payload);
      });
  }
});

export const { clearError } = categoriesSlice.actions;
export default categoriesSlice.reducer;
