import { useEffect, useMemo, useState } from 'react';
import type { RoyaltyFactRow } from '../types';
import { mapProcessedRowsToRoyaltyFacts } from '../data/adapters/processedDatasetAdapter';
import { filterFacts, getDailyStreams, getPlatformRevenue, getTrackFacts, summarizeTracks } from '../lib/analytics';
import { useDashboardStore } from '../store/dashboardStore';

const processedDatasetUrl = '/data/processed/royalty_facts.json';

export function useDashboardData() {
  const {
    query,
    platform,
    country,
    selectedTrackId,
    setQuery,
    setPlatform,
    setCountry,
    setSelectedTrackId,
  } = useDashboardStore();

  const [facts, setFacts] = useState<RoyaltyFactRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dataError, setDataError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;

    async function loadProcessedDataset() {
      setIsLoading(true);
      setDataError(null);

      try {
        const response = await fetch(processedDatasetUrl);
        if (!response.ok) {
          throw new Error(`Could not load ${processedDatasetUrl} (${response.status})`);
        }

        const payload: unknown = await response.json();
        const mappedFacts = mapProcessedRowsToRoyaltyFacts(payload);

        if (isMounted) {
          setFacts(mappedFacts);
        }
      } catch (error) {
        if (isMounted) {
          setFacts([]);
          setDataError(error instanceof Error ? error.message : 'Could not load processed dataset.');
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    void loadProcessedDataset();

    return () => {
      isMounted = false;
    };
  }, []);

  const filteredFacts = useMemo(() => filterFacts(facts, { query, platform, country }), [facts, query, platform, country]);

  const trackSummaries = useMemo(() => summarizeTracks(filteredFacts), [filteredFacts]);

  useEffect(() => {
    if (!selectedTrackId && trackSummaries[0]) {
      setSelectedTrackId(trackSummaries[0].track_id);
      return;
    }

    if (selectedTrackId && !trackSummaries.some((track) => track.track_id === selectedTrackId)) {
      setSelectedTrackId(trackSummaries[0]?.track_id ?? null);
    }
  }, [selectedTrackId, setSelectedTrackId, trackSummaries]);

  const selectedTrack = useMemo(
    () => trackSummaries.find((track) => track.track_id === selectedTrackId) ?? null,
    [selectedTrackId, trackSummaries],
  );

  const selectedFacts = useMemo(() => getTrackFacts(filteredFacts, selectedTrackId), [filteredFacts, selectedTrackId]);
  const dailyStreams = useMemo(() => getDailyStreams(selectedFacts), [selectedFacts]);
  const platformRevenue = useMemo(() => getPlatformRevenue(selectedFacts), [selectedFacts]);

  const totals = useMemo(
    () =>
      trackSummaries.reduce(
        (acc, track) => ({
          streams: acc.streams + track.total_streams,
          views: acc.views + track.youtube_views,
          revenue: acc.revenue + track.estimated_revenue,
        }),
        { streams: 0, views: 0, revenue: 0 },
      ),
    [trackSummaries],
  );

  return {
    filters: { query, platform, country },
    actions: { setQuery, setPlatform, setCountry, setSelectedTrackId },
    isLoading,
    dataError,
    filteredFacts,
    trackSummaries,
    selectedTrack,
    selectedTrackId,
    dailyStreams,
    platformRevenue,
    totals,
  };
}
