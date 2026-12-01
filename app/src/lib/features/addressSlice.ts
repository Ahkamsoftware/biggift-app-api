import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { addressApi } from '../../api/addressApi';
import { Address } from '../../types/Profile';

interface AddressState {
  addresses: Address[];
  loading: boolean;
  error: string | null;
}

const initialState: AddressState = {
  addresses: [],
  loading: false,
  error: null,
};

export const fetchAddresses = createAsyncThunk(
  'address/fetchAddresses',
  async () => {
    const response = await addressApi.getAddresses();
    return response;
  }
);

export const addAddress = createAsyncThunk(
  'address/addAddress',
  async (address: Omit<Address, 'id'>) => {
    const response = await addressApi.addAddress(address);
    return response;
  }
);

export const updateAddress = createAsyncThunk(
  'address/updateAddress',
  async ({ id, address }: { id: number; address: Partial<Address> }) => {
    const response = await addressApi.updateAddress(id, address);
    return response;
  }
);

export const deleteAddress = createAsyncThunk(
  'address/deleteAddress',
  async (id: number) => {
    await addressApi.deleteAddress(id);
    return id;
  }
);

const addressSlice = createSlice({
  name: 'address',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAddresses.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAddresses.fulfilled, (state, action) => {
        state.loading = false;
        state.addresses = action.payload;
      })
      .addCase(fetchAddresses.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch addresses';
      })
      .addCase(addAddress.fulfilled, (state, action) => {
        state.addresses.push(action.payload);
      })
      .addCase(updateAddress.fulfilled, (state, action) => {
        const index = state.addresses.findIndex(addr => addr.id === action.payload.id);
        if (index !== -1) {
          state.addresses[index] = action.payload;
        }
      })
      .addCase(deleteAddress.fulfilled, (state, action) => {
        state.addresses = state.addresses.filter(addr => addr.id !== action.payload);
      });
  },
});

export const { clearError } = addressSlice.actions;
export default addressSlice.reducer;