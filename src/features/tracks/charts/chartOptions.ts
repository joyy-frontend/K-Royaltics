import type Highcharts from 'highcharts';
import type { DailyStreamPoint, PlatformRevenueShare, RoyaltySplit } from '../../../types';
import { formatNumber, formatUsd } from '../../../lib/royalty';
import { baseChartStyle, chartPalette, platformColors, splitColors } from './chartTheme';

const commonOptions: Highcharts.Options = {
  credits: { enabled: false },
  title: { text: undefined },
  chart: {
    backgroundColor: 'transparent',
    style: baseChartStyle,
  },
  lang: {
    thousandsSep: ',',
  },
};

export function createDailyStreamsOptions(points: DailyStreamPoint[]): Highcharts.Options {
  return {
    ...commonOptions,
    chart: { ...commonOptions.chart, type: 'line', height: 250 },
    legend: {
      enabled: true,
      align: 'left',
      verticalAlign: 'top',
      itemStyle: { color: chartPalette.muted, fontWeight: '700' },
    },
    xAxis: {
      categories: points.map((point) => point.date.slice(5)),
      tickInterval: Math.max(1, Math.floor(points.length / 6)),
      lineColor: chartPalette.grid,
      tickColor: chartPalette.grid,
      labels: { style: { color: chartPalette.muted } },
    },
    yAxis: {
      title: { text: 'Streams / rank proxy', style: { color: chartPalette.muted } },
      gridLineColor: chartPalette.grid,
      labels: {
        style: { color: chartPalette.muted },
        formatter() {
          return formatNumber(Number(this.value));
        },
      },
    },
    tooltip: {
      shared: true,
      useHTML: true,
      backgroundColor: '#ffffff',
      borderColor: chartPalette.grid,
      formatter() {
        const point = this.points?.[0];
        return `<strong>${this.x}</strong><br/><span>Metric: <b>${formatNumber(point?.y ?? 0)}</b></span>`;
      },
    },
    plotOptions: {
      line: {
        marker: { enabled: false, states: { hover: { enabled: true, radius: 4 } } },
        lineWidth: 3,
        states: { hover: { lineWidth: 3 } },
      },
    },
    series: [
      {
        type: 'line',
        name: 'Daily streams',
        data: points.map((point) => point.streams),
        color: chartPalette.teal,
      },
    ],
  };
}

export function createPlatformRevenueOptions(rows: PlatformRevenueShare[]): Highcharts.Options {
  return {
    ...commonOptions,
    chart: { ...commonOptions.chart, type: 'pie', height: 260 },
    legend: {
      enabled: true,
      align: 'center',
      verticalAlign: 'bottom',
      itemStyle: { color: chartPalette.muted, fontWeight: '700' },
    },
    tooltip: {
      useHTML: true,
      backgroundColor: '#ffffff',
      borderColor: chartPalette.grid,
      pointFormatter() {
        return `<b>${formatUsd(this.y ?? 0)}</b><br/>${Math.round(this.percentage ?? 0)}% of selected track`;
      },
    },
    plotOptions: {
      pie: {
        innerSize: '58%',
        borderWidth: 0,
        showInLegend: true,
        dataLabels: {
          enabled: true,
          distance: 18,
          format: '{point.percentage:.0f}%',
          style: { color: chartPalette.ink, textOutline: 'none', fontWeight: '800' },
        },
      },
    },
    series: [
      {
        type: 'pie',
        name: 'Estimated revenue',
        data: rows.map((row) => ({
          name: row.platform,
          y: row.estimated_revenue,
          color: platformColors[row.platform],
        })),
      },
    ],
  };
}

export function createRoyaltySplitOptions(splits: RoyaltySplit[]): Highcharts.Options {
  return {
    ...commonOptions,
    chart: { ...commonOptions.chart, type: 'bar', height: 210 },
    legend: { enabled: false },
    xAxis: {
      categories: splits.map((split) => split.role),
      lineColor: chartPalette.grid,
      labels: { style: { color: chartPalette.muted, fontWeight: '700' } },
    },
    yAxis: {
      min: 0,
      title: { text: 'Share amount', style: { color: chartPalette.muted } },
      gridLineColor: chartPalette.grid,
      labels: {
        style: { color: chartPalette.muted },
        formatter() {
          return formatUsd(Number(this.value));
        },
      },
    },
    tooltip: {
      useHTML: true,
      backgroundColor: '#ffffff',
      borderColor: chartPalette.grid,
      pointFormatter() {
        return `<b>${formatUsd(this.y ?? 0)}</b>`;
      },
    },
    plotOptions: {
      bar: {
        borderRadius: 4,
        pointPadding: 0.18,
        groupPadding: 0.08,
        dataLabels: {
          enabled: true,
          formatter() {
            return formatUsd(Number(this.y ?? 0));
          },
          style: { color: chartPalette.ink, textOutline: 'none', fontWeight: '800' },
        },
      },
    },
    series: [
      {
        type: 'bar',
        name: 'Royalty split',
        data: splits.map((split) => ({
          name: split.role,
          y: split.amount,
          color: splitColors[split.role],
        })),
      },
    ],
  };
}
