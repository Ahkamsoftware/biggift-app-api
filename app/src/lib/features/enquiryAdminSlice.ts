import { createAsyncThunk, createSlice, PayloadAction } from '@reduxjs/toolkit';
import enquiryAdminApi, { EnquiryList, EnquiryRead, EnquiryUpdate, ReplyCreate, EnquiryStatus } from '@/api/enquiryAdminApi';

export interface EnquiryAdminState {
  enquiries: EnquiryList[];
  selectedEnquiry: EnquiryRead | null;
  loading: boolean;
  actionLoading: boolean;
  error: string | null;
}

const initialState: EnquiryAdminState = {
  enquiries: [],
  selectedEnquiry: null,
  loading: false,
  actionLoading: false,
  error: null
};

export const fetchEnquiries = createAsyncThunk(
  'enquiryAdmin/fetchEnquiries',
  async (params: {
    status?: EnquiryStatus;
    assigned_to?: number;
    vendor_id?: number;
    offset?: number;
    limit?: number;
  } | undefined, { rejectWithValue }) => {
    try {
      const data = await enquiryAdminApi.listEnquiries(params);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || error.message || 'Failed to fetch enquiries');
    }
  }
);

export const fetchEnquiryDetails = createAsyncThunk(
  'enquiryAdmin/fetchEnquiryDetails',
  async (enquiryId: number, { rejectWithValue }) => {
    try {
      const data = await enquiryAdminApi.getEnquiry(enquiryId);
      return data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || error.message || 'Failed to fetch enquiry details');
    }
  }
);

export const updateEnquiryMeta = createAsyncThunk(
  'enquiryAdmin/updateEnquiryMeta',
  async ({ enquiryId, data }: { enquiryId: number; data: EnquiryUpdate }, { rejectWithValue }) => {
    try {
      const response = await enquiryAdminApi.updateEnquiryMeta(enquiryId, data);
      return response;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || error.message || 'Failed to update enquiry');
    }
  }
);

export const replyToEnquiry = createAsyncThunk(
  'enquiryAdmin/replyToEnquiry',
  async ({ enquiryId, data }: { enquiryId: number; data: ReplyCreate }, { rejectWithValue }) => {
    try {
      const response = await enquiryAdminApi.replyToEnquiry(enquiryId, data);
      return { enquiryId, reply: response };
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.detail || error.message || 'Failed to send reply');
    }
  }
);

const enquiryAdminSlice = createSlice({
  name: 'enquiryAdmin',
  initialState,
  reducers: {
    clearSelectedEnquiry(state) {
      state.selectedEnquiry = null;
    },
    clearEnquiryError(state) {
      state.error = null;
    }
  },
  extraReducers: (builder) => {
    builder
      // Fetch Enquiries
      .addCase(fetchEnquiries.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEnquiries.fulfilled, (state, action: PayloadAction<EnquiryList[]>) => {
        state.loading = false;
        state.enquiries = action.payload;
      })
      .addCase(fetchEnquiries.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Failed to fetch enquiries';
      })

      // Fetch Enquiry Details
      .addCase(fetchEnquiryDetails.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchEnquiryDetails.fulfilled, (state, action: PayloadAction<EnquiryRead>) => {
        state.loading = false;
        state.selectedEnquiry = action.payload;
      })
      .addCase(fetchEnquiryDetails.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string || 'Failed to fetch enquiry details';
      })

      // Update Enquiry Meta
      .addCase(updateEnquiryMeta.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(updateEnquiryMeta.fulfilled, (state, action: PayloadAction<EnquiryRead>) => {
        state.actionLoading = false;
        state.selectedEnquiry = action.payload;
        // Also update the enquiry inside the list if it exists
        const idx = state.enquiries.findIndex(e => e.id === action.payload.id);
        if (idx !== -1) {
          state.enquiries[idx] = {
            ...state.enquiries[idx],
            status: action.payload.status,
            priority: action.payload.priority,
            assigned_to: action.payload.assigned_to
          };
        }
      })
      .addCase(updateEnquiryMeta.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload as string || 'Failed to update enquiry metadata';
      })

      // Reply to Enquiry
      .addCase(replyToEnquiry.pending, (state) => {
        state.actionLoading = true;
        state.error = null;
      })
      .addCase(replyToEnquiry.fulfilled, (state, action: PayloadAction<{ enquiryId: number; reply: any }>) => {
        state.actionLoading = false;
        if (state.selectedEnquiry && state.selectedEnquiry.id === action.payload.enquiryId) {
          if (!state.selectedEnquiry.replies) {
            state.selectedEnquiry.replies = [];
          }
          state.selectedEnquiry.replies.push(action.payload.reply);
        }
      })
      .addCase(replyToEnquiry.rejected, (state, action) => {
        state.actionLoading = false;
        state.error = action.payload as string || 'Failed to send reply';
      });
  }
});

export const { clearSelectedEnquiry, clearEnquiryError } = enquiryAdminSlice.actions;
export default enquiryAdminSlice.reducer;
