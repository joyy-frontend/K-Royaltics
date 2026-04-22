import type { DailyStreamPoint, PlatformRevenueShare, TrackSummary } from '../../../types';
import { DailyStreamsChart } from '../../../components/charts/DailyStreamsChart';
import { PlatformRevenueChart } from '../../../components/charts/PlatformRevenueChart';
import { RoyaltySplitChart } from '../../../components/charts/RoyaltySplitChart';
import { createRoyaltySplit, formatCompact, formatUsd } from '../../../lib/royalty';

interface TrackDetailPanelProps {
  track: TrackSummary | null;
  dailyStreams: DailyStreamPoint[];
  platformRevenue: PlatformRevenueShare[];
}

export function TrackDetailPanel({ track, dailyStreams, platformRevenue }: TrackDetailPanelProps) {
  if (!track) {
    return (
      <aside className="track-detail-panel empty-detail">
        <h2>Select a track</h2>
        <p>Choose a row in the grid to inspect trend, platform revenue mix, metadata, and split simulation.</p>
      </aside>
    );
  }

  const splits = createRoyaltySplit(track.estimated_revenue);

  return (
    <aside className="track-detail-panel" aria-label="Selected track analysis">
      <div className={`album-art ${track.album_art_url}`} aria-hidden="true">
        <span>{track.artist_name.slice(0, 2).toUpperCase()}</span>
      </div>

      <div className="track-meta">
        <span className="label">Selected Track</span>
        <h2>{track.track_name}</h2>
        <p>{track.artist_name}</p>
      </div>

      <dl className="metadata-list">
        <div>
          <dt>Album</dt>
          <dd>{track.album_name}</dd>
        </div>
        <div>
          <dt>Composer / Producer</dt>
          <dd>{track.composer_name}</dd>
        </div>
        <div>
          <dt>Release Date</dt>
          <dd>{track.release_date}</dd>
        </div>
      </dl>

      <section className="detail-kpis" aria-label="Selected track summary">
        <Metric label="Performance Proxy" value={formatCompact(track.total_streams)} />
        <Metric label="Views" value={formatCompact(track.youtube_views)} />
        <Metric label="Estimated Revenue" value={formatUsd(track.estimated_revenue)} />
      </section>

      <section className="detail-section">
        <div className="section-heading compact">
          <h3>Platform Revenue Mix</h3>
          <span>Estimated</span>
        </div>
        <PlatformRevenueChart rows={platformRevenue} />
      </section>

      <section className="detail-section">
        <div className="section-heading compact">
          <h3>Daily Performance Trend</h3>
          <span>{dailyStreams.length} days</span>
        </div>
        <DailyStreamsChart points={dailyStreams} />
      </section>

      <section className="split-panel" aria-label="Royalty split simulation">
        <div className="section-heading compact">
          <h3>Royalty Split Summary</h3>
          <span>40 / 40 / 20</span>
        </div>
        <RoyaltySplitChart splits={splits} />
        {splits.map((split) => (
          <div className="split-row" key={split.role}>
            <div>
              <strong>{split.role}</strong>
              <span>{split.percentage}%</span>
            </div>
            <output>{formatUsd(split.amount)}</output>
          </div>
        ))}
      </section>
    </aside>
  );
}

interface MetricProps {
  label: string;
  value: string;
}

function Metric({ label, value }: MetricProps) {
  return (
    <article>
      <span>{label}</span>
      <strong>{value}</strong>
    </article>
  );
}
