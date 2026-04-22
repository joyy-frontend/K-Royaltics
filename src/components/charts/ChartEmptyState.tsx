import type { ChartEmptyStateProps } from '../../types';

export function ChartEmptyState({ title, message }: ChartEmptyStateProps) {
  return (
    <div className="chart-empty-state" role="status">
      <strong>{title}</strong>
      <span>{message}</span>
    </div>
  );
}
