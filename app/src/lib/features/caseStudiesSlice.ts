import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import caseStudyPublicApi, { CaseStudyPublicResponse, CaseStudyPaginationMeta } from '@/api/caseStudyPublicApi';

export type CaseStudy = CaseStudyPublicResponse;
export type CaseStudyDetail = CaseStudyPublicResponse;

interface CaseStudyState {
  caseStudies: CaseStudy[];
  caseStudyDetail: CaseStudyDetail | null;
  loading: boolean;
  error: string | null;
  currentPage: number;
  studiesPerPage: number;
  paginationMeta: CaseStudyPaginationMeta | null;
  searchTerm: string;
}

const initialState: CaseStudyState = {
  caseStudies: [],
  caseStudyDetail: null,
  loading: false,
  error: null,
  currentPage: 1,
  studiesPerPage: 9,
  paginationMeta: null,
  searchTerm: '',
};

// Async thunks
export const fetchCaseStudies = createAsyncThunk(
  'caseStudy/fetchCaseStudies',
  async (params?: {
    page?: number;
    page_size?: number;
    search?: string;
    industry?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }) => {
    const requestedPage = params?.page || 1;
    const response = await caseStudyPublicApi.getCaseStudies({
      page: requestedPage,
      page_size: params?.page_size || 9,
      search: params?.search,
      industry: params?.industry,
      sort_by: params?.sort_by || 'published_at',
      sort_order: params?.sort_order || 'desc',
    });
    return { ...response, _requestedPage: requestedPage };
  }
);

export const fetchCaseStudyDetail = createAsyncThunk(
  'caseStudy/fetchCaseStudyDetail',
  async (slug: string) => {
    const response = await caseStudyPublicApi.getCaseStudy(slug);
    return response;
  }
);

const caseStudySlice = createSlice({
  name: 'caseStudy',
  initialState,
  reducers: {
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload;
    },
    clearCaseStudyDetail: (state) => {
      state.caseStudyDetail = null;
    },
    clearCaseStudies: (state) => {
      state.caseStudies = [];
      state.paginationMeta = null;
      state.currentPage = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch case studies
      .addCase(fetchCaseStudies.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCaseStudies.fulfilled, (state, action) => {
        state.loading = false;
        const { data, meta, _requestedPage } = action.payload;
        if (_requestedPage === 1) {
          state.caseStudies = data;
        } else {
          // Deduplicate by id before appending
          const existingIds = new Set(state.caseStudies.map(study => study.id));
          const newStudies = data.filter(study => !existingIds.has(study.id));
          state.caseStudies = [...state.caseStudies, ...newStudies];
        }
        state.paginationMeta = meta;
        state.currentPage = _requestedPage;
      })
      .addCase(fetchCaseStudies.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch case studies';
      })
      // Fetch case study detail
      .addCase(fetchCaseStudyDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCaseStudyDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.caseStudyDetail = action.payload;
      })
      .addCase(fetchCaseStudyDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch case study detail';
      });
  },
});

export const { setCurrentPage, setSearchTerm, clearCaseStudyDetail, clearCaseStudies } = caseStudySlice.actions;

// Selectors
export const selectCaseStudies = (state: { caseStudy: CaseStudyState }) => state.caseStudy.caseStudies;
export const selectCaseStudyDetail = (state: { caseStudy: CaseStudyState }) => state.caseStudy.caseStudyDetail;
export const selectLoading = (state: { caseStudy: CaseStudyState }) => state.caseStudy.loading;
export const selectError = (state: { caseStudy: CaseStudyState }) => state.caseStudy.error;
export const selectCurrentPage = (state: { caseStudy: CaseStudyState }) => state.caseStudy.currentPage;
export const selectStudiesPerPage = (state: { caseStudy: CaseStudyState }) => state.caseStudy.studiesPerPage;
export const selectPaginationMeta = (state: { caseStudy: CaseStudyState }) => state.caseStudy.paginationMeta;
export const selectSearchTerm = (state: { caseStudy: CaseStudyState }) => state.caseStudy.searchTerm;

export const selectHasMore = (state: { caseStudy: CaseStudyState }) => {
  const meta = state.caseStudy.paginationMeta;
  if (!meta) return false;
  return meta.page < meta.pages;
};

export default caseStudySlice.reducer;