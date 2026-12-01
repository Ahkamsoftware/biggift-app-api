import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import axios from 'axios';
import aboutData from '@/data/about.json';

interface Stat {
  label: string;
  value: string;
}

interface Story {
  description: string;
  stats: Stat[];
  certification: string;
}

interface Value {
  title: string;
  description: string;
  icon: string;
}

interface JourneyItem {
  year: number;
  title: string;
  description: string;
}

interface Leader {
  name: string;
  role: string;
  bio: string;
  image: string;
}

interface AboutState {
  story: Story | null;
  vision: string;
  mission: string;
  values: Value[];
  journey: JourneyItem[];
  leadership: Leader[];
  loading: boolean;
  error: string | null;
}

const initialState: AboutState = {
  story: null,
  vision: '',
  mission: '',
  values: [],
  journey: [],
  leadership: [],
  loading: false,
  error: null,
};

export const fetchAbout = createAsyncThunk(
  'about/fetchAbout',
  async () => {
   return aboutData;
    // const response = await axios.get('/data/about');
    // return response.data.data;
  }
);

const aboutSlice = createSlice({
  name: 'about',
  initialState,
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchAbout.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAbout.fulfilled, (state, action) => {
        state.loading = false;
        state.story = action.payload.story;
        state.vision = action.payload.vision;
        state.mission = action.payload.mission;
        state.values = action.payload.values;
        state.journey = action.payload.journey;
        state.leadership = action.payload.leadership;
      })
      .addCase(fetchAbout.rejected, (state, action) => {
        state.loading = false;
        state.error = action.error.message || 'Failed to fetch about data';
      });
  },
});

export default aboutSlice.reducer;