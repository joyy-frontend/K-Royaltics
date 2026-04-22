import { KpiCard } from '../../components/KpiCard';
import { useDashboardData } from '../../hooks/useDashboardData';
import { formatCompact, formatUsd } from '../../lib/royalty';
import { TrackDetailPanel } from '../tracks/components/TrackDetailPanel';
import { TracksGrid } from '../tracks/components/TracksGrid';
import { DashboardHeader } from './components/DashboardHeader';
import { FilterPanel } from './components/FilterPanel';

export function DashboardPage() {
  const {
    filters,
    actions,
    filteredFacts,
    trackSummaries,
    selectedTrack,
    selectedTrackId,
    dailyStreams,
    platformRevenue,
    isLoading,
    dataError,
    totals,
  } = useDashboardData();
  const metricDetail = filteredFacts.some((row) => row.metric_source === 'rank_surrogate')
    ? 'Rank-based proxy metric'
    : 'Actual stream field';

  return (
    <main className="app-shell">
      <DashboardHeader />

      <section className="summary-strip" aria-label="Dashboard summary">
        <KpiCard label="Fact rows" value={formatCompact(filteredFacts.length)} detail="Daily platform-country rows" />
        <KpiCard label="Tracks" value={trackSummaries.length.toString()} detail="Aggregated records" />
        <KpiCard label="Performance metric" value={formatCompact(totals.streams)} detail={metricDetail} />
        <KpiCard label="YouTube views" value={formatCompact(totals.views)} detail="Video trend proxy" />
        <KpiCard label="Estimated revenue" value={formatUsd(totals.revenue)} detail="Scenario based" />
      </section>

      <section className="dashboard-grid">
        <FilterPanel
          query={filters.query}
          platform={filters.platform}
          country={filters.country}
          onQueryChange={actions.setQuery}
          onPlatformChange={actions.setPlatform}
          onCountryChange={actions.setCountry}
        />

        {dataError ? (
          <section className="data-alert" role="status">
            <h2>Processed dataset unavailable</h2>
            <p>{dataError}</p>
            <p>Run `python3 scripts/prepare_dataset.py` after placing a Kaggle CSV in `data/raw`.</p>
          </section>
        ) : null}

        <TracksGrid
          rows={trackSummaries}
          selectedTrackId={selectedTrackId}
          quickFilterText={filters.query}
          isLoading={isLoading}
          onSelectTrack={actions.setSelectedTrackId}
        />
        <TrackDetailPanel track={selectedTrack} dailyStreams={dailyStreams} platformRevenue={platformRevenue} />
      </section>
    </main>
  );
}
