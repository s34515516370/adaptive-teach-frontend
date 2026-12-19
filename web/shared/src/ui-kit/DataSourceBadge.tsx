import type { ReactNode } from 'react';
import { Tag, Tooltip } from 'antd';
import { ApiOutlined, DatabaseOutlined, ExperimentOutlined, QuestionCircleOutlined } from '@ant-design/icons';

export type DataSourceKind = 'live' | 'demo' | 'degraded' | 'unknown';

const META: Record<DataSourceKind, { color: string; icon: ReactNode; label: string; hint: string }> = {
  live: {
    color: 'green',
    icon: <DatabaseOutlined />,
    label: '实时数据',
    hint: '数据来自 catalog / 检索 / 模型网关的实时接口。',
  },
  demo: {
    color: 'gold',
    icon: <ExperimentOutlined />,
    label: '演示数据',
    hint: 'catalog 未配置且网关以 DEMO_MODE=1 运行，页面展示的是进程内种子数据，不代表真实租户数据。',
  },
  degraded: {
    color: 'orange',
    icon: <ApiOutlined />,
    label: '降级数据',
    hint: '上游服务不可用或部分失败，当前结果已降级；请查看失败任务或稍后重试。',
  },
  unknown: {
    color: 'default',
    icon: <QuestionCircleOutlined />,
    label: '数据源未知',
    hint: '未取得数据源标记；若持续出现请检查网关 /v1/config。',
  },
};

/** Small chip that tells the user whether a screen renders live, demo or degraded data. */
export function DataSourceBadge({
  mock,
  degraded,
  kind,
  withHint = true,
}: {
  mock?: boolean;
  degraded?: boolean;
  kind?: DataSourceKind;
  withHint?: boolean;
}) {
  const resolved: DataSourceKind = kind ?? (mock ? 'demo' : degraded ? 'degraded' : 'live');
  const meta = META[resolved];
  const tag = (
    <Tag className={`data-source-tag data-source-${resolved}`} color={meta.color} icon={meta.icon}>
      {meta.label}
    </Tag>
  );
  return withHint ? <Tooltip title={meta.hint}>{tag}</Tooltip> : tag;
}
