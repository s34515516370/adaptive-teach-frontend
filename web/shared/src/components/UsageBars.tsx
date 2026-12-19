import { Tooltip } from 'antd';
import type { UsagePoint } from '../types';
import { formatNumber } from '../utils';

export function UsageBars({ data }: { data: UsagePoint[] }) {
  const max = Math.max(1, ...data.map((d) => d.queries));
  return (
    <div className="usage-bars" role="img" aria-label="近 7 天模型调用">
      {data.map((point) => (
        <Tooltip key={point.date} title={`${point.date} · ${point.queries} 次调用 · ${formatNumber(point.tokens)} tokens`}>
          <div className="usage-bar-item">
            <div className="usage-bar-track">
              <div className="usage-bar-fill" style={{ height: `${Math.max(6, (point.queries / max) * 100)}%` }} />
            </div>
            <div className="usage-bar-label">{point.date}</div>
          </div>
        </Tooltip>
      ))}
    </div>
  );
}
