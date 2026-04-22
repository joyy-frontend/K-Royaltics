import { create } from 'zustand';
import type { Country, Platform } from '../types';

interface DashboardState {
  query: string;
  platform: Platform | 'all';
  country: Country | 'all';
  selectedTrackId: string | null;
  setQuery: (query: string) => void;
  setPlatform: (platform: Platform | 'all') => void;
  setCountry: (country: Country | 'all') => void;
  setSelectedTrackId: (trackId: string | null) => void;
}

export const useDashboardStore = create<DashboardState>((set) => ({
  query: '',
  platform: 'all',
  country: 'all',
  selectedTrackId: null,
  setQuery: (query) => set({ query }),
  setPlatform: (platform) => set({ platform }),
  setCountry: (country) => set({ country }),
  setSelectedTrackId: (selectedTrackId) => set({ selectedTrackId }),
}));
