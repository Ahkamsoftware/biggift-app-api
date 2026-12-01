import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import blogPublicApi, { BlogPublicResponse, BlogPaginationMeta } from '@/api/blogPublicApi';

// Re-export the API type for components to use
export type Blog = BlogPublicResponse;

interface BlogState {
  blogs: Blog[];
  blogDetail: Blog | null;
  loading: boolean;
  error: string | null;
  currentPage: number;
  blogsPerPage: number;
  paginationMeta: BlogPaginationMeta | null;
  searchTerm: string;
}

const initialState: BlogState = {
  blogs: [],
  blogDetail: null,
  loading: false,
  error: null,
  currentPage: 1,
  blogsPerPage: 9,
  paginationMeta: null,
  searchTerm: '',
};

// Async thunks
export const fetchBlogs = createAsyncThunk(
  'blog/fetchBlogs',
  async (params?: {
    page?: number;
    page_size?: number;
    search?: string;
    target_page?: string;
    sort_by?: string;
    sort_order?: 'asc' | 'desc';
  }) => {
    const requestedPage = params?.page || 1;
    const response = await blogPublicApi.getBlogs({
      page: requestedPage,
      page_size: params?.page_size || 9,
      search: params?.search,
      target_page: params?.target_page,
      sort_by: params?.sort_by || 'created_at',
      sort_order: params?.sort_order || 'desc',
    });
    return { ...response, _requestedPage: requestedPage };
  }
);

export const fetchBlogDetail = createAsyncThunk(
  'blog/fetchBlogDetail',
  async (slug: string) => {
    const response = await blogPublicApi.getBlog(slug);
    return response;
  }
);

const blogSlice = createSlice({
  name: 'blog',
  initialState,
  reducers: {
    setCurrentPage: (state, action: PayloadAction<number>) => {
      state.currentPage = action.payload;
    },
    setSearchTerm: (state, action: PayloadAction<string>) => {
      state.searchTerm = action.payload;
    },
    clearBlogDetail: (state) => {
      state.blogDetail = null;
    },
    clearBlogs: (state) => {
      state.blogs = [];
      state.paginationMeta = null;
      state.currentPage = 1;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch blogs
      .addCase(fetchBlogs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBlogs.fulfilled, (state, action) => {
        state.loading = false;
        const { data, meta, _requestedPage } = action.payload;
        // Page 1 always replaces; subsequent pages append for "load more"
        if (_requestedPage === 1) {
          state.blogs = data;
        } else {
          // Deduplicate by id before appending
          const existingIds = new Set(state.blogs.map(b => b.id));
          const newBlogs = data.filter(b => !existingIds.has(b.id));
          state.blogs = [...state.blogs, ...newBlogs];
        }
        state.paginationMeta = meta;
        state.currentPage = _requestedPage;
      })
      .addCase(fetchBlogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch blogs';
      })
      // Fetch blog detail
      .addCase(fetchBlogDetail.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBlogDetail.fulfilled, (state, action) => {
        state.loading = false;
        state.blogDetail = action.payload;
      })
      .addCase(fetchBlogDetail.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch blog detail';
      });
  },
});

export const { setCurrentPage, setSearchTerm, clearBlogDetail, clearBlogs } = blogSlice.actions;

// Selectors
export const selectBlogs = (state: { blog: BlogState }) => state.blog.blogs;
export const selectBlogDetail = (state: { blog: BlogState }) => state.blog.blogDetail;
export const selectLoading = (state: { blog: BlogState }) => state.blog.loading;
export const selectError = (state: { blog: BlogState }) => state.blog.error;
export const selectCurrentPage = (state: { blog: BlogState }) => state.blog.currentPage;
export const selectBlogsPerPage = (state: { blog: BlogState }) => state.blog.blogsPerPage;
export const selectPaginationMeta = (state: { blog: BlogState }) => state.blog.paginationMeta;
export const selectSearchTerm = (state: { blog: BlogState }) => state.blog.searchTerm;

export const selectHasMore = (state: { blog: BlogState }) => {
  const meta = state.blog.paginationMeta;
  if (!meta) return false;
  return meta.page < meta.pages;
};

export default blogSlice.reducer;
