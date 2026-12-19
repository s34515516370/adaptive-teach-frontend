import type { ReactNode } from 'react';
import { Skeleton } from 'antd';
import { EmptyState } from '../components/EmptyState';
import { ErrorState } from '../components/ErrorState';

/**
 * One place for the loading / error / empty triad so every screen uses the same
 * skeleton, retry affordance and empty copy instead of ad-hoc Spinners.
 */
export function AsyncBoundary({
  loading,
  error,
  onRetry,
  empty,
  emptyText = '暂无数据',
  skeletonRows = 4,
  children,
}: {
  loading?: boolean;
  error?: unknown;
  onRetry?: () => void;
  empty?: boolean;
  emptyText?: ReactNode;
  skeletonRows?: number;
  children: ReactNode;
}) {
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (loading) {
    return (
      <div className="async-boundary-skeleton" aria-busy="true" aria-live="polite">
        <Skeleton active paragraph={{ rows: skeletonRows }} title={{ width: '40%' }} />
      </div>
    );
  }
  if (empty) return <EmptyState description={emptyText} />;
  return <>{children}</>;
}
