import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import axios from 'axios';
import themePublicApi, { ThemePublicResponse, ThemePaginationMeta } from '@/api/themePublicApi';

export type Theme = ThemePublicResponse;

interface ThemesState {
  items: Theme[];
  themeDetail: Theme | null;
  loading: boolean;
  error: string | null;
  catalogueRequestLoading: boolean;
  catalogueRequestSuccess: boolean;
  currentPage: number;
  paginationMeta: ThemePaginationMeta | null;
  searchTerm: string;
}

const initialState: ThemesState = {
  items: [],
  themeDetail: null,
  loading: false,
  error: null,
  catalogueRequestLoading: false,
  catalogueRequestSuccess: false,
  currentPage: 1,
  paginationMeta: null,
  searchTerm: '',
};

// Async thunk for fetching themes
export const fetchThemes = createAsyncThunk(
  'themes/fetchThemes',
  async (params: { page?: number; page_size?: number; search?: string } | void) => {
    params = params || undefined;
    const requestedPage = params?.page || 1;
    const response = await themePublicApi.getThemes({
      page: requestedPage,
      page_size: params?.page_size || 9,
      search: params?.search,
    });
    return { ...response, _requestedPage: requestedPage };
  }
);

// Async thunk for fetching theme detail
export const fetchThemeDetail = createAsyncThunk(
  'themes/fetchThemeDetail',
  async (slug: string) => {
    const response = await themePublicApi.getTheme(slug);
    return response;
  }
);

// Async thunk for requesting custom catalogue
export const requestCustomCatalogue = createAsyncThunk(
  'themes/requestCustomCatalogue',
  async (formData: { name: string; email: string; company: string; message: string }) => {
    const response = await axios.post('/api/catalogue-request', formData);
    return response.data;
  }
);

const themesSlice = createSlice({
  name: 'themes',
  initialState,
  reducers: {
    resetCatalogueRequest: (state) => {
      state.catalogueRequestLoading = false;
      state.catalogueRequestSuccess = false;
    },
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload;
    },
    clearThemes: (state) => {
      state.items = [];
      state.paginationMeta = null;
      state.currentPage = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch themes
      .addCase(fetchThemes.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchThemes.fulfilled, (state, action) => {
        state.loading = false;
        const { data, meta, _requestedPage } = action.payload;
        if (_requestedPage === 1) {
          state.items = data;
        } else {
          const existingIds = new Set(state.items.map(t => t.id));
          const newThemes = data.filter((t: Theme) => !existingIds.has(t.id));
          state.items = [...state.items, ...newThemes];
        }
        state.paginationMeta = meta;
        state.currentPage = _requestedPage;
      })
      .addCase(fetchThemes.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch themes';
      })
      // Fetch theme detail
      .addCase(fetchThemeDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.themeDetail = null;
      })
      .addCase(fetchThemeDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.themeDetail = action.payload;
      })
      .addCase(fetchThemeDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch theme details';
      })
      // Request custom catalogue
      .addCase(requestCustomCatalogue.pending, (state) => {
        state.catalogueRequestLoading = true;
        state.catalogueRequestSuccess = false;
      })
      .addCase(requestCustomCatalogue.fulfilled, (state) => {
        state.catalogueRequestLoading = false;
        state.catalogueRequestSuccess = true;
      })
      .addCase(requestCustomCatalogue.rejected, (state) => {
        state.catalogueRequestLoading = false;
      });
  },
});

export const { resetCatalogueRequest, setCurrentPage, setSearchTerm, clearThemes } = themesSlice.actions;

// Selectors
export const selectThemes = (state: { themes: ThemesState }) => state.themes.items;
export const selectThemeDetail = (state: { themes: ThemesState }) => state.themes.themeDetail;
export const selectLoading = (state: { themes: ThemesState }) => state.themes.loading;
export const selectError = (state: { themes: ThemesState }) => state.themes.error;
export const selectCurrentPage = (state: { themes: ThemesState }) => state.themes.currentPage;
export const selectPaginationMeta = (state: { themes: ThemesState }) => state.themes.paginationMeta;
export const selectSearchTerm = (state: { themes: ThemesState }) => state.themes.searchTerm;

export const selectHasMore = (state: { themes: ThemesState }) => {
  const meta = state.themes.paginationMeta;
  if (!meta) return false;
  return meta.current_page < meta.total_pages;
};

export default themesSlice.reducer;