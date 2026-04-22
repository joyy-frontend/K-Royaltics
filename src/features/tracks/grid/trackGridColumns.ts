import type { ColDef, ValueFormatterParams } from 'ag-grid-community';
import type { TrackSummary } from '../../../types';
import { formatCompact, formatUsd } from '../../../lib/royalty';

const numberFilterParams = {
  buttons: ['reset', 'apply'],
  closeOnApply: true,
};

const textFilterParams = {
  buttons: ['reset', 'apply'],
  closeOnApply: true,
  trimInput: true,
};

function compactNumberFormatter(params: ValueFormatterParams<TrackSummary, number>) {
  return formatCompact(params.value ?? 0);
}

function usdFormatter(params: ValueFormatterParams<TrackSummary, number>) {
  return formatUsd(params.value ?? 0);
}

function dateFormatter(params: ValueFormatterParams<TrackSummary, string>) {
  if (!params.value) {
    return '';
  }

  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
  }).format(new Date(`${params.value}T00:00:00`));
}

export const trackGridDefaultColDef: ColDef<TrackSummary> = {
  sortable: true,
  filter: true,
  resizable: true,
  floatingFilter: true,
  suppressHeaderMenuButton: false,
};

// Kept outside React render so AG Grid can preserve column state across parent renders.
export const trackGridColumnDefs: Array<ColDef<TrackSummary>> = [
  {
    field: 'track_name',
    headerName: 'Track',
    minWidth: 190,
    pinned: 'left',
    checkboxSelection: true,
    headerCheckboxSelection: false,
    filter: 'agTextColumnFilter',
    filterParams: textFilterParams,
  },
  {
    field: 'artist_name',
    headerName: 'Artist',
    minWidth: 155,
    pinned: 'left',
    filter: 'agTextColumnFilter',
    filterParams: textFilterParams,
  },
  {
    field: 'composer_name',
    headerName: 'Composer / Producer',
    minWidth: 230,
    filter: 'agTextColumnFilter',
    filterParams: textFilterParams,
  },
  {
    field: 'album_name',
    headerName: 'Album',
    minWidth: 155,
    filter: 'agTextColumnFilter',
    filterParams: textFilterParams,
  },
  {
    field: 'release_date',
    headerName: 'Release',
    width: 140,
    valueFormatter: dateFormatter,
    filter: 'agDateColumnFilter',
  },
  {
    field: 'top_platform',
    headerName: 'Top Platform',
    width: 145,
    filter: 'agSetColumnFilter',
  },
  {
    field: 'top_country',
    headerName: 'Top Country',
    width: 130,
    filter: 'agSetColumnFilter',
  },
  {
    field: 'total_streams',
    headerName: 'Streams / Rank Proxy',
    width: 135,
    sort: 'desc',
    type: 'rightAligned',
    valueFormatter: compactNumberFormatter,
    filter: 'agNumberColumnFilter',
    filterParams: numberFilterParams,
  },
  {
    field: 'youtube_views',
    headerName: 'YouTube Views',
    width: 155,
    type: 'rightAligned',
    valueFormatter: compactNumberFormatter,
    filter: 'agNumberColumnFilter',
    filterParams: numberFilterParams,
  },
  {
    field: 'estimated_revenue',
    headerName: 'Estimated Revenue',
    minWidth: 180,
    type: 'rightAligned',
    valueFormatter: usdFormatter,
    filter: 'agNumberColumnFilter',
    filterParams: numberFilterParams,
  },
  {
    field: 'composer_share',
    headerName: 'Composer Share',
    minWidth: 155,
    type: 'rightAligned',
    valueFormatter: usdFormatter,
    filter: 'agNumberColumnFilter',
    filterParams: numberFilterParams,
  },
  {
    field: 'lyricist_share',
    headerName: 'Lyricist Share',
    minWidth: 150,
    type: 'rightAligned',
    valueFormatter: usdFormatter,
    filter: 'agNumberColumnFilter',
    filterParams: numberFilterParams,
  },
  {
    field: 'arranger_share',
    headerName: 'Arranger Share',
    minWidth: 150,
    type: 'rightAligned',
    valueFormatter: usdFormatter,
    filter: 'agNumberColumnFilter',
    filterParams: numberFilterParams,
  },
];
