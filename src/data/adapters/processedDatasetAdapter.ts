import type { Country, MetricSource, Platform, RoyaltyFactRow } from '../../types';
import { estimateRevenueForPlatform, splitRoyalty } from '../../lib/royalty';

type ProcessedRecord = Record<string, unknown>;

const supportedCountries = new Set<Country>(['KR', 'US', 'JP', 'ID', 'PH', 'TH', 'GLOBAL']);

export function mapProcessedRowsToRoyaltyFacts(rows: unknown): RoyaltyFactRow[] {
  if (!Array.isArray(rows)) {
    return [];
  }

  return rows
    .map((row) => (isRecord(row) ? mapProcessedRowToRoyaltyFact(row) : null))
    .filter((row): row is RoyaltyFactRow => row !== null);
}

function mapProcessedRowToRoyaltyFact(row: ProcessedRecord): RoyaltyFactRow | null {
  const trackName = toText(row.track_name, '');
  const artistName = toText(row.artist_name, '');
  const platform = normalizePlatform(toText(row.platform, 'Spotify'));
  const date = normalizeDate(row.date);

  if (!trackName || !artistName || !date) {
    return null;
  }

  const streams = toPositiveInteger(row.streams);
  const streamsOrRank = toPositiveInteger(row.streams_or_rank ?? row.streams);
  const metricSource = normalizeMetricSource(row.metric_source);
  const estimatedRevenue = estimateRevenueForPlatform(streams, platform);
  const split = splitRoyalty(estimatedRevenue);

  return {
    track_id: toText(row.track_id, createTrackId(artistName, trackName)),
    track_name: trackName,
    artist_name: artistName,
    composer_name: toText(row.composer_name, 'Unknown'),
    album_name: toText(row.album_name, 'Unknown Album'),
    release_date: normalizeDate(row.release_date) ?? '',
    platform,
    country: normalizeCountry(toText(row.country, 'GLOBAL')),
    date,
    streams,
    streams_or_rank: streamsOrRank,
    metric_source: metricSource,
    youtube_views: toPositiveInteger(row.youtube_views),
    estimated_revenue: estimatedRevenue,
    composer_share: split.composer_share,
    lyricist_share: split.lyricist_share,
    arranger_share: split.arranger_share,
    album_art_url: toText(row.album_art_url, ''),
    source_name: toText(row.source_name, 'Processed Kaggle CSV'),
    source_url: toText(row.source_url, ''),
  };
}

function isRecord(value: unknown): value is ProcessedRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function normalizePlatform(value: string): Platform {
  const normalized = value.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (normalized.includes('apple')) {
    return 'Apple Music';
  }
  if (normalized.includes('youtube') || normalized === 'yt') {
    return 'YouTube';
  }
  return 'Spotify';
}

function normalizeCountry(value: string): Country {
  const normalized = value.trim().toUpperCase();
  return supportedCountries.has(normalized as Country) ? (normalized as Country) : 'GLOBAL';
}

function normalizeMetricSource(value: unknown): MetricSource {
  return value === 'rank_surrogate' ? 'rank_surrogate' : 'streams';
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
  const parsed = Number(toText(value, '0').replace(/[$,]/g, ''));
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
