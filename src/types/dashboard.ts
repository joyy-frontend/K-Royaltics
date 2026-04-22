import type { Country, Platform } from './tracks';

export interface DashboardFiltersState {
  query: string;
  platform: Platform | 'all';
  country: Country | 'all';
}
