import type { Country, NormalizedFieldMap, Platform, RawDatasetSource, RawStreamingRecord, RoyaltyFactRow } from '../../types';
import { estimateRevenueForPlatform, splitRoyalty } from '../../lib/royalty';

const columnAliases: Record<string, keyof NormalizedFieldMap> = {
  track_id: 'track_id',
  trackid: 'track_id',
  song_id: 'track_id',
  spotify_id: 'track_id',
  isrc: 'track_id',
  track_name: 'track_name',
  track: 'track_name',
  song: 'track_name',
  song_name: 'track_name',
  title: 'track_name',
  artist_name: 'artist_name',
  artist: 'artist_name',
  artists: 'artist_name',
  main_artist: 'artist_name',
  composer_name: 'composer_name',
  composer: 'composer_name',
  producer: 'composer_name',
  writers: 'composer_name',
  album_name: 'album_name',
  album: 'album_name',
  release: 'album_name',
  release_date: 'release_date',
  released: 'release_date',
  date_released: 'release_date',
  platform: 'platform',
  service: 'platform',
  source_platform: 'platform',
  country: 'country',
  market: 'country',
  region: 'country',
  date: 'date',
  chart_date: 'date',
  snapshot_date: 'date',
  day: 'date',
  streams: 'streams',
  stream_count: 'streams',
  plays: 'streams',
  play_count: 'streams',
  youtube_views: 'youtube_views',
  views: 'youtube_views',
  video_views: 'youtube_views',
  album_art_url: 'album_art_url',
  cover_url: 'album_art_url',
  image_url: 'album_art_url',
  source_name: 'source_name',
  source: 'source_name',
  source_url: 'source_url',
  url: 'source_url',
};

const requiredFields: Array<keyof NormalizedFieldMap> = ['track_name', 'artist_name', 'platform', 'date', 'streams'];

const supportedCountries = new Set<Country>(['KR', 'US', 'JP', 'ID', 'PH', 'TH', 'GLOBAL']);

export function mapRawDatasetToRoyaltyFacts(dataset: RawDatasetSource): RoyaltyFactRow[] {
  return dataset.rows
    .map((row, index) => mapRawRecordToRoyaltyFact(row, dataset, index))
    .filter((row): row is RoyaltyFactRow => row !== null);
}

export function mapRawRecordToRoyaltyFact(
  rawRecord: RawStreamingRecord,
  dataset: Pick<RawDatasetSource, 'sourceName' | 'sourceUrl'>,
  index: number,
): RoyaltyFactRow | null {
  const normalized = normalizeRawRecord(rawRecord);
  assertRequiredFields(normalized, index);

  const trackName = toText(readNormalizedValue(rawRecord, normalized, 'track_name'), 'Unknown Track');
  const artistName = toText(readNormalizedValue(rawRecord, normalized, 'artist_name'), 'Unknown Artist');
  const platform = normalizePlatform(toText(readNormalizedValue(rawRecord, normalized, 'platform'), 'Spotify'));
  const date = normalizeDate(readNormalizedValue(rawRecord, normalized, 'date'));

  if (!date) {
    return null;
  }

  const streams = toPositiveInteger(readNormalizedValue(rawRecord, normalized, 'streams'));
  const estimatedRevenue = estimateRevenueForPlatform(streams, platform);
  const split = splitRoyalty(estimatedRevenue);

  return {
    track_id: toText(readNormalizedValue(rawRecord, normalized, 'track_id'), createTrackId(artistName, trackName)),
    track_name: trackName,
    artist_name: artistName,
    composer_name: toText(readNormalizedValue(rawRecord, normalized, 'composer_name'), 'Unknown'),
    album_name: toText(readNormalizedValue(rawRecord, normalized, 'album_name'), 'Unknown Album'),
    release_date: normalizeDate(readNormalizedValue(rawRecord, normalized, 'release_date')) ?? '',
    platform,
    country: normalizeCountry(toText(readNormalizedValue(rawRecord, normalized, 'country'), 'GLOBAL')),
    date,
    streams,
    streams_or_rank: streams,
    metric_source: 'streams',
    youtube_views: toPositiveInteger(readNormalizedValue(rawRecord, normalized, 'youtube_views')),
    estimated_revenue: estimatedRevenue,
    composer_share: split.composer_share,
    lyricist_share: split.lyricist_share,
    arranger_share: split.arranger_share,
    album_art_url: toText(readNormalizedValue(rawRecord, normalized, 'album_art_url'), ''),
    source_name: toText(readNormalizedValue(rawRecord, normalized, 'source_name'), dataset.sourceName),
    source_url: toText(readNormalizedValue(rawRecord, normalized, 'source_url'), dataset.sourceUrl),
  };
}

export function normalizeRawRecord(record: RawStreamingRecord): Partial<NormalizedFieldMap> {
  return Object.keys(record).reduce<Partial<NormalizedFieldMap>>((acc, key) => {
    const normalizedColumn = normalizeColumnName(key);
    const mappedField = columnAliases[normalizedColumn];
    if (mappedField && acc[mappedField] === undefined) {
      acc[mappedField] = key;
    }
    return acc;
  }, {});
}

export function normalizeColumnName(column: string): string {
  return column
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

function assertRequiredFields(fieldMap: Partial<NormalizedFieldMap>, index: number): void {
  const missing = requiredFields.filter((field) => !fieldMap[field]);
  if (missing.length > 0) {
    throw new Error(`Raw row ${index + 1} is missing required fields after normalization: ${missing.join(', ')}`);
  }
}

function readNormalizedValue(
  record: RawStreamingRecord,
  fieldMap: Partial<NormalizedFieldMap>,
  field: keyof NormalizedFieldMap,
): unknown {
  const sourceColumn = fieldMap[field];
  return sourceColumn ? record[sourceColumn] : undefined;
}

function normalizePlatform(value: string): Platform {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

  if (normalized === 'spotify' || normalized === 'spotify charts') {
    return 'Spotify';
  }

  if (normalized === 'apple' || normalized === 'apple music' || normalized === 'itunes') {
    return 'Apple Music';
  }

  if (normalized === 'youtube' || normalized === 'you tube' || normalized === 'youtube music' || normalized === 'yt') {
    return 'YouTube';
  }

  return 'Spotify';
}

function normalizeCountry(value: string): Country {
  const normalized = value.trim().toUpperCase();
  return supportedCountries.has(normalized as Country) ? (normalized as Country) : 'GLOBAL';
}

function normalizeDate(value: unknown): string | null {
  const text = toText(value, '');
  if (!text) {
    return null;
  }

  const parsed = new Date(text);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  return parsed.toISOString().slice(0, 10);
}

function toText(value: unknown, fallback: string): string {
  if (value === null || value === undefined) {
    return fallback;
  }

  const text = String(value).trim();
  return text.length > 0 ? text : fallback;
}

function toPositiveInteger(value: unknown): number {
  const cleaned = toText(value, '0').replace(/[$,]/g, '');
  const parsed = Number(cleaned);
  if (!Number.isFinite(parsed)) {
    return 0;
  }

  return Math.max(0, Math.round(parsed));
}

function createTrackId(artistName: string, trackName: string): string {
  return `${artistName}-${trackName}`
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}
