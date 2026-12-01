import { createSlice, createAsyncThunk, PayloadAction } from "@reduxjs/toolkit";
import {
  optionApi,
  ProductOption,
  ProductOptionValue,
  SubcategoryOption,
} from "@/api/optionApi";

// Async thunks for Options
export const fetchOptions = createAsyncThunk(
  "options/fetchOptions",
  async (_, { rejectWithValue }) => {
    try {
      const options = await optionApi.getOptions();
      return options;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to fetch options");
    }
  },
);

export const createOption = createAsyncThunk(
  "options/createOption",
  async (
    payload: { name: string; displayOrder?: number },
    { rejectWithValue },
  ) => {
    try {
      const option = await optionApi.createOption(
        payload.name,
        payload.displayOrder,
      );
      return option;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to create option");
    }
  },
);

export const deleteOption = createAsyncThunk(
  "options/deleteOption",
  async (id: number, { rejectWithValue }) => {
    try {
      await optionApi.deleteOption(id);
      return id;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to delete option");
    }
  },
);

// Async thunks for Option Values
export const createOptionValue = createAsyncThunk(
  "options/createOptionValue",
  async (
    payload: { optionId: number; value: string; displayOrder?: number },
    { rejectWithValue },
  ) => {
    try {
      const optionValue = await optionApi.createOptionValue(
        payload.optionId,
        payload.value,
        payload.displayOrder,
      );
      return optionValue;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to create option value");
    }
  },
);

export const createOptionValuesBulk = createAsyncThunk(
  "options/createOptionValuesBulk",
  async (
    payload: { optionId: number; values: string[] },
    { rejectWithValue },
  ) => {
    try {
      const optionValues = await optionApi.createOptionValuesBulk(
        payload.optionId,
        payload.values,
      );
      return { optionId: payload.optionId, values: optionValues };
    } catch (error: any) {
      return rejectWithValue(
        error.message || "Failed to bulk add option values",
      );
    }
  },
);

export const deleteOptionValue = createAsyncThunk(
  "options/deleteOptionValue",
  async (
    payload: { optionId: number; valueId: number },
    { rejectWithValue },
  ) => {
    try {
      await optionApi.deleteOptionValue(payload.valueId);
      return payload;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to delete option value");
    }
  },
);

// Async thunks for Subcategory Options
export const fetchSubcategoryOptions = createAsyncThunk(
  "options/fetchSubcategoryOptions",
  async (subcategoryId: number, { rejectWithValue }) => {
    try {
      const subcategoryOptions =
        await optionApi.getSubcategoryOptions(subcategoryId);
      return { subcategoryId, subcategoryOptions };
    } catch (error: any) {
      return rejectWithValue(
        error.message || "Failed to fetch subcategory options",
      );
    }
  },
);

export const attachOptionToSubcategory = createAsyncThunk(
  "options/attachOptionToSubcategory",
  async (
    payload: {
      subcategoryId: number;
      optionId: number;
      isRequired?: boolean;
      displayOrder?: number;
    },
    { rejectWithValue },
  ) => {
    try {
      const subcategoryOption = await optionApi.attachOptionToSubcategory(
        payload.subcategoryId,
        payload.optionId,
        payload.isRequired,
        payload.displayOrder,
      );
      return subcategoryOption;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to attach option");
    }
  },
);

export const detachOptionFromSubcategory = createAsyncThunk(
  "options/detachOptionFromSubcategory",
  async (
    payload: { subcategoryId: number; optionId: number },
    { rejectWithValue },
  ) => {
    try {
      await optionApi.detachOptionFromSubcategory(
        payload.subcategoryId,
        payload.optionId,
      );
      return payload;
    } catch (error: any) {
      return rejectWithValue(error.message || "Failed to detach option");
    }
  },
);

interface OptionsState {
  options: ProductOption[];
  subcategoryOptions: Record<number, SubcategoryOption[]>; // subcategoryId -> SubcategoryOption[]
  loading: boolean;
  error: string | null;
}

const initialState: OptionsState = {
  options: [],
  subcategoryOptions: {},
  loading: false,
  error: null,
};

const optionsSlice = createSlice({
  name: "options",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Options
      .addCase(fetchOptions.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(
        fetchOptions.fulfilled,
        (state, action: PayloadAction<ProductOption[]>) => {
          state.loading = false;
          state.options = action.payload;
          state.error = null;
        },
      )
      .addCase(fetchOptions.rejected, (state, action) => {
        state.loading = false;
        state.error =
          (action.payload as string) ||
          action.error.message ||
          "Failed to fetch options";
      })

      // Create Option
      .addCase(
        createOption.fulfilled,
        (state, action: PayloadAction<ProductOption>) => {
          state.options.push({
            ...action.payload,
            values: [],
          });
        },
      )

      // Delete Option
      .addCase(
        deleteOption.fulfilled,
        (state, action: PayloadAction<number>) => {
          state.options = state.options.filter(
            (opt) => opt.id !== action.payload,
          );
        },
      )

      // Create Option Value
      .addCase(
        createOptionValue.fulfilled,
        (state, action: PayloadAction<ProductOptionValue>) => {
          const option = state.options.find(
            (opt) => opt.id === action.payload.option_id,
          );
          if (option) {
            if (!option.values) option.values = [];
            option.values.push(action.payload);
          }
        },
      )

      // Bulk Add Option Values
      .addCase(
        createOptionValuesBulk.fulfilled,
        (
          state,
          action: PayloadAction<{
            optionId: number;
            values: ProductOptionValue[];
          }>,
        ) => {
          const option = state.options.find(
            (opt) => opt.id === action.payload.optionId,
          );
          if (option) {
            if (!option.values) option.values = [];
            option.values.push(...action.payload.values);
          }
        },
      )

      // Delete Option Value
      .addCase(
        deleteOptionValue.fulfilled,
        (
          state,
          action: PayloadAction<{ optionId: number; valueId: number }>,
        ) => {
          const option = state.options.find(
            (opt) => opt.id === action.payload.optionId,
          );
          if (option && option.values) {
            option.values = option.values.filter(
              (val) => val.id !== action.payload.valueId,
            );
          }
        },
      )

      // Fetch Subcategory Options
      .addCase(
        fetchSubcategoryOptions.fulfilled,
        (
          state,
          action: PayloadAction<{
            subcategoryId: number;
            subcategoryOptions: SubcategoryOption[];
          }>,
        ) => {
          state.subcategoryOptions[action.payload.subcategoryId] =
            action.payload.subcategoryOptions;
        },
      )

      // Attach Option to Subcategory
      .addCase(
        attachOptionToSubcategory.fulfilled,
        (state, action: PayloadAction<SubcategoryOption>) => {
          const subId = action.payload.subcategory_id;
          if (!state.subcategoryOptions[subId]) {
            state.subcategoryOptions[subId] = [];
          }
          state.subcategoryOptions[subId].push(action.payload);
        },
      )

      // Detach Option from Subcategory
      .addCase(
        detachOptionFromSubcategory.fulfilled,
        (
          state,
          action: PayloadAction<{ subcategoryId: number; optionId: number }>,
        ) => {
          const subId = action.payload.subcategoryId;
          if (state.subcategoryOptions[subId]) {
            state.subcategoryOptions[subId] = state.subcategoryOptions[
              subId
            ].filter((opt) => opt.option_id !== action.payload.optionId);
          }
        },
      );
  },
});

export const { clearError } = optionsSlice.actions;
export default optionsSlice.reducer;
