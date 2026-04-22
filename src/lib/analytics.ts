import type {
  Country,
  DailyStreamPoint,
  Platform,
  PlatformRevenueShare,
  RoyaltyFactRow,
  TrackSummary,
} from '../types';

export interface DashboardFilters {
  query: string;
  platform: Platform | 'all';
  country: Country | 'all';
}

export function filterFacts(rows: RoyaltyFactRow[], filters: DashboardFilters): RoyaltyFactRow[] {
  const normalizedQuery = filters.query.trim().toLowerCase();

  return rows.filter((row) => {
    const matchesQuery =
      normalizedQuery.length === 0 ||
      row.track_name.toLowerCase().includes(normalizedQuery) ||
      row.artist_name.toLowerCase().includes(normalizedQuery) ||
      row.composer_name.toLowerCase().includes(normalizedQuery) ||
      row.album_name.toLowerCase().includes(normalizedQuery);
    const matchesPlatform = filters.platform === 'all' || row.platform === filters.platform;
    const matchesCountry = filters.country === 'all' || row.country === filters.country;

    return matchesQuery && matchesPlatform && matchesCountry;
  });
}

export function summarizeTracks(rows: RoyaltyFactRow[]): TrackSummary[] {
  const byTrack = new Map<string, RoyaltyFactRow[]>();

  rows.forEach((row) => {
    const existing = byTrack.get(row.track_id) ?? [];
    existing.push(row);
    byTrack.set(row.track_id, existing);
  });

  return Array.from(byTrack.entries())
    .map(([trackId, facts]) => {
      const first = facts[0];
      const totals = facts.reduce(
        (acc, row) => ({
          streams: acc.streams + row.streams,
          youtubeViews: acc.youtubeViews + row.youtube_views,
          revenue: acc.revenue + row.estimated_revenue,
          composer: acc.composer + row.composer_share,
          lyricist: acc.lyricist + row.lyricist_share,
          arranger: acc.arranger + row.arranger_share,
        }),
        { streams: 0, youtubeViews: 0, revenue: 0, composer: 0, lyricist: 0, arranger: 0 },
      );

      return {
        track_id: trackId,
        track_name: first.track_name,
        artist_name: first.artist_name,
        composer_name: first.composer_name,
        album_name: first.album_name,
        release_date: first.release_date,
        album_art_url: first.album_art_url,
        total_streams: totals.streams,
        youtube_views: totals.youtubeViews,
        estimated_revenue: totals.revenue,
        composer_share: totals.composer,
        lyricist_share: totals.lyricist,
        arranger_share: totals.arranger,
        top_platform: getTopPlatform(facts),
        top_country: getTopCountry(facts),
        latest_date: facts.reduce((latest, row) => (row.date > latest ? row.date : latest), first.date),
        source_name: first.source_name,
        source_url: first.source_url,
      };
    })
    .sort((a, b) => b.estimated_revenue - a.estimated_revenue);
}

export function getTrackFacts(rows: RoyaltyFactRow[], trackId: string | null): RoyaltyFactRow[] {
  if (!trackId) {
    return [];
  }

  return rows.filter((row) => row.track_id === trackId);
}

export function getDailyStreams(rows: RoyaltyFactRow[]): DailyStreamPoint[] {
  const byDate = new Map<string, number>();

  rows.forEach((row) => {
    byDate.set(row.date, (byDate.get(row.date) ?? 0) + row.streams);
  });

  return Array.from(byDate.entries())
    .map(([date, streams]) => ({ date, streams }))
    .sort((a, b) => a.date.localeCompare(b.date));
}

export function getPlatformRevenue(rows: RoyaltyFactRow[]): PlatformRevenueShare[] {
  const byPlatform = new Map<Platform, number>();

  rows.forEach((row) => {
    byPlatform.set(row.platform, (byPlatform.get(row.platform) ?? 0) + row.estimated_revenue);
  });

  return Array.from(byPlatform.entries())
    .map(([platform, estimated_revenue]) => ({ platform, estimated_revenue }))
    .sort((a, b) => b.estimated_revenue - a.estimated_revenue);
}

function getTopPlatform(rows: RoyaltyFactRow[]): Platform {
  return getTopBy(rows, 'platform');
}

function getTopCountry(rows: RoyaltyFactRow[]): Country {
  return getTopBy(rows, 'country');
}

function getTopBy<T extends 'platform' | 'country'>(rows: RoyaltyFactRow[], field: T): RoyaltyFactRow[T] {
  const totals = new Map<RoyaltyFactRow[T], number>();

  rows.forEach((row) => {
    totals.set(row[field], (totals.get(row[field]) ?? 0) + row.streams);
  });

  return Array.from(totals.entries()).sort((a, b) => b[1] - a[1])[0][0];
}
