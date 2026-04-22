export type Platform = 'Spotify' | 'Apple Music' | 'YouTube';

export type Country = 'KR' | 'US' | 'JP' | 'ID' | 'PH' | 'TH' | 'GLOBAL';

export type MetricSource = 'streams' | 'rank_surrogate';

export interface RoyaltyFactRow {
  track_id: string;
  track_name: string;
  artist_name: string;
  composer_name: string;
  album_name: string;
  release_date: string;
  platform: Platform;
  country: Country;
  date: string;
  streams: number;
  streams_or_rank: number;
  metric_source: MetricSource;
  youtube_views: number;
  estimated_revenue: number;
  composer_share: number;
  lyricist_share: number;
  arranger_share: number;
  album_art_url: string;
  source_name: string;
  source_url: string;
}

export interface TrackSummary {
  track_id: string;
  track_name: string;
  artist_name: string;
  composer_name: string;
  album_name: string;
  release_date: string;
  album_art_url: string;
  total_streams: number;
  youtube_views: number;
  estimated_revenue: number;
  composer_share: number;
  lyricist_share: number;
  arranger_share: number;
  top_platform: Platform;
  top_country: Country;
  latest_date: string;
  source_name: string;
  source_url: string;
}

export interface PlatformRevenueShare {
  platform: Platform;
  estimated_revenue: number;
}

export interface DailyStreamPoint {
  date: string;
  streams: number;
}

export interface RoyaltySplit {
  role: 'Composer' | 'Lyricist' | 'Arranger';
  amount: number;
  percentage: number;
}
