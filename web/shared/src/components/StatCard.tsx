import type { ReactNode } from 'react';
import { Card } from 'antd';

export function StatCard({
  title,
  value,
  suffix,
  hint,
  icon,
  tone = 'blue',
}: {
  title: string;
  value: ReactNode;
  suffix?: string;
  hint?: ReactNode;
  icon?: ReactNode;
  tone?: 'blue' | 'green' | 'orange' | 'red' | 'purple';
}) {
  return (
    <Card className={`stat-card stat-card-${tone}`} bordered={false}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-body">
        <div className="stat-label">{title}</div>
        <div className="stat-value">
          {value}
          {suffix ? <span className="stat-suffix">{suffix}</span> : null}
        </div>
        {hint ? <div className="stat-hint">{hint}</div> : null}
      </div>
    </Card>
  );
}
