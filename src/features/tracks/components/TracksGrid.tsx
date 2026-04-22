import { memo, useCallback, useEffect, useMemo, useRef } from 'react';
import { AgGridReact } from 'ag-grid-react';
import type { GridApi, GridReadyEvent, RowClassParams, RowClickedEvent } from 'ag-grid-community';
import type { TrackSummary } from '../../../types';
import { trackGridColumnDefs, trackGridDefaultColDef } from '../grid/trackGridColumns';

interface TracksGridProps {
  rows: TrackSummary[];
  selectedTrackId: string | null;
  quickFilterText: string;
  isLoading?: boolean;
  onSelectTrack: (trackId: string) => void;
}

function TracksGridComponent({ rows, selectedTrackId, quickFilterText, isLoading = false, onSelectTrack }: TracksGridProps) {
  const gridApiRef = useRef<GridApi<TrackSummary> | null>(null);

  const getRowId = useCallback((params: { data: TrackSummary }) => params.data.track_id, []);

  const getRowClass = useCallback(
    (params: RowClassParams<TrackSummary>) => (params.data?.track_id === selectedTrackId ? 'selected-grid-row' : ''),
    [selectedTrackId],
  );

  const handleGridReady = useCallback(
    (event: GridReadyEvent<TrackSummary>) => {
      gridApiRef.current = event.api;
      event.api.setGridOption('quickFilterText', quickFilterText);
    },
    [quickFilterText],
  );

  const handleRowClicked = useCallback(
    (event: RowClickedEvent<TrackSummary>) => {
      if (event.data && event.data.track_id !== selectedTrackId) {
        onSelectTrack(event.data.track_id);
      }
    },
    [onSelectTrack, selectedTrackId],
  );

  const rowSelection = useMemo(
    () => ({
      mode: 'singleRow' as const,
      enableClickSelection: true,
      checkboxes: true,
    }),
    [],
  );

  const statusText = isLoading ? 'Loading catalog rows...' : `${rows.length.toLocaleString()} summarized tracks`;

  useEffect(() => {
    gridApiRef.current?.setGridOption('quickFilterText', quickFilterText);
  }, [quickFilterText]);

  useEffect(() => {
    const api = gridApiRef.current;
    if (!api) {
      return;
    }

    api.forEachNode((node) => {
      node.setSelected(Boolean(selectedTrackId && node.data?.track_id === selectedTrackId));
    });
  }, [selectedTrackId, rows]);

  useEffect(() => {
    const api = gridApiRef.current;
    if (!api) {
      return;
    }

    if (isLoading) {
      api.showLoadingOverlay();
      return;
    }

    if (rows.length === 0) {
      api.showNoRowsOverlay();
      return;
    }

    api.hideOverlay();
  }, [isLoading, rows.length]);

  return (
    <section className="tracks-grid-panel" aria-label="Track data grid">
      <div className="section-heading">
        <div>
          <h2>Track Catalog Performance</h2>
          <span>{statusText}</span>
        </div>
        <span className="grid-hint">Click a row to update the analysis panel</span>
      </div>
      <div className="ag-theme-quartz data-grid">
        <AgGridReact
          rowData={rows}
          columnDefs={trackGridColumnDefs}
          defaultColDef={trackGridDefaultColDef}
          cacheQuickFilter
          rowBuffer={12}
          suppressAnimationFrame={false}
          suppressCellFocus={false}
          animateRows={false}
          loading={isLoading}
          getRowId={getRowId}
          getRowClass={getRowClass}
          onGridReady={handleGridReady}
          onRowClicked={handleRowClicked}
          rowSelection={rowSelection}
          overlayLoadingTemplate='<span class="grid-overlay">Loading track catalog...</span>'
          overlayNoRowsTemplate='<span class="grid-overlay">No tracks match the current filters.</span>'
        />
      </div>
    </section>
  );
}

export const TracksGrid = memo(TracksGridComponent);
