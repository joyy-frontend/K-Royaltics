import { useMemo } from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import type { RoyaltySplitChartInput } from '../../types';
import { createRoyaltySplitOptions } from '../../features/tracks/charts/chartOptions';
import { ChartEmptyState } from './ChartEmptyState';

export function RoyaltySplitChart({ splits }: RoyaltySplitChartInput) {
  const hasSplit = splits.some((split) => split.amount > 0);
  const options = useMemo(() => createRoyaltySplitOptions(splits), [splits]);

  if (!hasSplit) {
    return <ChartEmptyState title="No split data" message="Royalty split appears when estimated revenue is available." />;
  }

  return <HighchartsReact highcharts={Highcharts} options={options} immutable={false} />;
}
