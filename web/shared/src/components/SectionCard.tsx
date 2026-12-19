import type { ReactNode } from 'react';
import { ProCard } from '@ant-design/pro-components';

/**
 * Section container shared by both web apps. Built on ProCard so header
 * rhythm, padding and hover states stay consistent with ProTable/ProForm.
 */
export function SectionCard({
  title,
  extra,
  children,
  className,
  loading,
  bodyPadding = 20,
}: {
  title: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
  loading?: boolean;
  bodyPadding?: number;
}) {
  return (
    <ProCard
      className={className}
      title={title}
      extra={extra}
      loading={loading}
      bordered={false}
      headerBordered
      bodyStyle={{ padding: bodyPadding }}
    >
      {children}
    </ProCard>
  );
}
