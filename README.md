# K-ROYALTICS

K-ROYALTICS is an interactive K-pop royalties and trend data visualizer for labels, publishers, A&R teams, producers, PMs, and data analysts.

It is a frontend-first portfolio prototype powered by processed Kaggle CSV exports. Royalty values are transparent estimates and do not claim to show actual settlement data.

## Features

- AG Grid catalog table for track-level exploration.
- Search plus platform and country filters.
- Row selection that updates a right-side detail analysis panel.
- Reusable Highcharts components for daily streaming trend and platform revenue mix.
- Album metadata, composer/producer field, and album-art style visual treatment.
- Royalty split simulation for composer, lyricist, and arranger.
- Memoized filtering, aggregation, chart options, and grid column definitions.

## Royalty Rules

Estimated revenue per stream:

- Spotify: `$0.004`
- Apple Music: `$0.008`
- YouTube: `$0.0015`

Split simulation:

- Composer: `total * 0.4`
- Lyricist: `total * 0.4`
- Arranger: `total * 0.2`

All displayed revenue values are estimated simulation outputs.

## Data Model

The frontend reads only processed data from:

```text
public/data/processed/royalty_facts.json
```

The canonical frontend schema is:

```csv
track_id,track_name,artist_name,album_name,release_date,date,platform,country,streams_or_rank,metric_source,streams,rank,youtube_views,estimated_revenue,composer_share,lyricist_share,arranger_share,album_art_url,source_name,source_url
```

The UI does not import mock data and does not depend on raw CSV column names. Raw Kaggle CSVs are normalized by Python first, then guarded again in the frontend adapter:

- `scripts/inspect_schema.py`: scans `data/raw/*.csv` and writes `data/processed/schema_report.json`.
- `scripts/prepare_dataset.py`: selects one main CSV, normalizes fields, calculates estimated royalties, and writes processed outputs.
- `src/data/adapters/processedDatasetAdapter.ts`: converts processed JSON rows into `RoyaltyFactRow` view models.

Raw Kaggle rows may look like:

```ts
{
  Track: '...',
  artist: '...',
  Service: 'Spotify',
  Market: 'KR',
  'Chart Date': '2024-01-01',
  Streams: '242,100'
}
```

After preparation, React receives:

```ts
{
  track_id: '...',
  track_name: '...',
  artist_name: '...',
  platform: 'Spotify',
  country: 'KR',
  date: '2024-01-01',
  streams: 242100,
  streams_or_rank: 242100,
  metric_source: 'streams',
  estimated_revenue: 968.4,
  composer_share: 387.36,
  lyricist_share: 387.36,
  arranger_share: 193.68
}
```

Supported column aliases include:

- `track`, `song`, `title` -> `track_name`
- `artist`, `artists`, `main_artist` -> `artist_name`
- `service`, `source_platform` -> `platform`
- `market`, `region` -> `country`
- `chart_date`, `snapshot_date`, `day` -> `date`
- `streams`, `stream_count`, `plays` -> `streams`
- `rank`, `position`, `chart_position` -> `rank`
- `views`, `video_views` -> `youtube_views`

If real streams exist, estimated revenue is calculated from streams. If streams do not exist, `prepare_dataset.py` creates a rank-based surrogate metric and marks those rows with `metric_source: "rank_surrogate"`. Those values are useful for dashboard interaction only, not revenue claims.

## Structure

```text
src/
  components/
    charts/
    KpiCard.tsx
  features/
    dashboard/
    tracks/
  hooks/
  data/
  lib/
  types/
  store/
```

Key files:

- `src/App.tsx`: app entry that renders the dashboard feature.
- `src/features/dashboard/DashboardPage.tsx`: three-column dashboard layout orchestration.
- `src/features/dashboard/components/FilterPanel.tsx`: left-side search and filters.
- `src/features/tracks/components/TracksGrid.tsx`: AG Grid track table.
- `src/features/tracks/components/TrackDetailPanel.tsx`: selected track analysis panel.
- `src/components/charts/DailyStreamsChart.tsx`: reusable daily stream line chart.
- `src/components/charts/PlatformRevenueChart.tsx`: reusable platform mix chart.
- `src/components/charts/RoyaltySplitChart.tsx`: reusable royalty split chart.
- `src/features/tracks/charts/chartOptions.ts`: testable Highcharts option builders.
- `src/features/tracks/charts/chartTheme.ts`: shared chart palette and typography.
- `src/hooks/useDashboardData.ts`: memoized filtering, aggregation, and selected-track derivations.
- `src/lib/analytics.ts`: filtering and aggregation utilities.
- `src/lib/royalty.ts`: payout assumptions and split rules.
- `src/types/`: domain TypeScript models.
- `scripts/inspect_schema.py`: raw CSV schema report.
- `scripts/prepare_dataset.py`: Kaggle CSV preparation pipeline.

## AG Grid Performance Notes

The track table is structured to make large catalog datasets easier to handle:

- Column definitions live in `src/features/tracks/grid/trackGridColumns.ts` outside React render, so AG Grid can preserve column state across parent updates.
- `TracksGrid` is wrapped in `memo`, and event handlers such as row click, row ID, row class, and grid ready are stabilized with `useCallback`.
- `getRowId` uses `track_id`, which lets AG Grid update row state without treating every row as new data.
- `cacheQuickFilter` is enabled for faster repeated search filtering on larger row sets.
- `rowBuffer` is set deliberately instead of rendering an excessive offscreen buffer.
- Loading and empty states use AG Grid overlays, keeping table layout stable while data changes.
- Row selection is single-select and drives `selectedTrackId`, which is the explicit contract between the grid and the side analysis panel.

## Install

