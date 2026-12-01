import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import cataloguePublicApi, { CataloguePublicResponse, CataloguePaginationMeta } from '@/api/cataloguePublicApi';

export type Catalogue = CataloguePublicResponse;

interface CatalogueState {
  catalogues: Catalogue[];
  loading: boolean;
  error: string | null;
  currentPage: number;
  cataloguesPerPage: number;
  paginationMeta: CataloguePaginationMeta | null;
  searchTerm: string;
}

const initialState: CatalogueState = {
  catalogues: [],
  loading: false,
  error: null,
  currentPage: 1,
  cataloguesPerPage: 9,
  paginationMeta: null,
  searchTerm: '',
};

// Async thunks
export const fetchCatalogues = createAsyncThunk(
  'catalogues/fetchCatalogues',
  async (params?: {
    page?: number;
    page_size?: number;
    search?: string;
    category_id?: number;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }) => {
    const requestedPage = params?.page || 1;
    const response = await cataloguePublicApi.getCatalogues({
      page: requestedPage,
      page_size: params?.page_size || 9,
      search: params?.search,
      category_id: params?.category_id,
      sort_by: params?.sort_by || 'published_at',
      sort_order: params?.sort_order || 'desc',
    });
    return { ...response, _requestedPage: requestedPage };
  }
);

const catalogueSlice = createSlice({
  name: 'catalogues',
  initialState,
  reducers: {
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload;
    },
    clearCatalogues: (state) => {
      state.catalogues = [];
      state.paginationMeta = null;
      state.currentPage = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCatalogues.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCatalogues.fulfilled, (state, action) => {
        state.loading = false;
        const { data, meta, _requestedPage } = action.payload;
        if (_requestedPage === 1) {
          state.catalogues = data;
        } else {
          const existingIds = new Set(state.catalogues.map(c => c.id));
          const newCatalogues = data.filter(c => !existingIds.has(c.id));
          state.catalogues = [...state.catalogues, ...newCatalogues];
        }
        state.paginationMeta = meta;
        state.currentPage = _requestedPage;
      })
      .addCase(fetchCatalogues.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch catalogues';
      });
  },
});

export const { setCurrentPage, setSearchTerm, clearCatalogues } = catalogueSlice.actions;

// Selectors
export const selectCatalogues = (state: { catalogues: CatalogueState }) => state.catalogues.catalogues;
export const selectLoading = (state: { catalogues: CatalogueState }) => state.catalogues.loading;
export const selectError = (state: { catalogues: CatalogueState }) => state.catalogues.error;
export const selectCurrentPage = (state: { catalogues: CatalogueState }) => state.catalogues.currentPage;
export const selectCataloguesPerPage = (state: { catalogues: CatalogueState }) => state.catalogues.cataloguesPerPage;
export const selectPaginationMeta = (state: { catalogues: CatalogueState }) => state.catalogues.paginationMeta;
export const selectSearchTerm = (state: { catalogues: CatalogueState }) => state.catalogues.searchTerm;

export const selectHasMore = (state: { catalogues: CatalogueState }) => {
  const meta = state.catalogues.paginationMeta;
  if (!meta) return false;
  return meta.page < meta.pages;
};

export default catalogueSlice.reducer;
