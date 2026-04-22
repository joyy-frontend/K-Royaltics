import { useMemo } from 'react';
import Highcharts from 'highcharts';
import HighchartsReact from 'highcharts-react-official';
import type { PlatformRevenueChartInput } from '../../types';
import { createPlatformRevenueOptions } from '../../features/tracks/charts/chartOptions';
import { ChartEmptyState } from './ChartEmptyState';

export function PlatformRevenueChart({ rows }: PlatformRevenueChartInput) {
  const hasRevenue = rows.some((row) => row.estimated_revenue > 0);
  const options = useMemo(() => createPlatformRevenueOptions(rows), [rows]);

  if (!hasRevenue) {
    return <ChartEmptyState title="No platform revenue" message="Estimated revenue is unavailable for this selection." />;
  }

  return <HighchartsReact highcharts={Highcharts} options={options} immutable={false} />;
}
