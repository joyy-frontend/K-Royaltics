export type RawStreamingRecord = Record<string, unknown>;

export interface RawDatasetSource {
  sourceName: string;
  sourceUrl: string;
  rows: RawStreamingRecord[];
}

export interface NormalizedFieldMap {
  track_id?: string;
  track_name: string;
  artist_name: string;
  composer_name?: string;
  album_name?: string;
  release_date?: string;
  platform: string;
  country?: string;
  date: string;
  streams: string;
  youtube_views?: string;
  album_art_url?: string;
  source_name?: string;
  source_url?: string;
}
