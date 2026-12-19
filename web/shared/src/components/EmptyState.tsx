import type { ReactNode } from 'react';
import { Empty } from 'antd';

export function EmptyState({
  description = '暂无数据',
  children,
}: {
  description?: ReactNode;
  children?: ReactNode;
}) {
  return <Empty description={description}>{children}</Empty>;
}