```bash
npm install
```

Optional Python preprocessing dependency:

```bash
python3 -m pip install -r requirements.txt
```

## Run

```bash
npm run dev
```

Open `http://localhost:5173/`.

## Deployment

Live demo: `TODO: add Vercel production URL`

This project is configured for Vercel static deployment.

Vercel settings:

- Build command: `npm run build`
- Output directory: `dist`
- SPA rewrite: `/(.*)` -> `/index.html`

Required production data file:

```text
public/data/processed/royalty_facts.json
```

Raw Kaggle files in `data/raw` are intentionally excluded from deployment. The processed JSON in `public/data/processed` is included so the app can fetch `/data/processed/royalty_facts.json` in production.

Deploy with Vercel CLI:

```bash
npm install -g vercel
vercel login
vercel --prod
```

If the processed dataset needs to be refreshed before deployment:

```bash
npm run download:kaggle -- --dataset asaniczka/top-spotify-songs-in-73-countries-daily-updated
npm run inspect:data
npm run prepare:data
npm run build
vercel --prod
```

## Verify

```bash
npm run build
```

## Real Kaggle Data Pipeline

Place real Kaggle CSV files in `data/raw/`. The repository currently does not include Kaggle data; `data/raw` is expected to be populated locally.

Install and authenticate Kaggle CLI:

```bash
python3 -m pip install kaggle
mkdir -p ~/.kaggle
```

Download `kaggle.json` from Kaggle Account settings, place it at `~/.kaggle/kaggle.json`, then run:

```bash
chmod 600 ~/.kaggle/kaggle.json
```

Download a dataset into `data/raw`:

```bash
npm run download:kaggle -- --dataset ericwan1/kpop-artists-and-full-spotify-discography
```

or:

```bash
KAGGLE_DATASET=ericwan1/kpop-artists-and-full-spotify-discography npm run download:kaggle
```

The download script uses Kaggle CLI under the hood:

```bash
kaggle datasets download -d ericwan1/kpop-artists-and-full-spotify-discography -p data/raw
```

It unzips the downloaded archive into `data/raw`.

Inspect available raw CSV files:

```bash
npm run inspect:data
```

This writes:

```text
data/processed/schema_report.json
```

The report includes file names, row counts, columns, dtypes, null ratios, and sample rows.

Prepare the main dataset:

```bash
npm run prepare:data
```

Outputs are written to:

```text
data/processed/royalty_facts.csv
data/processed/royalty_facts.json
data/processed/dataset_summary.json
public/data/processed/royalty_facts.json
```

Use a specific CSV:

```bash
python3 scripts/prepare_dataset.py --input data/raw/your_kaggle_file.csv
```

Main dataset selection:

- `prepare_dataset.py` scores CSVs by whether they include stream-like or rank-like columns plus required identity fields.
- The MVP uses one selected main dataset.
- Metadata enrichment can be added as a second pass by normalizing additional CSVs and left-joining on `track_id`, falling back to `track_name + artist_name`.

Minimum identity fields:

```csv
track_name,artist_name
```

Metric requirement:

- stream-like column: `streams`, `stream_count`, `plays`, `play_count`
- or rank-like column: `rank`, `position`, `chart_position`, `daily_rank`

If only rank exists, the pipeline creates a surrogate stream metric:

```text
surrogate_streams = (101 - clipped_rank_1_to_100) * 1000
```

This fallback is marked in `metric_source` and should be described as a proxy, not real streaming volume.

## Current Raw Data Status

## Latest Real Data Strategy

The current MVP source of truth is the latest chart dataset:

```text
asaniczka/top-spotify-songs-in-73-countries-daily-updated
```

The app does not use the older K-pop discography CSV as the main source. Those older files may remain in `data/raw` for future metadata enrichment, but `scripts/prepare_dataset.py` explicitly prioritizes:

```text
data/raw/universal_top_spotify_songs.csv
```

Latest-data filters applied during preparation:

- `date >= 2025-01-01`
- primary market: `country == KR`
- if no KR rows exist, fallback to a K-pop artist allowlist

Current processed dataset:

```text
data/processed/royalty_facts.csv
data/processed/royalty_facts.json
public/data/processed/royalty_facts.json
```

Current summary:

- main dataset: `data/raw/universal_top_spotify_songs.csv`
- processed rows: `7,700`
- unique tracks: `210`
- date range: `2025-01-01` to `2025-06-11`
- country: `KR`

Visible latest artists include Jimin, Jin, Jung Kook, aespa, WOODZ, V, Lim Young Woong, 10CM, IU, MEOVV, and LE SSERAFIM.

Important limitation: this daily Spotify chart dataset includes rank, popularity, and audio features, but not real stream counts. The pipeline therefore sets `metric_source: "rank_surrogate"` and creates a rank-based performance proxy. Estimated revenue is a transparent simulation proxy in this mode, not a real stream-derived royalty estimate.

## Historical Metadata Dataset

The older metadata dataset is:

```text
ericwan1/kpop-artists-and-full-spotify-discography
```

Downloaded raw CSV files:

- `data/raw/273_kArtists.csv`
- `data/raw/album_to_track_df.csv`
- `data/raw/artist_appears_on_df.csv`
- `data/raw/compilation_track.csv`
- `data/raw/single_album_track_data.csv`

These files are not the main source for the current dashboard. They are candidates for future metadata joins on `track_id`, falling back to `track_name + artist_name`.

## Next Improvements

1. Add a real Kaggle CSV to `data/raw` and run `npm run inspect:data`.
2. Add Vite manual chunks for AG Grid and Highcharts to reduce initial bundle size.
3. Add persisted filter state and CSV export for selected catalog slices.
