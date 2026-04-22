import type { DailyStreamPoint, PlatformRevenueShare, RoyaltySplit } from './tracks';

export interface DailyStreamsChartInput {
  points: DailyStreamPoint[];
}

export interface PlatformRevenueChartInput {
  rows: PlatformRevenueShare[];
}

export interface RoyaltySplitChartInput {
  splits: RoyaltySplit[];
}

export interface ChartEmptyStateProps {
  title: string;
  message: string;
}
