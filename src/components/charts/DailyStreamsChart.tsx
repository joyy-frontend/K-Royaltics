import { useMemo } from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import type { DailyStreamsChartInput } from '../../types';
import { createDailyStreamsOptions } from '../../features/tracks/charts/chartOptions';
import { ChartEmptyState } from './ChartEmptyState';

export function DailyStreamsChart({ points }: DailyStreamsChartInput) {
  const options = useMemo(() => createDailyStreamsOptions(points), [points]);

  if (points.length === 0) {
    return <ChartEmptyState title="No trend data" message="Select another track or broaden the filters." />;
  }

  return <HighchartsReact highcharts={Highcharts} options={options} immutable={false} />;
}
